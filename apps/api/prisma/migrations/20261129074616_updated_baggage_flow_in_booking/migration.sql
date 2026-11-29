/*
  Warnings:

  - You are about to drop the column `address` on the `route_stops` table. All the data in the column will be lost.
  - You are about to drop the column `address` on the `trip_stops` table. All the data in the column will be lost.
  - You are about to drop the column `address` on the `trip_template_stops` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "baggage_options" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- AlterTable
ALTER TABLE "bookings" ADD COLUMN     "boardingLocation" TEXT,
ADD COLUMN     "droppingLocation" TEXT;

-- AlterTable
ALTER TABLE "route_stops" DROP COLUMN "address",
ADD COLUMN     "pickupLocations" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "trip_stops" DROP COLUMN "address",
ADD COLUMN     "pickupLocations" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "trip_template_stops" DROP COLUMN "address",
ADD COLUMN     "pickupLocations" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "booking_baggage_items" (
    "id" UUID NOT NULL,
    "bookingId" UUID NOT NULL,
    "baggageOptionId" UUID,
    "weightKg" DECIMAL(5,2) NOT NULL,
    "pricePerItem" DECIMAL(10,2) NOT NULL,
    "quantity" INTEGER NOT NULL,
    "lineTotal" DECIMAL(10,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'CAD',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "booking_baggage_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "booking_baggage_items_bookingId_idx" ON "booking_baggage_items"("bookingId");

-- CreateIndex
CREATE UNIQUE INDEX "booking_baggage_items_bookingId_baggageOptionId_key" ON "booking_baggage_items"("bookingId", "baggageOptionId");

-- AddForeignKey
ALTER TABLE "booking_baggage_items" ADD CONSTRAINT "booking_baggage_items_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "bookings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking_baggage_items" ADD CONSTRAINT "booking_baggage_items_baggageOptionId_fkey" FOREIGN KEY ("baggageOptionId") REFERENCES "baggage_options"("id") ON DELETE SET NULL ON UPDATE CASCADE;
