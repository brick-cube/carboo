CREATE TABLE "baggage_options" (
    "id" UUID NOT NULL,
    "weightKg" DECIMAL(5,2) NOT NULL,
    "price" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'CAD',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "baggage_options_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "baggage_options_isActive_sortOrder_idx" ON "baggage_options"("isActive", "sortOrder");

ALTER TABLE "bookings"
    ADD COLUMN "baggageOptionId" UUID,
    ADD COLUMN "baggageWeightKg" DECIMAL(5,2) NOT NULL DEFAULT 0,
    ADD COLUMN "baggagePricePerPassenger" DECIMAL(10,2) NOT NULL DEFAULT 0,
    ADD COLUMN "baggageTotal" DECIMAL(10,2) NOT NULL DEFAULT 0;

CREATE INDEX "bookings_baggageOptionId_idx" ON "bookings"("baggageOptionId");

ALTER TABLE "bookings" ADD CONSTRAINT "bookings_baggageOptionId_fkey"
    FOREIGN KEY ("baggageOptionId") REFERENCES "baggage_options"("id") ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO "baggage_options" ("id", "weightKg", "price", "currency", "sortOrder") VALUES
    (gen_random_uuid(), 10.00, 0.00, 'CAD', 0),
    (gen_random_uuid(), 23.00, 23.00, 'CAD', 1),
    (gen_random_uuid(), 30.00, 32.00, 'CAD', 2);
