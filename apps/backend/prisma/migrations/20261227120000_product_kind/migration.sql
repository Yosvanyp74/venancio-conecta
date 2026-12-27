-- Los artículos anteriores quedan sin clasificar hasta revisarlos; no se hereda el tipo del negocio.
CREATE TYPE "ProductKind" AS ENUM ('FOOD', 'GOODS', 'SERVICE');
ALTER TABLE "products" ADD COLUMN "kind" "ProductKind";
CREATE INDEX "products_kind_isActive_idx" ON "products"("kind", "isActive");
