-- AlterTable
ALTER TABLE "messages" ALTER COLUMN "deletedFor" SET DEFAULT ARRAY[]::TEXT[];

-- Mensajes antiguos quedaron con NULL y la bandeja de conversaciones los ocultaba
UPDATE "messages" SET "deletedFor" = ARRAY[]::TEXT[] WHERE "deletedFor" IS NULL;
