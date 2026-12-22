-- AlterEnum
ALTER TYPE "JobType" ADD VALUE 'DAILY';

-- AlterTable
ALTER TABLE "jobs" ADD COLUMN     "cityId" TEXT,
ADD COLUMN     "endDate" TIMESTAMP(3),
ADD COLUMN     "includesMeals" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "includesTransport" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "startDate" TIMESTAMP(3),
ADD COLUMN     "userId" TEXT,
ALTER COLUMN "businessId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "reports" ADD COLUMN     "jobId" TEXT;

-- CreateIndex
CREATE INDEX "jobs_userId_idx" ON "jobs"("userId");

-- CreateIndex
CREATE INDEX "jobs_cityId_idx" ON "jobs"("cityId");

-- CreateIndex
CREATE INDEX "reports_jobId_idx" ON "reports"("jobId");

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "cities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Los empleos tienen su propia sección: la categoría «Empleos» de los anuncios se oculta (no se borra)
UPDATE "categories" SET "isVisible" = false WHERE "slug" = 'empleos';
