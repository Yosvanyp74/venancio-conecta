-- CreateTable
CREATE TABLE "highlights" (
    "id" TEXT NOT NULL,
    "listingId" TEXT,
    "jobId" TEXT,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "highlights_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "highlights_endsAt_idx" ON "highlights"("endsAt");

-- CreateIndex
CREATE INDEX "highlights_listingId_idx" ON "highlights"("listingId");

-- CreateIndex
CREATE INDEX "highlights_jobId_idx" ON "highlights"("jobId");

-- AddForeignKey
ALTER TABLE "highlights" ADD CONSTRAINT "highlights_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "highlights" ADD CONSTRAINT "highlights_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AlterTable
ALTER TABLE "banners" ADD COLUMN "businessId" TEXT;

-- CreateIndex
CREATE INDEX "banners_businessId_idx" ON "banners"("businessId");

-- AddForeignKey
ALTER TABLE "banners" ADD CONSTRAINT "banners_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "businesses"("id") ON DELETE SET NULL ON UPDATE CASCADE;
