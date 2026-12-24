-- AlterTable
ALTER TABLE "Project" ADD COLUMN "position" INTEGER NOT NULL DEFAULT 0;

-- Keep the order the homepage already had: oldest project first.
UPDATE "Project" SET "position" = (
    SELECT COUNT(*) FROM "Project" AS "other" WHERE "other"."createdAt" < "Project"."createdAt"
);
