-- AlterEnum
ALTER TYPE "MemberRole" ADD VALUE 'DRIVER';

-- AlterTable
ALTER TABLE "CompanyMember" ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "Invoice" ADD COLUMN     "topUpDays" INTEGER;

-- AlterTable
ALTER TABLE "Job" ADD COLUMN     "driverId" TEXT;

-- AlterTable
ALTER TABLE "Review" ADD COLUMN     "vehicleMatched" BOOLEAN;

-- AlterTable
ALTER TABLE "Vehicle" ADD COLUMN     "plateKey" TEXT;

-- AlterTable
ALTER TABLE "session" ADD COLUMN     "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "user" ADD COLUMN     "loginBlockedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Job_vehicleId_status_idx" ON "Job"("vehicleId", "status");

-- CreateIndex
CREATE INDEX "Job_driverId_date_idx" ON "Job"("driverId", "date");

-- Backfill: ključ tablica (bez razmaka, crtica, tačaka; velika slova). Kod duplikata ključ dobija
-- samo najstarije vozilo; ostali moraju ponovo da unesu tablice.
WITH keyed AS (
  SELECT id, UPPER(REGEXP_REPLACE(plate, '[[:space:]./_·-]', '', 'g')) AS k,
         ROW_NUMBER() OVER (PARTITION BY UPPER(REGEXP_REPLACE(plate, '[[:space:]./_·-]', '', 'g')) ORDER BY "createdAt") AS rn
  FROM "Vehicle" WHERE plate IS NOT NULL AND plate <> ''
)
UPDATE "Vehicle" v SET "plateKey" = keyed.k FROM keyed WHERE keyed.id = v.id AND keyed.rn = 1 AND keyed.k <> '';

-- CreateIndex
CREATE UNIQUE INDEX "Vehicle_plateKey_key" ON "Vehicle"("plateKey");

-- AddForeignKey
ALTER TABLE "Job" ADD CONSTRAINT "Job_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "CompanyMember"("id") ON DELETE SET NULL ON UPDATE CASCADE;

