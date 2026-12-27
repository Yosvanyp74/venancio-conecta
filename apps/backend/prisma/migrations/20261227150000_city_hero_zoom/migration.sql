ALTER TABLE "cities"
  ADD COLUMN "heroDesktopZoom" INTEGER NOT NULL DEFAULT 100,
  ADD COLUMN "heroMobileZoom" INTEGER NOT NULL DEFAULT 100;
ALTER TABLE "cities" ADD CONSTRAINT "cities_hero_zoom_check" CHECK (
  "heroDesktopZoom" BETWEEN 1 AND 300 AND "heroMobileZoom" BETWEEN 1 AND 300
);
