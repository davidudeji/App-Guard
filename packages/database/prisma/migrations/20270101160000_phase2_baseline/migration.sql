-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'PENDING_DELETION');

-- CreateEnum
CREATE TYPE "WorkspaceStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "WorkspaceRole" AS ENUM ('OWNER', 'ADMIN', 'DEVELOPER', 'VIEWER');

-- CreateEnum
CREATE TYPE "ApplicationStatus" AS ENUM ('ACTIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "AppVersionStatus" AS ENUM ('UPLOADING', 'VALIDATING', 'READY', 'REJECTED', 'FAILED');

-- CreateEnum
CREATE TYPE "UploadStatus" AS ENUM ('PENDING', 'UPLOADED', 'VALIDATING', 'AVAILABLE', 'REJECTED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "ScanStatus" AS ENUM ('QUEUED', 'UPLOAD_VALIDATING', 'EXTRACTING_METADATA', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED', 'TIMED_OUT');

-- CreateEnum
CREATE TYPE "EngineRunStatus" AS ENUM ('QUEUED', 'RUNNING', 'COMPLETED', 'PARTIAL', 'FAILED', 'TIMED_OUT');

-- CreateEnum
CREATE TYPE "Severity" AS ENUM ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO');

-- CreateEnum
CREATE TYPE "Exploitability" AS ENUM ('CONFIRMED', 'CONDITIONAL', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "ValidationStatus" AS ENUM ('UNREVIEWED', 'POTENTIAL', 'OBSERVED', 'CONFIRMED', 'INCONCLUSIVE');

-- CreateEnum
CREATE TYPE "FindingStatus" AS ENUM ('OPEN', 'ACCEPTED_RISK', 'FIXED', 'FALSE_POSITIVE', 'INCONCLUSIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "EvidenceGrade" AS ENUM ('E0', 'E1', 'E2', 'E3');

-- CreateEnum
CREATE TYPE "EvidencePolarity" AS ENUM ('SUPPORTS', 'CONTRADICTS');

-- CreateEnum
CREATE TYPE "ClassificationSource" AS ENUM ('ENGINE', 'RULE', 'MANUAL');

-- CreateEnum
CREATE TYPE "RemediationStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'BLOCKED', 'READY_FOR_VERIFICATION', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "VerificationOutcome" AS ENUM ('PENDING', 'FIXED', 'REGRESSED', 'REMAINS', 'INCONCLUSIVE', 'UNABLE_TO_VERIFY');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('QUEUED', 'GENERATING', 'COMPLETED', 'FAILED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "ReportFormat" AS ENUM ('PDF', 'CSV', 'XLSX');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" VARCHAR(320) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "passwordHash" VARCHAR(255) NOT NULL,
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "emailVerifiedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "expiresAt" TIMESTAMPTZ(6) NOT NULL,
    "revokedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "password_reset_tokens" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "tokenHash" VARCHAR(64) NOT NULL,
    "expiresAt" TIMESTAMPTZ(6) NOT NULL,
    "consumedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_reset_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workspaces" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "slug" VARCHAR(63) NOT NULL,
    "ownerId" UUID NOT NULL,
    "status" "WorkspaceStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "workspaces_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workspace_members" (
    "id" UUID NOT NULL,
    "workspaceId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "role" "WorkspaceRole" NOT NULL DEFAULT 'VIEWER',
    "joinedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "workspace_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workspace_invitations" (
    "id" UUID NOT NULL,
    "workspaceId" UUID NOT NULL,
    "email" VARCHAR(320) NOT NULL,
    "role" "WorkspaceRole" NOT NULL,
    "tokenHash" VARCHAR(64) NOT NULL,
    "invitedById" UUID NOT NULL,
    "expiresAt" TIMESTAMPTZ(6) NOT NULL,
    "acceptedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "workspace_invitations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "applications" (
    "id" UUID NOT NULL,
    "workspaceId" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "platform" VARCHAR(20) NOT NULL DEFAULT 'ANDROID',
    "description" VARCHAR(2000),
    "packageName" VARCHAR(255),
    "status" "ApplicationStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app_versions" (
    "id" UUID NOT NULL,
    "workspaceId" UUID NOT NULL,
    "applicationId" UUID NOT NULL,
    "versionName" VARCHAR(100) NOT NULL,
    "versionCode" INTEGER NOT NULL,
    "releaseLabel" VARCHAR(120),
    "extractedPackage" VARCHAR(255),
    "extractedVersion" VARCHAR(100),
    "extractedCode" INTEGER,
    "status" "AppVersionStatus" NOT NULL DEFAULT 'UPLOADING',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "app_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "artifact_uploads" (
    "id" UUID NOT NULL,
    "workspaceId" UUID NOT NULL,
    "versionId" UUID NOT NULL,
    "status" "UploadStatus" NOT NULL DEFAULT 'PENDING',
    "storageKey" VARCHAR(255) NOT NULL,
    "tokenHash" VARCHAR(64) NOT NULL,
    "expectedSize" BIGINT NOT NULL,
    "actualSize" BIGINT,
    "sha256" VARCHAR(64),
    "expiresAt" TIMESTAMPTZ(6) NOT NULL,
    "completedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "artifact_uploads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scans" (
    "id" UUID NOT NULL,
    "workspaceId" UUID NOT NULL,
    "applicationId" UUID NOT NULL,
    "versionId" UUID NOT NULL,
    "artifactId" UUID NOT NULL,
    "requestedById" UUID NOT NULL,
    "status" "ScanStatus" NOT NULL DEFAULT 'QUEUED',
    "scanProfile" VARCHAR(40) NOT NULL,
    "engines" JSONB NOT NULL,
    "idempotencyKey" VARCHAR(128),
    "requestHash" VARCHAR(64),
    "queuedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startedAt" TIMESTAMPTZ(6),
    "completedAt" TIMESTAMPTZ(6),
    "failureCode" VARCHAR(80),
    "failureMessage" VARCHAR(500),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "scans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "outbox_events" (
    "id" UUID NOT NULL,
    "workspaceId" UUID,
    "aggregateType" VARCHAR(80) NOT NULL,
    "aggregateId" UUID NOT NULL,
    "eventType" VARCHAR(100) NOT NULL,
    "payload" JSONB NOT NULL,
    "occurredAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "publishedAt" TIMESTAMPTZ(6),
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "lastError" VARCHAR(500),

    CONSTRAINT "outbox_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scan_engine_runs" (
    "id" UUID NOT NULL,
    "scanId" UUID NOT NULL,
    "engineName" VARCHAR(80) NOT NULL,
    "engineVersion" VARCHAR(80),
    "profile" VARCHAR(80) NOT NULL,
    "status" "EngineRunStatus" NOT NULL DEFAULT 'QUEUED',
    "config" JSONB NOT NULL,
    "exitStatus" INTEGER,
    "apkSha256" VARCHAR(64) NOT NULL,
    "startedAt" TIMESTAMPTZ(6),
    "completedAt" TIMESTAMPTZ(6),
    "warnings" JSONB,
    "rawOutputKey" VARCHAR(255),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "scan_engine_runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "findings" (
    "id" UUID NOT NULL,
    "workspaceId" UUID NOT NULL,
    "applicationId" UUID NOT NULL,
    "fingerprintVersion" INTEGER NOT NULL DEFAULT 1,
    "fingerprint" VARCHAR(64) NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "description" VARCHAR(4000) NOT NULL,
    "severity" "Severity" NOT NULL,
    "exploitability" "Exploitability" NOT NULL DEFAULT 'UNKNOWN',
    "validationStatus" "ValidationStatus" NOT NULL DEFAULT 'POTENTIAL',
    "status" "FindingStatus" NOT NULL DEFAULT 'OPEN',
    "assignedToId" UUID,
    "firstDetectedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastDetectedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "findings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scan_findings" (
    "id" UUID NOT NULL,
    "workspaceId" UUID NOT NULL,
    "scanId" UUID NOT NULL,
    "findingId" UUID NOT NULL,
    "engineRunId" UUID,
    "occurrenceKey" VARCHAR(128) NOT NULL,
    "resultState" VARCHAR(40) NOT NULL DEFAULT 'DETECTED',
    "confidence" DOUBLE PRECISION,
    "observedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "limitations" VARCHAR(1000),

    CONSTRAINT "scan_findings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "taxonomy_versions" (
    "id" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "version" VARCHAR(40) NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "taxonomy_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "security_codes" (
    "id" UUID NOT NULL,
    "taxonomyVersionId" UUID NOT NULL,
    "code" VARCHAR(40) NOT NULL,
    "title" VARCHAR(255) NOT NULL,

    CONSTRAINT "security_codes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "finding_code_assignments" (
    "id" UUID NOT NULL,
    "findingId" UUID NOT NULL,
    "securityCodeId" UUID NOT NULL,
    "source" "ClassificationSource" NOT NULL,
    "assignedById" UUID,
    "confidence" DOUBLE PRECISION,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "finding_code_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "evidence" (
    "id" UUID NOT NULL,
    "workspaceId" UUID NOT NULL,
    "findingId" UUID NOT NULL,
    "scanFindingId" UUID NOT NULL,
    "sourceEngine" VARCHAR(80) NOT NULL,
    "sourceRuleId" VARCHAR(120) NOT NULL,
    "grade" "EvidenceGrade" NOT NULL,
    "polarity" "EvidencePolarity" NOT NULL,
    "summary" VARCHAR(1000) NOT NULL,
    "extractedValue" VARCHAR(4000),
    "artifactSha256" VARCHAR(64) NOT NULL,
    "limitations" VARCHAR(1000),
    "collectedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "evidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "finding_history" (
    "id" UUID NOT NULL,
    "findingId" UUID NOT NULL,
    "actorId" UUID,
    "changeType" VARCHAR(80) NOT NULL,
    "previous" JSONB,
    "next" JSONB,
    "reason" VARCHAR(1000),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "finding_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "remediations" (
    "id" UUID NOT NULL,
    "workspaceId" UUID NOT NULL,
    "findingId" UUID NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "description" VARCHAR(4000) NOT NULL,
    "status" "RemediationStatus" NOT NULL DEFAULT 'OPEN',
    "assignedToId" UUID,
    "dueAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "remediations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "remediation_comments" (
    "id" UUID NOT NULL,
    "remediationId" UUID NOT NULL,
    "authorId" UUID NOT NULL,
    "body" VARCHAR(4000) NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "remediation_comments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verifications" (
    "id" UUID NOT NULL,
    "workspaceId" UUID NOT NULL,
    "findingId" UUID NOT NULL,
    "appVersionId" UUID NOT NULL,
    "scanId" UUID NOT NULL,
    "reviewerId" UUID NOT NULL,
    "outcome" "VerificationOutcome" NOT NULL,
    "conditions" JSONB NOT NULL,
    "reviewerNotes" VARCHAR(2000),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "verifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reports" (
    "id" UUID NOT NULL,
    "workspaceId" UUID NOT NULL,
    "applicationId" UUID,
    "scanId" UUID,
    "requestedById" UUID NOT NULL,
    "type" VARCHAR(40) NOT NULL,
    "format" "ReportFormat" NOT NULL,
    "status" "ReportStatus" NOT NULL DEFAULT 'QUEUED',
    "idempotencyKey" VARCHAR(128),
    "requestHash" VARCHAR(64),
    "options" JSONB NOT NULL,
    "snapshotVersion" INTEGER NOT NULL DEFAULT 1,
    "storageKey" VARCHAR(255),
    "failureMessage" VARCHAR(500),
    "completedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "workspaceId" UUID NOT NULL,
    "actorId" UUID,
    "action" VARCHAR(100) NOT NULL,
    "resourceType" VARCHAR(80) NOT NULL,
    "resourceId" UUID NOT NULL,
    "metadata" JSONB,
    "requestId" VARCHAR(80),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "sessions_userId_expiresAt_idx" ON "sessions"("userId", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "password_reset_tokens_tokenHash_key" ON "password_reset_tokens"("tokenHash");

-- CreateIndex
CREATE INDEX "password_reset_tokens_userId_expiresAt_idx" ON "password_reset_tokens"("userId", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "workspaces_slug_key" ON "workspaces"("slug");

-- CreateIndex
CREATE INDEX "workspace_members_userId_createdAt_idx" ON "workspace_members"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "workspace_members_workspaceId_role_idx" ON "workspace_members"("workspaceId", "role");

-- CreateIndex
CREATE UNIQUE INDEX "workspace_members_workspaceId_userId_key" ON "workspace_members"("workspaceId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "workspace_invitations_tokenHash_key" ON "workspace_invitations"("tokenHash");

-- CreateIndex
CREATE INDEX "workspace_invitations_workspaceId_email_expiresAt_idx" ON "workspace_invitations"("workspaceId", "email", "expiresAt");

-- CreateIndex
CREATE INDEX "applications_workspaceId_status_updatedAt_idx" ON "applications"("workspaceId", "status", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "applications_workspaceId_packageName_key" ON "applications"("workspaceId", "packageName");

-- CreateIndex
CREATE INDEX "app_versions_workspaceId_applicationId_createdAt_idx" ON "app_versions"("workspaceId", "applicationId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "app_versions_applicationId_versionCode_key" ON "app_versions"("applicationId", "versionCode");

-- CreateIndex
CREATE UNIQUE INDEX "artifact_uploads_storageKey_key" ON "artifact_uploads"("storageKey");

-- CreateIndex
CREATE UNIQUE INDEX "artifact_uploads_tokenHash_key" ON "artifact_uploads"("tokenHash");

-- CreateIndex
CREATE INDEX "artifact_uploads_workspaceId_versionId_status_idx" ON "artifact_uploads"("workspaceId", "versionId", "status");

-- CreateIndex
CREATE INDEX "scans_workspaceId_createdAt_idx" ON "scans"("workspaceId", "createdAt");

-- CreateIndex
CREATE INDEX "scans_applicationId_createdAt_idx" ON "scans"("applicationId", "createdAt");

-- CreateIndex
CREATE INDEX "scans_versionId_createdAt_idx" ON "scans"("versionId", "createdAt");

-- CreateIndex
CREATE INDEX "scans_status_createdAt_idx" ON "scans"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "scans_workspaceId_idempotencyKey_key" ON "scans"("workspaceId", "idempotencyKey");

-- CreateIndex
CREATE INDEX "outbox_events_publishedAt_occurredAt_idx" ON "outbox_events"("publishedAt", "occurredAt");

-- CreateIndex
CREATE INDEX "outbox_events_workspaceId_occurredAt_idx" ON "outbox_events"("workspaceId", "occurredAt");

-- CreateIndex
CREATE INDEX "scan_engine_runs_scanId_status_idx" ON "scan_engine_runs"("scanId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "scan_engine_runs_scanId_engineName_key" ON "scan_engine_runs"("scanId", "engineName");

-- CreateIndex
CREATE INDEX "findings_workspaceId_status_severity_idx" ON "findings"("workspaceId", "status", "severity");

-- CreateIndex
CREATE INDEX "findings_applicationId_status_severity_idx" ON "findings"("applicationId", "status", "severity");

-- CreateIndex
CREATE INDEX "findings_workspaceId_lastDetectedAt_idx" ON "findings"("workspaceId", "lastDetectedAt");

-- CreateIndex
CREATE INDEX "findings_assignedToId_status_idx" ON "findings"("assignedToId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "findings_applicationId_fingerprintVersion_fingerprint_key" ON "findings"("applicationId", "fingerprintVersion", "fingerprint");

-- CreateIndex
CREATE INDEX "scan_findings_workspaceId_scanId_idx" ON "scan_findings"("workspaceId", "scanId");

-- CreateIndex
CREATE INDEX "scan_findings_findingId_observedAt_idx" ON "scan_findings"("findingId", "observedAt");

-- CreateIndex
CREATE UNIQUE INDEX "scan_findings_scanId_findingId_occurrenceKey_key" ON "scan_findings"("scanId", "findingId", "occurrenceKey");

-- CreateIndex
CREATE UNIQUE INDEX "taxonomy_versions_name_version_key" ON "taxonomy_versions"("name", "version");

-- CreateIndex
CREATE UNIQUE INDEX "security_codes_taxonomyVersionId_code_key" ON "security_codes"("taxonomyVersionId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "finding_code_assignments_findingId_securityCodeId_source_key" ON "finding_code_assignments"("findingId", "securityCodeId", "source");

-- CreateIndex
CREATE INDEX "evidence_workspaceId_findingId_collectedAt_idx" ON "evidence"("workspaceId", "findingId", "collectedAt");

-- CreateIndex
CREATE INDEX "finding_history_findingId_createdAt_idx" ON "finding_history"("findingId", "createdAt");

-- CreateIndex
CREATE INDEX "remediations_workspaceId_status_createdAt_idx" ON "remediations"("workspaceId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "remediation_comments_remediationId_createdAt_idx" ON "remediation_comments"("remediationId", "createdAt");

-- CreateIndex
CREATE INDEX "verifications_workspaceId_findingId_createdAt_idx" ON "verifications"("workspaceId", "findingId", "createdAt");

-- CreateIndex
CREATE INDEX "reports_workspaceId_createdAt_idx" ON "reports"("workspaceId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "reports_workspaceId_idempotencyKey_key" ON "reports"("workspaceId", "idempotencyKey");

-- CreateIndex
CREATE INDEX "audit_logs_workspaceId_createdAt_idx" ON "audit_logs"("workspaceId", "createdAt");

-- CreateIndex
CREATE INDEX "audit_logs_resourceType_resourceId_createdAt_idx" ON "audit_logs"("resourceType", "resourceId", "createdAt");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "password_reset_tokens" ADD CONSTRAINT "password_reset_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workspaces" ADD CONSTRAINT "workspaces_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workspace_members" ADD CONSTRAINT "workspace_members_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workspace_members" ADD CONSTRAINT "workspace_members_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workspace_invitations" ADD CONSTRAINT "workspace_invitations_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workspace_invitations" ADD CONSTRAINT "workspace_invitations_invitedById_fkey" FOREIGN KEY ("invitedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "applications" ADD CONSTRAINT "applications_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "app_versions" ADD CONSTRAINT "app_versions_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "app_versions" ADD CONSTRAINT "app_versions_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "applications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "artifact_uploads" ADD CONSTRAINT "artifact_uploads_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "artifact_uploads" ADD CONSTRAINT "artifact_uploads_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "app_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scans" ADD CONSTRAINT "scans_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scans" ADD CONSTRAINT "scans_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "applications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scans" ADD CONSTRAINT "scans_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "app_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scans" ADD CONSTRAINT "scans_artifactId_fkey" FOREIGN KEY ("artifactId") REFERENCES "artifact_uploads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outbox_events" ADD CONSTRAINT "outbox_events_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scan_engine_runs" ADD CONSTRAINT "scan_engine_runs_scanId_fkey" FOREIGN KEY ("scanId") REFERENCES "scans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "findings" ADD CONSTRAINT "findings_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "findings" ADD CONSTRAINT "findings_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "applications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "findings" ADD CONSTRAINT "findings_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scan_findings" ADD CONSTRAINT "scan_findings_scanId_fkey" FOREIGN KEY ("scanId") REFERENCES "scans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scan_findings" ADD CONSTRAINT "scan_findings_findingId_fkey" FOREIGN KEY ("findingId") REFERENCES "findings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scan_findings" ADD CONSTRAINT "scan_findings_engineRunId_fkey" FOREIGN KEY ("engineRunId") REFERENCES "scan_engine_runs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "security_codes" ADD CONSTRAINT "security_codes_taxonomyVersionId_fkey" FOREIGN KEY ("taxonomyVersionId") REFERENCES "taxonomy_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finding_code_assignments" ADD CONSTRAINT "finding_code_assignments_findingId_fkey" FOREIGN KEY ("findingId") REFERENCES "findings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finding_code_assignments" ADD CONSTRAINT "finding_code_assignments_securityCodeId_fkey" FOREIGN KEY ("securityCodeId") REFERENCES "security_codes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence" ADD CONSTRAINT "evidence_findingId_fkey" FOREIGN KEY ("findingId") REFERENCES "findings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence" ADD CONSTRAINT "evidence_scanFindingId_fkey" FOREIGN KEY ("scanFindingId") REFERENCES "scan_findings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finding_history" ADD CONSTRAINT "finding_history_findingId_fkey" FOREIGN KEY ("findingId") REFERENCES "findings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "remediations" ADD CONSTRAINT "remediations_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "remediations" ADD CONSTRAINT "remediations_findingId_fkey" FOREIGN KEY ("findingId") REFERENCES "findings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "remediations" ADD CONSTRAINT "remediations_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "remediation_comments" ADD CONSTRAINT "remediation_comments_remediationId_fkey" FOREIGN KEY ("remediationId") REFERENCES "remediations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verifications" ADD CONSTRAINT "verifications_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verifications" ADD CONSTRAINT "verifications_findingId_fkey" FOREIGN KEY ("findingId") REFERENCES "findings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verifications" ADD CONSTRAINT "verifications_appVersionId_fkey" FOREIGN KEY ("appVersionId") REFERENCES "app_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verifications" ADD CONSTRAINT "verifications_scanId_fkey" FOREIGN KEY ("scanId") REFERENCES "scans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "applications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_scanId_fkey" FOREIGN KEY ("scanId") REFERENCES "scans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- A version may have only one upload in progress or accepted at a time.
CREATE UNIQUE INDEX "artifact_uploads_one_active_per_version_idx"
ON "artifact_uploads"("versionId")
WHERE "status" IN ('PENDING', 'UPLOADED', 'VALIDATING', 'AVAILABLE');

