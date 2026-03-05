-- Add localized category names and backfill from existing name
ALTER TABLE "categories" ADD COLUMN "nameEs" TEXT;
ALTER TABLE "categories" ADD COLUMN "namePt" TEXT;

UPDATE "categories"
SET "nameEs" = "name",
    "namePt" = "name"
WHERE "nameEs" IS NULL OR "namePt" IS NULL;

ALTER TABLE "categories" ALTER COLUMN "nameEs" SET NOT NULL;
ALTER TABLE "categories" ALTER COLUMN "namePt" SET NOT NULL;

ALTER TABLE "categories" DROP COLUMN "name";
