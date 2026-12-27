ALTER TABLE "Project" ADD COLUMN "featured" BOOLEAN NOT NULL DEFAULT true;

-- The first three projects on the homepage stay large, the others become b-sides.
UPDATE "Project" SET "featured" = false WHERE "id" NOT IN (
    SELECT "id" FROM "Project" WHERE "visible" = true ORDER BY "position", "createdAt" LIMIT 3
);
