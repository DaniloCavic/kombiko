-- AlterTable
ALTER TABLE "Request" ADD COLUMN     "selectedCompanyIds" TEXT[] DEFAULT ARRAY[]::TEXT[];

