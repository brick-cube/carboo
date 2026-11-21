import { TripStatus } from "../../generated/prisma/client.js";
import { prisma } from "../../config/database.js";
import { logger } from "../../common/middleware/request-logger.js";

const BOARDING_LEAD_TIME_MS = 30 * 60 * 1000;
let timer: ReturnType<typeof setTimeout> | undefined;
let running = false;

async function updateTripStatuses() {
  if (running) return;
  running = true;

  try {
    const now = new Date();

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
      data: { status: "FAILED", failureMessage: "The 10-minute seat hold expired." },
    });

    if (started.count || boarding.count || releasedSegments.count || expiredLocks.count || expiredBookings.count) {
      logger.info(
        { boarding: boarding.count, inProgress: started.count, releasedSegments: releasedSegments.count, expiredLocks: expiredLocks.count, expiredBookings: expiredBookings.count },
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
