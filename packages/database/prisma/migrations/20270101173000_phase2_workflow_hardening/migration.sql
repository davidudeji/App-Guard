CREATE TABLE "finding_comments" (
    "id" UUID NOT NULL,
    "findingId" UUID NOT NULL,
    "authorId" UUID NOT NULL,
    "body" VARCHAR(4000) NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "finding_comments_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "finding_comments_findingId_createdAt_idx"
ON "finding_comments"("findingId", "createdAt");

ALTER TABLE "finding_comments"
ADD CONSTRAINT "finding_comments_findingId_fkey"
FOREIGN KEY ("findingId") REFERENCES "findings"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "finding_comments"
ADD CONSTRAINT "finding_comments_authorId_fkey"
FOREIGN KEY ("authorId") REFERENCES "users"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

INSERT INTO "taxonomy_versions" ("id", "name", "version", "createdAt")
VALUES (
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    'APPGUARD-CORE',
    '1.0',
    CURRENT_TIMESTAMP
)
ON CONFLICT ("name", "version") DO NOTHING;

INSERT INTO "security_codes" ("id", "taxonomyVersionId", "code", "title")
VALUES (
    'ffffffff-ffff-4fff-8fff-ffffffffffff',
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    'APPGUARD-UNKNOWN',
    'Unclassified finding'
)
ON CONFLICT ("taxonomyVersionId", "code") DO NOTHING;
