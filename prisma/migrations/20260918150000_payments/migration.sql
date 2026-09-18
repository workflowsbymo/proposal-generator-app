-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "providerPaymentId" TEXT,
ADD COLUMN     "scheduleId" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Payment_proposalId_scheduleId_key" ON "Payment"("proposalId", "scheduleId");
