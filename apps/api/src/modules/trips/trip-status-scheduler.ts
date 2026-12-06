import { TripStatus } from "../../generated/prisma/client.js";
import { prisma } from "../../config/database.js";
import { logger } from "../../common/middleware/request-logger.js";
import { sendTripReminderEmail, trySendBookingConfirmationEmail } from "../bookings/booking-emails.service.js";
import { trySendCancellationEmail } from "../bookings/booking-emails.service.js";
import { emailServiceStatus } from "../../common/utils/email.js";
import { processPendingBookingConfirmationSms } from "../bookings/booking-sms.service.js";

const BOARDING_LEAD_TIME_MS = 30 * 60 * 1000;
const TRIP_COMPLETION_GRACE_MS = 30 * 60 * 1000;
let timer: ReturnType<typeof setTimeout> | undefined;
let running = false;

async function updateTripStatuses() {
  if (running) return;
  running = true;

  try {
    const now = new Date();
    const emailEnabled = emailServiceStatus().configured;

    const confirmationEmails = emailEnabled ? await prisma.booking.findMany({
      where: { status: "CONFIRMED", confirmationEmailSentAt: null },
      select: { id: true },
      orderBy: { confirmedAt: "asc" },
      take: 100,
    }) : [];
    for (const booking of confirmationEmails) {
      await trySendBookingConfirmationEmail(booking.id);
    }

    await processPendingBookingConfirmationSms();

    const reminderFrom = new Date(now.getTime() + 29 * 60_000);
    const reminderTo = new Date(now.getTime() + 31 * 60_000);
    const reminderBookings = emailEnabled ? await prisma.booking.findMany({
      where: {
        status: "CONFIRMED",
        reminderEmailSentAt: null,
        trip: { startsAt: { gte: reminderFrom, lt: reminderTo } },
      },
      select: { id: true },
    }) : [];
    for (const booking of reminderBookings) {
      const claimed = await prisma.booking.updateMany({
        where: { id: booking.id, status: "CONFIRMED", reminderEmailSentAt: null },
        data: { reminderEmailSentAt: now },
      });
      if (claimed.count !== 1) continue;
      const sent = await sendTripReminderEmail(booking.id);
      if (!sent) {
        await prisma.booking.updateMany({
          where: { id: booking.id, reminderEmailSentAt: now },
          data: { reminderEmailSentAt: null },
        });
      }
    }
    const cancellationEmails = emailEnabled ? await prisma.cancellation.findMany({
      where: { notificationSentAt: null },
      select: { bookingId: true },
      orderBy: { createdAt: "asc" },
      take: 100,
    }) : [];
    for (const cancellation of cancellationEmails) {
      await trySendCancellationEmail(cancellation.bookingId);
    }

    // This catches trips whose departure passed during an API restart too.
    const boarding = await prisma.trip.updateMany({
      where: {
        status: TripStatus.SCHEDULED,
        startsAt: { lte: new Date(now.getTime() + BOARDING_LEAD_TIME_MS) },
        endsAt: { gt: now },
      },
      data: { status: TripStatus.BOARDING },
    });

    const started = await prisma.trip.updateMany({
      where: {
        status: TripStatus.BOARDING,
        startsAt: { lte: now },
        endsAt: { gt: now },
      },
      data: { status: TripStatus.IN_PROGRESS },
    });

    // Complete trips 30 minutes after their scheduled arrival, including trips
    // that crossed the threshold while the API scheduler was offline.
    const completed = await prisma.trip.updateMany({
      where: {
        status: { in: [TripStatus.SCHEDULED, TripStatus.BOARDING, TripStatus.IN_PROGRESS] },
        endsAt: { lte: new Date(now.getTime() - TRIP_COMPLETION_GRACE_MS) },
      },
      data: { status: TripStatus.COMPLETED },
    });

    const releasedSegments = await prisma.tripSeatSegment.updateMany({
      where: { status: "LOCKED", lock: { status: "ACTIVE", expiresAt: { lte: now } } },
      data: { status: "AVAILABLE", lockId: null },
    });
    const expiredLocks = await prisma.seatLock.updateMany({
      where: { status: "ACTIVE", expiresAt: { lte: now } },
      data: { status: "EXPIRED", releasedAt: now },
    });
    const expiredBookings = await prisma.booking.updateMany({
      where: { status: "PENDING_PAYMENT", expiresAt: { lte: now } },
      data: { status: "EXPIRED" },
    });
    await prisma.payment.updateMany({
      where: { status: "CHECKOUT_PENDING", booking: { status: "EXPIRED" } },
      data: { status: "FAILED", failureMessage: "The 5-minute seat hold expired." },
    });

    if (started.count || boarding.count || completed.count || releasedSegments.count || expiredLocks.count || expiredBookings.count || reminderBookings.length || confirmationEmails.length || cancellationEmails.length) {
      logger.info(
        { boarding: boarding.count, inProgress: started.count, completed: completed.count, releasedSegments: releasedSegments.count, expiredLocks: expiredLocks.count, expiredBookings: expiredBookings.count, tripReminders: reminderBookings.length, confirmationEmails: confirmationEmails.length, cancellationEmails: cancellationEmails.length },
        "Completed scheduled trip and seat-hold updates",
      );
    }
  } catch (error) {
    logger.error({ err: error }, "Trip status scheduler run failed");
  } finally {
    running = false;
  }
}

function scheduleNextRun() {
  const now = new Date();
  const delay = 60_000 - (now.getTime() % 60_000);
  timer = setTimeout(async () => {
    await updateTripStatuses();
    scheduleNextRun();
  }, delay);
}

export function startTripStatusScheduler() {
  if (timer) return;
  void updateTripStatuses();
  scheduleNextRun();
}

export function stopTripStatusScheduler() {
  if (timer) clearTimeout(timer);
  timer = undefined;
}
