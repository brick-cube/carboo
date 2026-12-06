ALTER TABLE "trip_template_stops"
  ADD COLUMN "pickupSchedules" JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE "trip_stops"
  ADD COLUMN "pickupSchedules" JSONB NOT NULL DEFAULT '[]'::jsonb;
