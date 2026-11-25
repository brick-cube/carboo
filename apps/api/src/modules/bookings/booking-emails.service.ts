import { prisma } from "../../config/database.js";
import { env } from "../../config/env.js";
import { sendEmail } from "../../common/utils/email.js";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);
}

function localDateTime(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat("en-CA", { dateStyle: "full", timeStyle: "short", timeZone }).format(date);
}

function manageUrl(booking: { bookingCode: string; userId: string | null }) {
  const path = booking.userId
    ? `/account/bookings/${encodeURIComponent(booking.bookingCode)}`
    : `/bookings/${encodeURIComponent(booking.bookingCode)}`;
  return `${env.WEB_BASE_URL.replace(/\/$/, "")}${path}`;
}

function emailFrame(title: string, content: string, buttonUrl: string, buttonLabel: string) {
  const safeTitle = escapeHtml(title);
  const safeUrl = escapeHtml(buttonUrl);
  return `<!doctype html><html><body style="margin:0;background:#10100f;color:#f8f5e9;font-family:Arial,sans-serif"><main style="max-width:600px;margin:32px auto;padding:32px;border:1px solid #36342c;border-radius:20px;background:#191917"><p style="color:#ffc900;font-size:12px;letter-spacing:2px;font-weight:bold">CARBOO · CANADA</p><h1 style="font-size:26px">${safeTitle}</h1>${content}<p style="margin:28px 0"><a href="${safeUrl}" style="display:inline-block;padding:14px 22px;border-radius:12px;background:#ffcc00;color:#111;text-decoration:none;font-weight:bold">${escapeHtml(buttonLabel)}</a></p><p style="color:#aaa99e;font-size:12px">Keep your booking reference safe. This message was sent to the email address used for your booking.</p></main></body></html>`;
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
    ["Destination", booking.droppingStopName],
    ["Seats", booking.seats.map((seat) => seat.seatNumber).join(", ")],
    ["Total", `C$${Number(booking.totalAmount).toFixed(2)}`],
  ];
  const content = `<p>Hi ${escapeHtml(booking.customerName.split(/\s+/)[0] ?? "there")}, your booking is confirmed.</p><table style="width:100%;border-collapse:collapse">${fields.map(([label, value]) => `<tr><td style="padding:8px 0;color:#aaa99e">${escapeHtml(label)}</td><td style="padding:8px 0;text-align:right;font-weight:bold">${escapeHtml(value)}</td></tr>`).join("")}</table>`;
  const body = `Your Carboo booking ${booking.bookingCode} is confirmed. Route: ${route}. Departure: ${localDateTime(booking.trip.startsAt, booking.trip.timeZone)}. Seats: ${booking.seats.map((seat) => seat.seatNumber).join(", ")}. Manage: ${link}`;
  return sendEmail(booking.customerEmail, `Booking confirmed · ${booking.bookingCode}`, emailFrame("Your trip is booked", content, link, "Manage booking"), body);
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
  const content = `<p>Hi ${escapeHtml(booking.customerName.split(/\s+/)[0] ?? "there")}, your Carboo trip departs in about 30 minutes.</p><p><b>${escapeHtml(route)}</b><br/>${escapeHtml(departure)}<br/>Board at ${escapeHtml(booking.boardingStopName)} · Seats ${escapeHtml(booking.seats.map((seat) => seat.seatNumber).join(", "))}</p>`;
  return sendEmail(booking.customerEmail, `Your trip departs in 30 minutes · ${booking.bookingCode}`, emailFrame("Your trip is coming up", content, link, "View trip details"), `Your trip ${route} departs at ${departure}. Board at ${booking.boardingStopName}; seats ${booking.seats.map((seat) => seat.seatNumber).join(", ")}. ${link}`);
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
  const content = `<p>${escapeHtml(explanation)}</p><p>Booking <b>${escapeHtml(booking.bookingCode)}</b> · ${escapeHtml(booking.boardingStopName)} to ${escapeHtml(booking.droppingStopName)}${reason ? `<br/>Reason: ${escapeHtml(reason)}` : ""}</p>`;
  const link = manageUrl(booking);
  const sent = await sendEmail(booking.customerEmail, `${subjectLabel} · ${booking.bookingCode}`, emailFrame(subjectLabel, content, link, "View booking"), `${explanation} Booking ${booking.bookingCode}. ${link}`);
  if (!sent) {
    await prisma.cancellation.updateMany({ where: { id: cancellation.id, notificationSentAt: claimedAt }, data: { notificationSentAt: null } });
  }
  return sent;
}
