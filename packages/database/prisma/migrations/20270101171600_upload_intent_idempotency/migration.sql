ALTER TABLE "artifact_uploads"
ADD COLUMN "idempotencyKey" VARCHAR(128),
ADD COLUMN "requestHash" VARCHAR(64);

CREATE UNIQUE INDEX "artifact_uploads_workspaceId_idempotencyKey_key"
ON "artifact_uploads"("workspaceId", "idempotencyKey");
