import { BookingStatus, CancellationStatus, Prisma, TripSeatSegmentStatus } from "../../generated/prisma/client.js";
import { prisma } from "../../config/database.js";
import { AppError } from "../../common/errors/app-error.js";
import { trySendCancellationEmail } from "../bookings/booking-emails.service.js";
import { emailServiceStatus } from "../../common/utils/email.js";
import { env } from "../../config/env.js";
import type { z } from "zod";
import type { adminBookingsQuery, adminCustomersQuery, adminPaymentsQuery } from "./admin-data.validation.js";

type BookingsQuery = z.infer<typeof adminBookingsQuery>;
type PaymentsQuery = z.infer<typeof adminPaymentsQuery>;
type CustomersQuery = z.infer<typeof adminCustomersQuery>;

function dateRange(from?: string, to?: string) {
  const start = from ? new Date(`${from}T00:00:00.000Z`) : undefined;
  const end = to ? new Date(new Date(`${to}T00:00:00.000Z`).getTime() + 24 * 60 * 60 * 1000) : undefined;
  return { ...(start ? { gte: start } : {}), ...(end ? { lt: end } : {}) };
}

export async function listAdminBookings(query: BookingsQuery) {
  const conditions: Prisma.BookingWhereInput[] = [];
  if (query.status) conditions.push({ status: query.status });
  if (query.type) conditions.push({ userId: query.type === "GUEST" ? null : { not: null } });
  if (query.from || query.to) conditions.push({ trip: { startsAt: dateRange(query.from, query.to) } });
  if (query.search) {
    conditions.push({ OR: [
      { bookingCode: { contains: query.search, mode: "insensitive" } },
      { customerName: { contains: query.search, mode: "insensitive" } },
      { customerEmail: { contains: query.search, mode: "insensitive" } },
      { customerPhone: { contains: query.search, mode: "insensitive" } },
      { trip: { route: { is: { name: { contains: query.search, mode: "insensitive" } } } } },
      { trip: { vehicle: { is: { name: { contains: query.search, mode: "insensitive" } } } } },
    ] });
  }
  const where: Prisma.BookingWhereInput = conditions.length ? { AND: conditions } : {};
  const [items, total] = await prisma.$transaction([
    prisma.booking.findMany({
      where, skip: (query.page - 1) * query.limit, take: query.limit,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, name: true, email: true } },
        trip: { select: { id: true, tripCode: true, startsAt: true, timeZone: true, route: { select: { name: true } }, vehicle: { select: { name: true } } } },
        seats: { orderBy: { seatNumber: "asc" } },
        payments: { orderBy: { createdAt: "desc" }, take: 1 },
        cancellation: true,
      },
    }),
    prisma.booking.count({ where }),
  ]);
  return { items, pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) } };
}

export async function decideAdminCancellation(
  bookingId: string,
  decision: "APPROVED" | "REJECTED",
  processedById: string,
) {
  const result = await prisma.$transaction(async (tx) => {
    const cancellation = await tx.cancellation.findUnique({
      where: { bookingId },
      include: { booking: { include: { seats: true } } },
    });
    if (!cancellation) {
      throw new AppError("CANCELLATION_NOT_FOUND", "Cancellation request not found", 404);
    }
    if (cancellation.status !== CancellationStatus.REQUESTED) {
      throw new AppError("CANCELLATION_ALREADY_PROCESSED", "This cancellation request has already been processed", 409);
    }
    if (decision === "APPROVED" && cancellation.booking.status !== BookingStatus.CONFIRMED) {
      throw new AppError("BOOKING_NOT_CANCELLABLE", "Only confirmed bookings can be cancelled", 409);
    }

    const processedAt = new Date();
    const finalStatus = decision === "APPROVED" ? CancellationStatus.APPROVED : CancellationStatus.REJECTED;
    const claimed = await tx.cancellation.updateMany({
      where: { id: cancellation.id, status: CancellationStatus.REQUESTED },
      data: { status: finalStatus, processedAt, processedById },
    });
    if (claimed.count !== 1) {
      throw new AppError("CANCELLATION_ALREADY_PROCESSED", "This cancellation request has already been processed", 409);
    }

    if (decision === "APPROVED") {
      const cancelledBooking = await tx.booking.updateMany({
        where: { id: cancellation.bookingId, status: BookingStatus.CONFIRMED },
        data: { status: BookingStatus.CANCELLED, cancelledAt: processedAt },
      });
      if (cancelledBooking.count !== 1) {
        throw new AppError("BOOKING_NOT_CANCELLABLE", "Only confirmed bookings can be cancelled", 409);
      }
      const bookingSeatIds = cancellation.booking.seats.map((seat) => seat.id);
      if (bookingSeatIds.length) {
        await tx.tripSeatSegment.updateMany({
          where: {
            bookingSeatId: { in: bookingSeatIds },
            status: TripSeatSegmentStatus.BOOKED,
          },
          data: {
            status: TripSeatSegmentStatus.AVAILABLE,
            bookingSeatId: null,
            lockId: null,
          },
        });
      }
    }

    return tx.cancellation.findUniqueOrThrow({ where: { id: cancellation.id } });
  });
  await trySendCancellationEmail(bookingId);
  return result;
}

export async function listAdminPayments(query: PaymentsQuery) {
  const conditions: Prisma.PaymentWhereInput[] = [];
  if (query.status) conditions.push({ status: query.status });
  if (query.from || query.to) conditions.push({ createdAt: dateRange(query.from, query.to) });
  if (query.search) conditions.push({ OR: [
    { stripeCheckoutSessionId: { contains: query.search, mode: "insensitive" } },
    { stripePaymentIntentId: { contains: query.search, mode: "insensitive" } },
    { booking: { is: { bookingCode: { contains: query.search, mode: "insensitive" } } } },
    { booking: { is: { customerEmail: { contains: query.search, mode: "insensitive" } } } },
    { booking: { is: { customerName: { contains: query.search, mode: "insensitive" } } } },
  ] });
  const where: Prisma.PaymentWhereInput = conditions.length ? { AND: conditions } : {};
  const [items, total] = await prisma.$transaction([
    prisma.payment.findMany({
      where, skip: (query.page - 1) * query.limit, take: query.limit,
      orderBy: { createdAt: "desc" },
      include: { booking: { select: { id: true, bookingCode: true, customerName: true, customerEmail: true, userId: true, trip: { select: { startsAt: true, timeZone: true, route: { select: { name: true } } } } } } },
    }),
    prisma.payment.count({ where }),
  ]);
  return { items, pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) } };
}

export async function listAdminCustomers(query: CustomersQuery) {
  const filters: Prisma.Sql[] = [];
  if (query.search) {
    const pattern = `%${query.search}%`;
    filters.push(Prisma.sql`(c.name ILIKE ${pattern} OR c.email ILIKE ${pattern} OR COALESCE(c.phone, '') ILIKE ${pattern})`);
  }
  if (query.type) filters.push(Prisma.sql`c.registered = ${query.type === "ACCOUNT"}`);
  if (query.status) filters.push(Prisma.sql`c.account_status = ${query.status}`);
  if (query.from) filters.push(Prisma.sql`c.last_activity >= ${new Date(`${query.from}T00:00:00.000Z`)}`);
  if (query.to) filters.push(Prisma.sql`c.last_activity < ${new Date(new Date(`${query.to}T00:00:00.000Z`).getTime() + 24 * 60 * 60 * 1000)}`);
  const where = filters.length ? Prisma.sql`WHERE ${Prisma.join(filters, " AND ")}` : Prisma.empty;
  const customerCte = Prisma.sql`
    WITH activity AS (
      SELECT lower(b."customerEmail") AS email,
        (array_agg(b."customerName" ORDER BY b."createdAt" DESC))[1] AS name,
        (array_agg(b."customerPhone" ORDER BY b."createdAt" DESC))[1] AS phone,
        count(*)::int AS bookings,
        max(b."createdAt") AS last_booking_at
      FROM "bookings" b GROUP BY lower(b."customerEmail")
    ), all_customers AS (
      SELECT COALESCE(u.id::text, 'guest:' || a.email) AS id,
        COALESCE(u.name, a.name) AS name,
        COALESCE(u.email, a.email) AS email,
        COALESCE(u.phone, a.phone) AS phone,
        (u.id IS NOT NULL) AS registered,
        u.status::text AS account_status,
        COALESCE(a.bookings, 0)::int AS bookings,
        GREATEST(u."createdAt", a.last_booking_at) AS last_activity
      FROM "users" u FULL OUTER JOIN activity a ON lower(u.email) = a.email
      WHERE u.id IS NULL OR u.role::text = 'CUSTOMER'
    )
  `;
  const [items, countRows] = await Promise.all([
    prisma.$queryRaw<Array<{ id: string; name: string; email: string; phone: string | null; registered: boolean; account_status: string | null; bookings: number; last_activity: Date | null }>>(Prisma.sql`
      ${customerCte} SELECT c.* FROM all_customers c ${where}
      ORDER BY c.last_activity DESC NULLS LAST, c.name ASC
      OFFSET ${(query.page - 1) * query.limit} LIMIT ${query.limit}
    `),
    prisma.$queryRaw<Array<{ total: number }>>(Prisma.sql`${customerCte} SELECT count(*)::int AS total FROM all_customers c ${where}`),
  ]);
  const total = countRows[0]?.total ?? 0;
  return { items, pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) } };
}

export async function getAdminAnalytics(query: { from?: string; to?: string }) {
  const from = query.from ? new Date(`${query.from}T00:00:00.000Z`) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const to = query.to ? new Date(new Date(`${query.to}T00:00:00.000Z`).getTime() + 24 * 60 * 60 * 1000) : new Date();
  const createdAt = { gte: from, lt: to };
  const [bookings, confirmedBookings, guestBookings, payments, cancellations, customers, upcomingTrips, dailyRevenue] = await Promise.all([
    prisma.booking.count({ where: { createdAt } }),
    prisma.booking.count({ where: { createdAt, status: "CONFIRMED" } }),
    prisma.booking.count({ where: { createdAt, userId: null } }),
    prisma.payment.aggregate({ where: { status: "SUCCEEDED", paidAt: { gte: from, lt: to } }, _sum: { amount: true }, _count: { _all: true } }),
    prisma.cancellation.count({ where: { status: "REQUESTED", createdAt } }),
    prisma.user.count({ where: { role: "CUSTOMER", createdAt } }),
    prisma.trip.count({ where: { status: { in: ["SCHEDULED", "BOARDING"] }, startsAt: { gte: new Date() } } }),
    prisma.$queryRaw<Array<{ day: Date; amount: Prisma.Decimal; count: number }>>(Prisma.sql`
      SELECT date_trunc('day', p."paidAt") AS day, COALESCE(SUM(p.amount), 0)::numeric AS amount, count(*)::int AS count
      FROM "payments" p WHERE p.status = 'SUCCEEDED' AND p."paidAt" >= ${from} AND p."paidAt" < ${to}
      GROUP BY date_trunc('day', p."paidAt") ORDER BY day ASC
    `),
  ]);
  return {
    period: { from, to },
    bookings,
    confirmedBookings,
    guestBookings,
    accountBookings: Math.max(0, bookings - guestBookings),
    revenue: payments._sum.amount ?? new Prisma.Decimal(0),
    successfulPayments: payments._count._all,
    pendingCancellations: cancellations,
    newCustomers: customers,
    upcomingTrips,
    dailyRevenue: dailyRevenue.map((item) => ({ day: item.day, amount: item.amount, count: item.count })),
  };
}

export function getAdminSettings() {
  return {
    siteUrl: env.WEB_BASE_URL,
    defaultCurrency: "CAD",
    defaultTimeZone: "America/Toronto",
    email: emailServiceStatus(),
  };
}
