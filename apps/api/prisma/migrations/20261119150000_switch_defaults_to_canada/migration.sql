-- Switch application defaults and existing INR records to Canada's CAD currency.
UPDATE "trip_templates" SET "defaultCurrency" = 'CAD' WHERE "defaultCurrency" = 'INR';
UPDATE "trip_template_fares" SET "currency" = 'CAD' WHERE "currency" = 'INR';
UPDATE "trips" SET "currency" = 'CAD' WHERE "currency" = 'INR';
UPDATE "trip_fares" SET "currency" = 'CAD' WHERE "currency" = 'INR';
UPDATE "bookings" SET "currency" = 'CAD' WHERE "currency" = 'INR';
UPDATE "payments" SET "currency" = 'CAD' WHERE "currency" = 'INR';
UPDATE "refunds" SET "currency" = 'CAD' WHERE "currency" = 'INR';

ALTER TABLE "trip_templates" ALTER COLUMN "defaultCurrency" SET DEFAULT 'CAD';
ALTER TABLE "trip_template_fares" ALTER COLUMN "currency" SET DEFAULT 'CAD';
ALTER TABLE "trips" ALTER COLUMN "currency" SET DEFAULT 'CAD';
ALTER TABLE "trip_fares" ALTER COLUMN "currency" SET DEFAULT 'CAD';
ALTER TABLE "bookings" ALTER COLUMN "currency" SET DEFAULT 'CAD';
ALTER TABLE "payments" ALTER COLUMN "currency" SET DEFAULT 'CAD';
ALTER TABLE "refunds" ALTER COLUMN "currency" SET DEFAULT 'CAD';

UPDATE "trip_templates" SET "timeZone" = 'America/Toronto' WHERE "timeZone" = 'Asia/Kolkata';
ALTER TABLE "trip_templates" ALTER COLUMN "timeZone" SET DEFAULT 'America/Toronto';
