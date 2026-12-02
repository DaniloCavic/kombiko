-- AlterTable
ALTER TABLE "City" ADD COLUMN     "isPilot" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Company" ADD COLUMN     "cargoCapabilities" TEXT[] DEFAULT ARRAY[]::TEXT[];
