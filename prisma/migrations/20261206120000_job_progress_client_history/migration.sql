-- AlterTable
ALTER TABLE "Job" ADD COLUMN     "arrivedAt" TIMESTAMP(3),
ADD COLUMN     "loadedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Request_customerEmail_createdAt_idx" ON "Request"("customerEmail", "createdAt");

