-- Sprint 5A (odluka 4.12.2026.): cene paketa u dinarima (600 / 1.600 din po kombiju mesečno),
-- predračun bez evra i kursa; račun se vezuje za plaćeni predračun.

-- Plan: evro-centi → dinari
ALTER TABLE "Plan" RENAME COLUMN "pricePerVehicleEurCents" TO "pricePerVehicleRsd";
UPDATE "Plan" SET "pricePerVehicleRsd" = 600 WHERE "code" = 'BASIC';
UPDATE "Plan" SET "pricePerVehicleRsd" = 1600 WHERE "code" = 'PRO';

-- Invoice
ALTER TABLE "Invoice" DROP COLUMN "amountEurCents",
DROP COLUMN "exchangeRate",
ADD COLUMN     "periodEnd" TIMESTAMP(3),
ADD COLUMN     "pricePerVehicleRsd" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "proformaId" TEXT;
ALTER TABLE "Invoice" ALTER COLUMN "pricePerVehicleRsd" DROP DEFAULT;

CREATE UNIQUE INDEX "Invoice_proformaId_key" ON "Invoice"("proformaId");

ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_proformaId_fkey" FOREIGN KEY ("proformaId") REFERENCES "Invoice"("id") ON DELETE SET NULL ON UPDATE CASCADE;
