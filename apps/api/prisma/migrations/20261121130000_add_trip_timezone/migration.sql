ALTER TABLE "trips"
ADD COLUMN "timeZone" TEXT NOT NULL DEFAULT 'America/Toronto';

UPDATE "trips" AS trip
SET "timeZone" = template."timeZone"
FROM "trip_templates" AS template
WHERE trip."templateId" = template."id";
