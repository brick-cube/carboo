import { prisma } from "../../config/database.js";
import { env } from "../../config/env.js";
import { logger } from "../../common/middleware/request-logger.js";
import { sendSms, smsServiceStatus } from "../../common/utils/sms.js";

function manageUrl(booking: { bookingCode: string; userId: string | null }) {
  const path = booking.userId
    ? `/account/bookings/${encodeURIComponent(booking.bookingCode)}`
    : `/bookings/${encodeURIComponent(booking.bookingCode)}`;
  return `${env.WEB_BASE_URL.replace(/\/$/, "")}${path}`;
}

export async function trySendBookingConfirmationSms(bookingId: string) {
  const claimedAt = new Date();
  const claimed = await prisma.$queryRaw<Array<{ id: string }>>`
    UPDATE "bookings"
    SET "confirmationSmsSentAt" = ${claimedAt}
    WHERE "id" = ${bookingId}::uuid
      AND "status" = 'CONFIRMED'
      AND "customerPhone" IS NOT NULL
      AND ("confirmationSmsSentAt" IS NULL OR "confirmationSmsSentAt" < NOW() - INTERVAL '10 minutes')
    RETURNING "id"
  `;
  if (claimed.length !== 1) return false;

  try {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { trip: { include: { route: { select: { name: true } } } } },
    });
    if (!booking?.customerPhone) {
      await resetClaim(bookingId, claimedAt);
      return false;
    }
    const route = booking.trip.route?.name ?? `${booking.boardingStopName} to ${booking.droppingStopName}`;
    const firstName = booking.customerName.trim().split(/\s+/)[0] || "there";
    const link = manageUrl(booking);
    const sent = await sendSms(booking.customerPhone, `Hi ${firstName}, your M Fly booking ${booking.bookingCode} is confirmed (${route}). Manage your booking: ${link}`);
    if (!sent) await resetClaim(bookingId, claimedAt);
    return sent;
  } catch (error) {
    logger.error({ err: error, bookingId }, "Booking confirmation SMS could not be prepared");
    await resetClaim(bookingId, claimedAt);
    return false;
  }
}

async function resetClaim(bookingId: string, claimedAt: Date) {
  await prisma.$executeRaw`
    UPDATE "bookings" SET "confirmationSmsSentAt" = NULL
    WHERE "id" = ${bookingId}::uuid AND "confirmationSmsSentAt" = ${claimedAt}
  `;
}

export async function processPendingBookingConfirmationSms() {
  if (!smsServiceStatus().configured) return;
  const pending = await prisma.$queryRaw<Array<{ id: string }>>`
    SELECT "id" FROM "bookings"
    WHERE "status" = 'CONFIRMED'
      AND "customerPhone" IS NOT NULL
      AND ("confirmationSmsSentAt" IS NULL OR "confirmationSmsSentAt" < NOW() - INTERVAL '10 minutes')
    ORDER BY "confirmedAt" ASC
    LIMIT 100
  `;
  for (const booking of pending) await trySendBookingConfirmationSms(booking.id);
}
