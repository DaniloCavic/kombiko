-- AlterEnum
ALTER TYPE "ExpenseCategory" ADD VALUE 'SALARY';

-- AlterTable
ALTER TABLE "Expense" ADD COLUMN     "memberId" TEXT;

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "CompanyMember"("id") ON DELETE SET NULL ON UPDATE CASCADE;

