-- Sprint 2 dopuna (SPEC 12, 3.12.2026.): oblast rada kao krug od sedišta, tip vozila, ostale usluge.

-- CreateEnum
CREATE TYPE "VehicleBody" AS ENUM ('VAN', 'TARP', 'OPEN');

-- Company: krug rada (null = cela Srbija) i slobodan opis ostalih usluga
ALTER TABLE "Company" ADD COLUMN "otherServices" TEXT,
ADD COLUMN "serviceRadiusKm" INTEGER DEFAULT 100;

-- Vehicle: tip vozila umesto oznake „cerada“ (podaci se prenose)
ALTER TABLE "Vehicle" ADD COLUMN "bodyType" "VehicleBody" NOT NULL DEFAULT 'VAN';
UPDATE "Vehicle" SET "bodyType" = 'TARP' WHERE "hasTarp" = true;
ALTER TABLE "Vehicle" DROP COLUMN "hasTarp";

-- CompanyArea se ukida: firma više ne bira gradove, nego koliko daleko ide od sedišta
ALTER TABLE "CompanyArea" DROP CONSTRAINT "CompanyArea_cityId_fkey";
ALTER TABLE "CompanyArea" DROP CONSTRAINT "CompanyArea_companyId_fkey";
DROP TABLE "CompanyArea";
