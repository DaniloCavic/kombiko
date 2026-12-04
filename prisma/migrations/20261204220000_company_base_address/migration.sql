-- AlterTable
ALTER TABLE "Company" DROP COLUMN "workingHours",
DROP COLUMN "worksWeekends",
ADD COLUMN     "baseAddress" TEXT,
ADD COLUMN     "baseLat" DOUBLE PRECISION,
ADD COLUMN     "baseLng" DOUBLE PRECISION,
ALTER COLUMN "serviceRadiusKm" SET DEFAULT 150;


-- Krug rada: 30 km više nije ponuđen (najmanje 50 km).
UPDATE "Company" SET "serviceRadiusKm" = 50 WHERE "serviceRadiusKm" = 30;
