-- CreateEnum
CREATE TYPE "TripFreeSpace" AS ENUM ('FULL', 'PARTIAL');

-- CreateEnum
CREATE TYPE "TripPriceType" AS ENUM ('FIXED', 'DISCOUNT');

-- CreateEnum
CREATE TYPE "TripStatus" AS ENUM ('OPEN', 'BOOKED', 'EXPIRED', 'CANCELLED');

-- AlterTable
ALTER TABLE "Request" ADD COLUMN     "returnTripId" TEXT;

-- CreateTable
CREATE TABLE "ReturnTrip" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "vehicleId" TEXT,
    "fromName" TEXT NOT NULL,
    "fromLat" DOUBLE PRECISION NOT NULL,
    "fromLng" DOUBLE PRECISION NOT NULL,
    "toName" TEXT NOT NULL,
    "toLat" DOUBLE PRECISION NOT NULL,
    "toLng" DOUBLE PRECISION NOT NULL,
    "departFrom" DATE NOT NULL,
    "departTo" DATE NOT NULL,
    "timeFrom" TEXT,
    "freeSpace" "TripFreeSpace" NOT NULL DEFAULT 'FULL',
    "freeVolumeM3" DOUBLE PRECISION,
    "maxDetourKm" INTEGER NOT NULL DEFAULT 20,
    "priceType" "TripPriceType" NOT NULL,
    "fixedPrice" INTEGER,
    "discountPct" INTEGER,
    "note" TEXT,
    "status" "TripStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReturnTrip_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ReturnTrip_status_departTo_idx" ON "ReturnTrip"("status", "departTo");

-- CreateIndex
CREATE INDEX "ReturnTrip_companyId_status_idx" ON "ReturnTrip"("companyId", "status");

-- AddForeignKey
ALTER TABLE "Request" ADD CONSTRAINT "Request_returnTripId_fkey" FOREIGN KEY ("returnTripId") REFERENCES "ReturnTrip"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReturnTrip" ADD CONSTRAINT "ReturnTrip_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReturnTrip" ADD CONSTRAINT "ReturnTrip_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE SET NULL ON UPDATE CASCADE;

