-- CreateEnum
CREATE TYPE "JobCancelReason" AS ENUM ('CLIENT_NO_SHOW', 'CLIENT_LAST_MINUTE', 'COMPANY', 'CHANGED_AGREEMENT');

-- AlterTable
ALTER TABLE "Job" ADD COLUMN     "cancelNote" TEXT,
ADD COLUMN     "cancelReason" "JobCancelReason",
ADD COLUMN     "cancelledAt" TIMESTAMP(3),
ADD COLUMN     "description" TEXT,
ADD COLUMN     "note" TEXT,
ADD COLUMN     "startedAt" TIMESTAMP(3);
