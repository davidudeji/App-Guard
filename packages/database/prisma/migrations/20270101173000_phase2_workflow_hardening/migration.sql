ALTER TABLE "artifact_uploads"
ADD COLUMN "idempotencyKey" VARCHAR(128),
ADD COLUMN "requestHash" VARCHAR(64);

CREATE UNIQUE INDEX "artifact_uploads_workspaceId_idempotencyKey_key"
ON "artifact_uploads"("workspaceId", "idempotencyKey");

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
