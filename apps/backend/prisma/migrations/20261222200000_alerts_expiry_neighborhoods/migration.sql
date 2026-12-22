-- CreateEnum
CREATE TYPE "AlertKind" AS ENUM ('JOB', 'LISTING');

-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'ALERT_MATCH';

-- AlterTable
ALTER TABLE "cities" ADD COLUMN     "neighborhoods" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "listings" ADD COLUMN     "expiryNoticeAt" TIMESTAMP(3),
ADD COLUMN     "neighborhood" TEXT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "neighborhood" TEXT;

-- CreateTable
CREATE TABLE "saved_alerts" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "cityId" TEXT,
    "kind" "AlertKind" NOT NULL,
    "keyword" TEXT,
    "categoryId" TEXT,
    "maxPrice" DECIMAL(10,2),
    "dailyOnly" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_alerts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "saved_alerts_userId_idx" ON "saved_alerts"("userId");

-- CreateIndex
CREATE INDEX "saved_alerts_kind_cityId_idx" ON "saved_alerts"("kind", "cityId");

-- CreateIndex
CREATE INDEX "listings_neighborhood_idx" ON "listings"("neighborhood");

-- CreateIndex
CREATE INDEX "listings_expiresAt_idx" ON "listings"("expiresAt");

-- AddForeignKey
ALTER TABLE "saved_alerts" ADD CONSTRAINT "saved_alerts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_alerts" ADD CONSTRAINT "saved_alerts_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "cities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_alerts" ADD CONSTRAINT "saved_alerts_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Los anuncios que ya existían no tenían plazo: empiezan a contar sus 30 días desde hoy.
UPDATE "listings" SET "expiresAt" = NOW() + INTERVAL '30 days'
WHERE "expiresAt" IS NULL AND "deletedAt" IS NULL;
