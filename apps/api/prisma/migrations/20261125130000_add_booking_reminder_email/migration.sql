ALTER TABLE "bookings"
ADD COLUMN "confirmationEmailSentAt" TIMESTAMPTZ(6),
ADD COLUMN "reminderEmailSentAt" TIMESTAMPTZ(6);

ALTER TABLE "cancellations"
ADD COLUMN "notificationSentAt" TIMESTAMPTZ(6);
