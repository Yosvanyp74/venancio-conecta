-- AlterEnum
ALTER TYPE "SubscriptionStatus" ADD VALUE 'PENDING';

-- AlterTable
ALTER TABLE "subscriptions" ADD COLUMN     "checkoutUrl" TEXT;

-- AlterTable
ALTER TABLE "payments" ADD COLUMN     "businessId" TEXT,
ADD COLUMN     "details" JSONB,
ADD COLUMN     "expiresAt" TIMESTAMP(3),
ADD COLUMN     "fulfilledAt" TIMESTAMP(3),
ADD COLUMN     "problem" TEXT,
ALTER COLUMN "method" SET DEFAULT 'MERCADOPAGO';

-- AlterTable
ALTER TABLE "banners" ADD COLUMN     "rejectReason" TEXT,
ADD COLUMN     "review" TEXT NOT NULL DEFAULT 'APPROVED',
ADD COLUMN     "weeks" INTEGER;

-- CreateIndex
CREATE INDEX "payments_businessId_idx" ON "payments"("businessId");

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "businesses"("id") ON DELETE SET NULL ON UPDATE CASCADE;

