-- CreateEnum
CREATE TYPE "Handover" AS ENUM ('CURB', 'DOOR');

-- CreateEnum
CREATE TYPE "StairsType" AS ENUM ('STANDARD', 'NARROW', 'SPIRAL', 'OUTSIDE');

-- CreateEnum
CREATE TYPE "VanAccess" AS ENUM ('YES', 'LIMITED', 'NO');

-- CreateEnum
CREATE TYPE "PhotoCategory" AS ENUM ('ACCESS', 'STAIRS', 'LARGE_ITEM', 'FRAGILE', 'OTHER');

-- AlterTable
ALTER TABLE "Request" ADD COLUMN     "distanceIsEstimate" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "targetCompanyId" TEXT,
ADD COLUMN     "valuablesNote" TEXT;

-- AlterTable
ALTER TABLE "RequestAddress" ADD COLUMN     "accessNote" TEXT,
ADD COLUMN     "handover" "Handover" NOT NULL DEFAULT 'DOOR',
ADD COLUMN     "stairsType" "StairsType",
ADD COLUMN     "vanAccess" "VanAccess" NOT NULL DEFAULT 'YES';

-- AlterTable
ALTER TABLE "RequestPhoto" ADD COLUMN     "category" "PhotoCategory" NOT NULL DEFAULT 'OTHER',
ADD COLUMN     "note" TEXT;
