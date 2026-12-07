import { prisma } from "../../config/database.js";
import { env } from "../../config/env.js";
import { sendEmail } from "../../common/utils/email.js";
import { renderEmailDetails, renderEmailLayout } from "../../common/utils/email-template.js";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);
}

function localDateTime(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "full", timeStyle: "short", hour12: true, timeZone }).format(date);
}

function manageUrl(booking: { bookingCode: string; userId: string | null }) {
  const path = booking.userId
    ? `/account/bookings/${encodeURIComponent(booking.bookingCode)}`
    : `/bookings/${encodeURIComponent(booking.bookingCode)}`;
  return `${env.WEB_BASE_URL.replace(/\/$/, "")}${path}`;
}

export async function sendBookingConfirmationEmail(bookingId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { trip: { include: { route: { select: { name: true } } } }, seats: { orderBy: { seatNumber: "asc" } } },
  });
  if (!booking) return false;
  const link = manageUrl(booking);
  const route = booking.trip.route?.name ?? `${booking.boardingStopName} to ${booking.droppingStopName}`;
  const fields: Array<[string, string]> = [
    ["Booking reference", booking.bookingCode],
    ["Route", route],
    ["Departure", localDateTime(booking.trip.startsAt, booking.trip.timeZone)],
    ["Boarding", booking.boardingStopName],
    ...(booking.boardingLocation ? [["Pickup point", booking.boardingLocation] as [string, string]] : []),
    ["Destination", booking.droppingStopName],
    ...(booking.droppingLocation ? [["Drop-off point", booking.droppingLocation] as [string, string]] : []),
    ["Seats", booking.seats.map((seat) => seat.seatNumber).join(", ")],
    ["Total", `C$${Number(booking.totalAmount).toFixed(2)}`],
  ];
  const content = `<p style="margin:0">Hi ${escapeHtml(booking.customerName.split(/\s+/)[0] ?? "there")}, your booking is confirmed.</p>${renderEmailDetails(fields)}`;
  const locations = [
    booking.boardingLocation ? `Pickup point: ${booking.boardingLocation}` : "",
    booking.droppingLocation ? `Drop-off point: ${booking.droppingLocation}` : "",
  ].filter(Boolean).join(". ");
  const body = `Your M Fly booking ${booking.bookingCode} is confirmed. Route: ${route}. Departure: ${localDateTime(booking.trip.startsAt, booking.trip.timeZone)}. ${locations ? `${locations}. ` : ""}Seats: ${booking.seats.map((seat) => seat.seatNumber).join(", ")}. Manage: ${link}`;
  return sendEmail(booking.customerEmail, `Booking confirmed · ${booking.bookingCode}`, renderEmailLayout("Your trip is booked", content, { action: { url: link, label: "Manage booking" }, footer: "Keep your booking reference safe. This message was sent to the email address used for your booking." }), body);
}

export async function trySendBookingConfirmationEmail(bookingId: string) {
  const claimedAt = new Date();
  const claimed = await prisma.booking.updateMany({
    where: { id: bookingId, status: "CONFIRMED", confirmationEmailSentAt: null },
    data: { confirmationEmailSentAt: claimedAt },
  });
  if (claimed.count !== 1) return false;
  const sent = await sendBookingConfirmationEmail(bookingId);
  if (!sent) {
    await prisma.booking.updateMany({
      where: { id: bookingId, confirmationEmailSentAt: claimedAt },
      data: { confirmationEmailSentAt: null },
    });
  }
  return sent;
}

export async function sendTripReminderEmail(bookingId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { trip: { include: { route: { select: { name: true } } } }, seats: { orderBy: { seatNumber: "asc" } } },
  });
  if (!booking || booking.status !== "CONFIRMED") return false;
  const link = manageUrl(booking);
  const route = booking.trip.route?.name ?? `${booking.boardingStopName} to ${booking.droppingStopName}`;
  const departure = localDateTime(booking.trip.startsAt, booking.trip.timeZone);
  const pickup = booking.boardingLocation ? `Pickup point: ${booking.boardingLocation}` : "";
  const content = `<p style="margin:0 0 14px">Hi ${escapeHtml(booking.customerName.split(/\s+/)[0] ?? "there")}, your M Fly trip departs in about 30 minutes.</p>${renderEmailDetails([["Route", route], ["Departure", departure], ["Boarding", `${booking.boardingStopName}${pickup ? ` · ${pickup}` : ""}`], ["Seats", booking.seats.map((seat) => seat.seatNumber).join(", ")]])}`;
  return sendEmail(booking.customerEmail, `Your trip departs in 30 minutes · ${booking.bookingCode}`, renderEmailLayout("Your trip is coming up", content, { action: { url: link, label: "View trip details" }, footer: "Have your booking reference ready when you board." }), `Your trip ${route} departs at ${departure}. Board at ${booking.boardingStopName}${pickup}; seats ${booking.seats.map((seat) => seat.seatNumber).join(", ")}. ${link}`);
}

export async function trySendCancellationEmail(bookingId: string) {
  const cancellation = await prisma.cancellation.findUnique({
    where: { bookingId },
    include: { booking: { include: { trip: { include: { route: { select: { name: true } } } } } } },
  });
  if (!cancellation) return false;
  const claimedAt = new Date();
  const claimed = await prisma.cancellation.updateMany({
    where: { id: cancellation.id, notificationSentAt: null },
    data: { notificationSentAt: claimedAt },
  });
  if (claimed.count !== 1) return false;
  const booking = cancellation.booking;
  const state = cancellation.status === "APPROVED" ? "approved" : cancellation.status === "REJECTED" ? "rejected" : "requested";
  const reason = cancellation.reason;
  const subjectLabel = state === "requested" ? "Cancellation request received" : state === "approved" ? "Booking cancelled" : "Cancellation request update";
  const explanation = state === "requested"
    ? "We received your cancellation request. The booking remains active until the request is reviewed. No refund will be issued."
    : state === "approved"
      ? "Your cancellation request was approved. Your seat has been released for other travellers. No refund will be issued."
      : "Your cancellation request was not approved, and your booking remains confirmed.";
  const content = `<p style="margin:0">${escapeHtml(explanation)}</p>${renderEmailDetails([["Booking reference", booking.bookingCode], ["Route", `${booking.boardingStopName} to ${booking.droppingStopName}`], ...(reason ? [["Reason", reason] as [string, string]] : [])])}`;
  const link = manageUrl(booking);
  const sent = await sendEmail(booking.customerEmail, `${subjectLabel} · ${booking.bookingCode}`, renderEmailLayout(subjectLabel, content, { action: { url: link, label: "View booking" } }), `${explanation} Booking ${booking.bookingCode}. ${link}`);
  if (!sent) {
    await prisma.cancellation.updateMany({ where: { id: cancellation.id, notificationSentAt: claimedAt }, data: { notificationSentAt: null } });
  }
  return sent;
}
