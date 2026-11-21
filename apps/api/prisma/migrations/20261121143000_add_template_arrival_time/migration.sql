ALTER TABLE "trip_templates"
ADD COLUMN "arrivalTime" TEXT NOT NULL DEFAULT '12:00',
ADD COLUMN "arrivalDayOffset" INTEGER NOT NULL DEFAULT 0;

UPDATE "trip_templates"
SET
  "arrivalTime" = to_char(
    ("departureTime"::time + make_interval(mins => "durationMinutes"))::time,
    'HH24:MI'
  ),
  "arrivalDayOffset" = floor(
    (
      extract(hour from "departureTime"::time) * 60
      + extract(minute from "departureTime"::time)
      + "durationMinutes"
    ) / 1440
  )::integer;
