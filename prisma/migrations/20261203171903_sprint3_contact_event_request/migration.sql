-- AlterTable
ALTER TABLE "ContactEvent" ADD COLUMN     "requestId" TEXT;

-- CreateIndex
CREATE INDEX "ContactEvent_requestId_companyId_idx" ON "ContactEvent"("requestId", "companyId");
