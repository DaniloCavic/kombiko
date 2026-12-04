-- AlterTable
ALTER TABLE "CompanyMember" ADD COLUMN     "driverModeBlockedAt" TIMESTAMP(3),
ADD COLUMN     "driverSessionId" TEXT,
ADD COLUMN     "drives" BOOLEAN NOT NULL DEFAULT false;

