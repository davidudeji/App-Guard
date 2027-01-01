# AppGuard — Database Design and Schema Specification

**Document:** Database Design  
**Version:** 1.0  
**Status:** Proposed — Implementation Baseline  
**Related documents:** `PRD.md`, `ARCHITECTURE.md`  
**Database:** PostgreSQL  
**ORM:** Prisma  
**Architecture:** Multi-tenant SaaS, modular monolith, isolated analysis workers

---

## 1. Purpose

This document defines the database architecture, domain entities, relationships, constraints, indexes, lifecycle rules and implementation requirements for AppGuard.

It is the authoritative database design baseline for the MVP. The Prisma schema must implement these rules unless a documented architecture decision explicitly changes them.

The database must support:

- Multiple users and isolated workspaces.
- Multiple Android applications per workspace.
- Multiple versions of each application.
- Secure APK artifact metadata.
- Asynchronous scans and multiple scanner engine runs.
- Persistent security findings and individual scan occurrences.
- Versioned security taxonomy assignments.
- Evidence records and provenance.
- Remediation ownership and history.
- Verification attempts and reintroduced findings.
- Reports and private artifact references.
- Audit events.
- Billing and subscription metadata when introduced, without coupling core security records to a particular payment provider.

## 2. Database Design Principles

1. **Tenant isolation:** Workspace-owned data must be scoped to a workspace.
2. **Traceability:** Every scan result must be traceable to an application version, artifact and analysis engine.
3. **Historical integrity:** Historical scans, findings, evidence and verification outcomes must not be silently overwritten.
4. **Separation of concerns:** Persistent findings must be separate from scan occurrences.
5. **Evidence provenance:** Evidence must identify its source and the analysis context that produced it.
6. **Versioning:** Taxonomy definitions, classification rules and fingerprint algorithms must be versioned.
7. **Explicit states:** Lifecycle states must be represented with controlled enums or validated values.
8. **Data minimization:** Store only the information needed for product operation, security and auditability.
9. **Private artifact storage:** Binary APKs and large reports belong in object storage, not ordinary database columns.
10. **Referential integrity:** Use foreign keys, unique constraints and appropriate deletion policies.
11. **Idempotency:** Retried operations must not create duplicate scans, findings or occurrences.
12. **Auditability:** Important user and system changes must be attributable.

## 3. Database Technology and Conventions

### 3.1 PostgreSQL

Use PostgreSQL as the authoritative store for application and security workflow state.

Recommended capabilities:
- Foreign keys and relational constraints.
- Transactions.
- Partial and composite indexes.
- JSONB for bounded, versioned metadata.
- Row-level security as optional defence in depth.
- Full-text search if simple indexed search becomes insufficient.

Do not use JSONB as a substitute for relational modelling of core entities such as workspace membership, findings, evidence, remediation or verification.

### 3.2 Prisma

Use Prisma for:
- Schema definition.
- Migrations.
- Typed database access.
- Relations and transaction handling.
- Generated client types.

Use raw SQL only when a requirement cannot be expressed efficiently or safely through Prisma. Any raw SQL must remain parameterized and reviewed.

### 3.3 Naming

Recommended conventions:
- Prisma model names: singular PascalCase.
- PostgreSQL tables: snake_case plural names if Prisma mappings are used.
- Columns: snake_case in PostgreSQL.
- Primary keys: UUID.
- Foreign keys: `{entity}_id`.
- Timestamps: `created_at`, `updated_at`.
- Soft deletion: `deleted_at` only where explicitly justified.
- Hashes: store algorithm and value, not an ambiguous hash string.

Use `@map` and `@@map` consistently if mapping Prisma names to SQL names.

### 3.4 Primary Keys

Use UUID primary keys for application entities.

UUIDs reduce guessability but are not authorization. Every lookup must still enforce workspace permissions.

### 3.5 Timestamps

Use `timestamptz` for all persisted timestamps.

Store timestamps in UTC. Convert to the user's locale only in the presentation layer.

Most mutable records should include:
- `createdAt`
- `updatedAt`

Append-only event records may only require `createdAt`.

### 3.6 Monetary Values

If subscription or billing data is added, use integer minor units or an appropriate exact decimal representation. Never use floating-point values for money.

## 4. Domain Overview

```mermaid
erDiagram
    USER ||--o{ WORKSPACE_MEMBER : joins
    WORKSPACE ||--o{ WORKSPACE_MEMBER : contains
    WORKSPACE ||--o{ APPLICATION : owns
    APPLICATION ||--o{ APP_VERSION : has
    APP_VERSION ||--o{ SCAN : analysed_by
    SCAN ||--o{ SCAN_ENGINE_RUN : executes
    SCAN ||--o{ SCAN_FINDING : observes
    FINDING ||--o{ SCAN_FINDING : appears_as
    WORKSPACE ||--o{ FINDING : owns
    FINDING ||--o{ EVIDENCE : supported_by
    FINDING ||--o{ FINDING_CODE_ASSIGNMENT : classified_by
    SECURITY_CODE ||--o{ FINDING_CODE_ASSIGNMENT : assigned_to
    FINDING ||--o{ REMEDIATION : addressed_by
    FINDING ||--o{ VERIFICATION : verified_by
    APPLICATION ||--o{ REPORT : reported_in
    WORKSPACE ||--o{ AUDIT_LOG : records
```

The diagram is conceptual. The Prisma schema and migrations must define exact cardinalities and constraints.

## 5. Entity Catalogue

### 5.1 Identity and Tenant Entities

- `User`
- `Workspace`
- `WorkspaceMember`
- `WorkspaceInvitation`
- `Session` or the chosen authentication provider's equivalent

### 5.2 Application and Artifact Entities

- `Application`
- `AppVersion`
- `Artifact`

### 5.3 Analysis Entities

- `Scan`
- `ScanEngineRun`
- `ScanFinding`
- `Finding`
- `FindingStatusHistory`

### 5.4 Classification and Evidence Entities

- `TaxonomyVersion`
- `SecurityCode`
- `ClassificationRuleVersion`
- `FindingCodeAssignment`
- `Evidence`
- `EvidenceArtifact`

### 5.5 Workflow Entities

- `Remediation`
- `RemediationComment`
- `Verification`
- `VerificationFindingMatch`

### 5.6 Reporting and Governance Entities

- `Report`
- `AuditLog`
- `Notification` (optional MVP extension)
- `IntegrationConnection` (future integration support)

---

# 6. Detailed Entity Specifications

## 6.1 User

Represents an individual account.

Suggested fields:

| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| email | String | Required; normalized and unique |
| name | String | Required or nullable according to onboarding |
| passwordHash | String? | Only if local password authentication is used |
| emailVerifiedAt | DateTime? | Nullable |
| avatarUrl | String? | Optional; validate trusted source |
| accountStatus | UserStatus | Active, suspended, pending deletion |
| createdAt | DateTime | Required |
| updatedAt | DateTime | Required |

Rules:
- Normalize email consistently before uniqueness checks.
- Never store plaintext passwords.
- Do not expose password hashes through API response DTOs.
- If external identity is used, store provider identity in a separate authentication identity table rather than overloading the user record.
- User deletion must account for workspace ownership and audit retention.

## 6.2 Workspace

Represents a tenant boundary.

| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| name | String | Required |
| slug | String | Unique according to product policy |
| ownerId | UUID | FK to User |
| status | WorkspaceStatus | Active, suspended, archived |
| createdAt | DateTime | Required |
| updatedAt | DateTime | Required |

Rules:
- Workspace is the main tenant boundary.
- A workspace must have at least one authorized owner.
- Ownership transfer must be an explicit transaction.
- A workspace slug is not a security boundary.

## 6.3 WorkspaceMember

Associates users with workspaces.

| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| workspaceId | UUID | FK |
| userId | UUID | FK |
| role | WorkspaceRole | OWNER, ADMIN, DEVELOPER, VIEWER |
| joinedAt | DateTime | Required |
| invitedById | UUID? | FK to User |
| createdAt | DateTime | Required |
| updatedAt | DateTime | Required |

Constraints:
- Unique `(workspaceId, userId)`.
- A user cannot hold duplicate memberships in the same workspace.
- Membership role changes must be audited.
- Prevent removal or demotion of the last owner.
- Do not use the `ownerId` field alone as a replacement for membership authorization.

## 6.4 WorkspaceInvitation

Represents a pending invitation.

Suggested fields:
- `id`
- `workspaceId`
- `email`
- `role`
- `tokenHash`
- `invitedById`
- `expiresAt`
- `acceptedAt`
- `revokedAt`
- `createdAt`

Rules:
- Store a hash of the invitation token, not the raw token.
- Invitations expire.
- A revoked or expired invitation cannot be accepted.
- Enforce one active invitation per workspace and normalized email, using application logic and an appropriate partial unique index if required.
- Do not allow invitations to grant the OWNER role through ordinary invitation flows unless an explicit owner-transfer process is designed.

## 6.5 Application

Represents an Android application registered in a workspace.

| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| workspaceId | UUID | FK |
| name | String | Required |
| packageName | String? | Nullable until known; validate Android package format |
| description | String? | Optional |
| platform | Platform | ANDROID initially |
| status | ApplicationStatus | ACTIVE, ARCHIVED |
| createdById | UUID | FK to User |
| createdAt | DateTime | Required |
| updatedAt | DateTime | Required |
| archivedAt | DateTime? | Nullable |

Constraints and rules:
- Every application belongs to one workspace.
- Package name may be unknown at initial registration but must be verified from APK metadata before trusting it.
- Do not assume package name is globally unique across all tenants.
- Consider a workspace-scoped unique constraint on `(workspaceId, packageName)` only when product rules permit it and null behaviour is understood.
- Archiving must not delete historical scans or reports.

## 6.6 AppVersion

Represents a submitted version of an application.

| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| workspaceId | UUID | FK |
| applicationId | UUID | FK |
| versionName | String? | Extracted metadata |
| versionCode | BigInt? | Extracted metadata |
| packageName | String | Verified from APK |
| minSdkVersion | Int? | Optional |
| targetSdkVersion | Int? | Optional |
| signingCertificateSha256 | String? | Optional |
| artifactId | UUID? | FK to Artifact |
| status | AppVersionStatus | UPLOADING, VALIDATING, READY, REJECTED, FAILED |
| uploadedById | UUID | FK to User |
| createdAt | DateTime | Required |
| updatedAt | DateTime | Required |

Rules:
- `workspaceId` must match the parent application's workspace.
- The package name must be checked against the registered application.
- Version name and version code are metadata, not unique identifiers. Different APK builds may share them.
- APK hash is the reliable artifact identity.
- A version record must not become READY until server-side validation succeeds.
- Retain distinct uploads when the binary hashes differ, even if version labels are identical, subject to product policy.

## 6.7 Artifact

Represents metadata for an object stored outside PostgreSQL.

| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| workspaceId | UUID | FK |
| kind | ArtifactKind | APK, RAW_SCAN_RESULT, REPORT, EVIDENCE |
| storageProvider | String | Adapter/provider identifier |
| bucket | String | Internal metadata |
| objectKey | String | Opaque private key |
| originalFilename | String? | Untrusted display metadata |
| detectedMimeType | String? | Server-detected |
| sizeBytes | BigInt | Non-negative |
| hashAlgorithm | String | e.g. SHA-256 |
| hashValue | String | Validated digest |
| status | ArtifactStatus | PENDING, AVAILABLE, QUARANTINED, DELETED, FAILED |
| retentionUntil | DateTime? | Optional |
| createdById | UUID? | Optional user or system actor |
| createdAt | DateTime | Required |
| deletedAt | DateTime? | Nullable |

Constraints:
- Unique storage object identity as appropriate, for example `(storageProvider, bucket, objectKey)`.
- Do not expose raw object keys as public download URLs.
- Validate the digest length and format for the declared algorithm.
- File size must be non-negative.
- Artifact deletion must coordinate with object storage.
- Do not assume a database transaction can atomically delete an object from external storage.

### Artifact lifecycle

`PENDING → AVAILABLE`

Alternative outcomes:
- `QUARANTINED`
- `FAILED`
- `DELETED`

## 6.8 Scan

Represents one analysis execution against one application version.

| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| workspaceId | UUID | FK |
| applicationId | UUID | FK |
| appVersionId | UUID | FK |
| status | ScanStatus | Controlled lifecycle |
| requestedById | UUID | User FK or system actor |
| idempotencyKey | String? | Unique in appropriate scope |
| queuedAt | DateTime? | Nullable |
| startedAt | DateTime? | Nullable |
| completedAt | DateTime? | Nullable |
| failedAt | DateTime? | Nullable |
| cancelledAt | DateTime? | Nullable |
| errorCode | String? | Safe structured code |
| errorMessage | String? | Safe diagnostic message |
| warningCount | Int | Default 0 |
| createdAt | DateTime | Required |
| updatedAt | DateTime | Required |

Rules:
- A scan belongs to exactly one workspace, application and application version.
- All three workspace/application/version relationships must agree.
- `completedAt` is set only when processing reaches a defined completion state.
- Do not store stack traces or secrets in `errorMessage`.
- An idempotency key must be unique within the relevant user/workspace operation scope.
- A scan is not proof that an application is secure.

Recommended status values:
- QUEUED
- VALIDATING
- ANALYZING
- NORMALIZING
- CLASSIFYING
- COMPLETED
- VALIDATION_FAILED
- SCAN_FAILED
- ENGINE_UNAVAILABLE
- TIMEOUT
- CANCELLED

If partial analysis is supported, represent it explicitly with a documented status or completion quality field. Do not overload COMPLETED to conceal required engine failures.

## 6.9 ScanEngineRun

Represents the execution of one analysis engine during a scan.

| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| workspaceId | UUID | FK |
| scanId | UUID | FK |
| engineName | String | Required |
| engineVersion | String | Required when available |
| engineConfigVersion | String? | Optional |
| status | EngineRunStatus | QUEUED, RUNNING, COMPLETED, PARTIAL, FAILED, TIMEOUT |
| startedAt | DateTime? | Nullable |
| completedAt | DateTime? | Nullable |
| durationMs | BigInt? | Non-negative |
| rawArtifactId | UUID? | FK to Artifact |
| outputHash | String? | Optional |
| findingsCount | Int | Default 0 |
| warningCount | Int | Default 0 |
| errorCode | String? | Safe structured code |
| errorDetails | Json? | Sanitized bounded metadata |
| createdAt | DateTime | Required |

Rules:
- A scan may have multiple engine runs.
- Preserve engine version and configuration for reproducibility.
- Raw output must be stored as a private artifact where practical.
- Do not place large raw scanner output in JSONB.
- A failed engine run must not silently appear as a successful run.

## 6.10 Finding

Represents the persistent identity of a security issue.

| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| workspaceId | UUID | FK |
| applicationId | UUID | FK |
| fingerprint | String | Required |
| fingerprintVersion | String | Required |
| title | String | Required |
| description | Text | Normalized explanation |
| primaryCodeId | UUID? | FK to SecurityCode |
| severity | Severity | CRITICAL, HIGH, MEDIUM, LOW, INFO |
| exploitability | Exploitability | CONFIRMED, CONDITIONAL, UNKNOWN |
| validationStatus | ValidationStatus | UNREVIEWED, POTENTIAL, OBSERVED, CONFIRMED, INCONCLUSIVE |
| lifecycleStatus | FindingLifecycleStatus | OPEN, IN_REMEDIATION, READY_FOR_VERIFICATION, VERIFIED_FIXED, ACCEPTED_RISK, FALSE_POSITIVE, REOPENED |
| firstDetectedAt | DateTime | Required |
| lastDetectedAt | DateTime | Required |
| firstScanId | UUID | FK to Scan |
| lastScanId | UUID | FK to Scan |
| assignedToId | UUID? | FK to User |
| createdAt | DateTime | Required |
| updatedAt | DateTime | Required |
| verifiedFixedAt | DateTime? | Nullable |

Important rules:
- A finding belongs to one workspace and one application.
- Its application must belong to the same workspace.
- A finding is not a scan result. It is a continuing issue identity.
- `fingerprint` is not globally unique. Scope uniqueness to the application and fingerprint version, with an explicit policy for reopened findings.
- A finding may have many scan occurrences.
- Severity and evidence grade must remain separate.
- Validation status and remediation lifecycle status must remain separate.
- Do not use `VERIFIED_FIXED` unless a verification record supports it.
- Accepted risk and false positive are not the same as fixed.
- A finding can be reopened if it reappears.

### Finding identity and uniqueness

A recommended initial uniqueness rule is:

`(applicationId, fingerprintVersion, fingerprint)`

This assumes one persistent finding identity per application and fingerprint version. If a finding is deliberately split or merged, preserve the relationship through explicit history or a finding relationship table rather than silently rewriting identity.

Fingerprint matching is a domain operation, not merely a database constraint.

## 6.11 ScanFinding

Represents one finding's occurrence in one scan.

| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| workspaceId | UUID | FK |
| scanId | UUID | FK |
| findingId | UUID | FK |
| engineRunId | UUID? | FK |
| sourceRuleId | String? | Original scanner rule |
| sourceTitle | String? | Original title |
| sourceSeverity | String? | Original severity label |
| affectedAsset | String? | Normalized component |
| filePath | String? | Optional |
| lineNumber | Int? | Positive when present |
| sourceMetadata | Json? | Bounded sanitized metadata |
| matchConfidence | MatchConfidence? | HIGH, MEDIUM, LOW |
| firstObservedAt | DateTime | Required |
| createdAt | DateTime | Required |

Constraints:
- Unique `(scanId, findingId, engineRunId)` where engineRunId is non-null, or use an appropriate alternative for multiple observations from one engine.
- The scan and finding must belong to the same workspace.
- The finding's application must match the scan's application.
- Preserve source engine references.
- Do not overwrite previous occurrences when a later scan runs.

If one finding can be emitted multiple times by the same engine in one scan, add an occurrence key or source fingerprint to the uniqueness design.

## 6.12 FindingStatusHistory

Append-only history of important finding state changes.

Suggested fields:
- `id`
- `workspaceId`
- `findingId`
- `actorUserId` nullable for system actions
- `changeType`
- `previousValue` JSON
- `newValue` JSON
- `reason`
- `createdAt`

Rules:
- Do not update historical rows.
- Keep JSON values bounded and free of secrets.
- Use explicit change types.
- Record who or what caused the change.

## 6.13 TaxonomyVersion

Represents a published version of the security taxonomy.

Fields:
- `id`
- `version` (unique)
- `status` (DRAFT, ACTIVE, RETIRED)
- `description`
- `publishedAt`
- `createdAt`

Rules:
- Published versions are immutable.
- Changes require a new version.
- Historical assignments retain their taxonomy version.

## 6.14 SecurityCode

Represents a code within a taxonomy version.

| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| taxonomyVersionId | UUID | FK |
| code | String | e.g. W01 |
| category | SecurityCategory | WEAKNESS, PRIVACY, MALICIOUS |
| name | String | Required |
| definition | Text | Required |
| includeCriteria | Json | Structured list |
| excludeCriteria | Json | Structured list |
| operationalIndicator | Text? | Optional |
| createdAt | DateTime | Required |

Constraints:
- Unique `(taxonomyVersionId, code)`.
- Published taxonomy codes must not be edited in place.
- Initial codes:
  - W01–W10
  - P01–P02
  - M01

## 6.15 ClassificationRuleVersion

Represents a versioned set of deterministic mapping rules.

Suggested fields:
- `id`
- `version`
- `status`
- `description`
- `createdAt`
- `publishedAt`

Individual rules may be stored in a child table:

`ClassificationRule`
- `id`
- `ruleVersionId`
- `ruleKey`
- `targetSecurityCodeId`
- `sourceEngine`
- `sourceRulePattern`
- `criteria`
- `priority`
- `enabled`

Rules:
- Rule versions must be reproducible.
- Avoid executing arbitrary code stored in the database.
- Use validated rule definitions.
- A rule must reference a code in a known taxonomy version.

## 6.16 FindingCodeAssignment

Associates a finding with one or more taxonomy codes.

| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| workspaceId | UUID | FK |
| findingId | UUID | FK |
| securityCodeId | UUID | FK |
| taxonomyVersionId | UUID | FK |
| assignmentType | AssignmentType | PRIMARY, SECONDARY |
| source | ClassificationSource | RULE, MANUAL, REVIEW |
| ruleVersionId | UUID? | FK |
| confidence | MatchConfidence? | Optional |
| rationale | Text? | Optional |
| assignedById | UUID? | User FK |
| createdAt | DateTime | Required |

Rules:
- A finding may have one primary assignment per applicable taxonomy version.
- Secondary assignments may be multiple.
- Manual overrides must retain prior assignment history.
- A code must belong to the referenced taxonomy version.
- The primary code on `Finding` may be denormalized for efficient queries, but it must remain consistent with the primary assignment.

## 6.17 Evidence

Represents evidence supporting a finding or a scan occurrence.

| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| workspaceId | UUID | FK |
| findingId | UUID | FK |
| scanFindingId | UUID? | FK |
| scanEngineRunId | UUID? | FK |
| grade | EvidenceGrade | E0, E1, E2, E3 |
| evidenceType | EvidenceType | STATIC_INDICATOR, CONFIGURATION, OBSERVED_BEHAVIOUR, DEMONSTRATED_VIOLATION, MANUAL_REVIEW, OTHER |
| description | Text | Required |
| sourceReference | String? | Engine rule or source identifier |
| testingConditions | Json? | Structured, bounded metadata |
| limitations | Text? | Optional |
| observedAt | DateTime? | Nullable |
| assessedById | UUID? | User FK |
| createdAt | DateTime | Required |

Rules:
- Evidence must be attributable to a finding.
- Evidence may link to a particular scan occurrence and engine run.
- E0–E3 are evidence grades, not severity levels.
- Do not claim E2 or E3 without corresponding evidence.
- Evidence updates should be versioned or represented as new records where historical integrity matters.
- Sensitive data in evidence must be minimized and access controlled.

## 6.18 EvidenceArtifact

Associates evidence with stored files.

Fields:
- `id`
- `workspaceId`
- `evidenceId`
- `artifactId`
- `description`
- `createdAt`

Use this for screenshots, sanitized excerpts, or other supporting files when such evidence is permitted. Do not store arbitrary sensitive data without a defined retention and access policy.

## 6.19 Remediation

Represents work to address a finding.

| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| workspaceId | UUID | FK |
| findingId | UUID | FK |
| title | String | Required |
| description | Text? | Optional |
| status | RemediationStatus | OPEN, IN_PROGRESS, READY_FOR_VERIFICATION, VERIFIED, DEFERRED, REJECTED, NOT_APPLICABLE |
| assignedToId | UUID? | FK to User |
| createdById | UUID | FK to User |
| dueAt | DateTime? | Optional |
| completedAt | DateTime? | Nullable |
| createdAt | DateTime | Required |
| updatedAt | DateTime | Required |

Rules:
- A finding may have multiple remediation attempts over time.
- Completing remediation does not prove that the vulnerability is fixed.
- `VERIFIED` requires a linked successful verification.
- A deferred or rejected remediation must have an optional reason field or related history entry.
- All state changes must be auditable.

## 6.20 RemediationComment

Fields:
- `id`
- `workspaceId`
- `remediationId`
- `authorId`
- `body`
- `createdAt`
- `updatedAt`

Rules:
- Comments must be workspace-scoped.
- Enforce length limits.
- Escape content at render time.
- Comment edits should be auditable if required by the product's collaboration policy.

## 6.21 Verification

Represents a verification attempt for a finding.

| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| workspaceId | UUID | FK |
| findingId | UUID | FK |
| remediationId | UUID? | FK |
| baselineScanId | UUID? | FK |
| retestScanId | UUID? | FK |
| outcome | VerificationOutcome | FIXED, STILL_VULNERABLE, INCONCLUSIVE, NOT_RETESTED |
| testingConditions | Json? | Required when needed to explain comparability |
| rationale | Text? | Optional |
| reviewedById | UUID? | User FK |
| verifiedAt | DateTime? | Nullable |
| createdAt | DateTime | Required |

Rules:
- Every verification attempt is retained.
- A successful fix must be supported by a sufficiently comparable retest.
- A missing scanner alert alone is not proof of a fix.
- Verification must record baseline and retest context where available.
- `FIXED` should require appropriate evidence and reviewer policy.
- A new occurrence after a fixed outcome may reopen the persistent finding.
- Never delete earlier verification attempts when a later attempt is made.

## 6.22 VerificationFindingMatch

Optional but recommended when matching findings between scans requires explicit records.

Fields:
- `id`
- `workspaceId`
- `verificationId`
- `baselineScanFindingId`
- `retestScanFindingId` nullable
- `matchStatus` (MATCHED, NOT_FOUND, NEW, AMBIGUOUS)
- `confidence`
- `matchingAlgorithmVersion`
- `rationale`
- `createdAt`

Rules:
- A missing retest occurrence must be represented as `NOT_FOUND`, not automatically as `FIXED`.
- Ambiguous matches require review.
- Matching algorithm version must be retained.

## 6.23 Report

Represents a generated report.

| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| workspaceId | UUID | FK |
| applicationId | UUID | FK |
| scanId | UUID? | FK |
| requestedById | UUID | FK to User |
| artifactId | UUID? | FK to Artifact |
| reportType | ReportType | TECHNICAL, EXECUTIVE |
| format | ReportFormat | PDF, CSV, XLSX |
| status | ReportStatus | QUEUED, GENERATING, COMPLETED, FAILED, EXPIRED |
| dataSnapshot | Json? | Bounded snapshot or snapshot reference |
| generatedAt | DateTime? | Nullable |
| expiresAt | DateTime? | Nullable |
| errorCode | String? | Safe structured code |
| createdAt | DateTime | Required |
| updatedAt | DateTime | Required |

Rules:
- Report access must be workspace-authorized.
- Generated files must be private.
- Reports should represent a consistent data snapshot.
- A report must identify the application version and scan context it describes.
- Do not store the full report binary in JSONB.
- Report expiration must not silently delete the underlying security history.

## 6.24 AuditLog

Append-oriented record of important actions.

Suggested fields:

| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| workspaceId | UUID? | Nullable for platform-level actions |
| actorUserId | UUID? | Null for system actions |
| actorType | ActorType | USER, SYSTEM, WORKER |
| action | String | Stable event key |
| resourceType | String | Entity type |
| resourceId | UUID? | Related resource |
| correlationId | String? | Request/job correlation |
| metadata | Json? | Sanitized bounded details |
| ipAddress | String? | Optional, subject to privacy policy |
| userAgent | String? | Optional, subject to privacy policy |
| createdAt | DateTime | Required |

Rules:
- Audit logs are append-only for ordinary application roles.
- Never store secrets or full signed URLs.
- Record important permission, membership, scan, finding, remediation and verification changes.
- Define retention and access policy.
- System and worker actions must be identifiable.

---

# 7. Enumerations

The following values should be implemented as Prisma enums or validated lookup values. Use stable uppercase database values.

```prisma
enum UserStatus {
  ACTIVE
  SUSPENDED
  PENDING_DELETION
}

enum WorkspaceStatus {
  ACTIVE
  SUSPENDED
  ARCHIVED
}

enum WorkspaceRole {
  OWNER
  ADMIN
  DEVELOPER
  VIEWER
}

enum Platform {
  ANDROID
}

enum ApplicationStatus {
  ACTIVE
  ARCHIVED
}

enum AppVersionStatus {
  UPLOADING
  VALIDATING
  READY
  REJECTED
  FAILED
}

enum ArtifactKind {
  APK
  RAW_SCAN_RESULT
  REPORT
  EVIDENCE
}

enum ArtifactStatus {
  PENDING
  AVAILABLE
  QUARANTINED
  FAILED
  DELETED
}

enum ScanStatus {
  QUEUED
  VALIDATING
  ANALYZING
  NORMALIZING
  CLASSIFYING
  COMPLETED
  VALIDATION_FAILED
  SCAN_FAILED
  ENGINE_UNAVAILABLE
  TIMEOUT
  CANCELLED
}

enum EngineRunStatus {
  QUEUED
  RUNNING
  COMPLETED
  PARTIAL
  FAILED
  TIMEOUT
}

enum Severity {
  CRITICAL
  HIGH
  MEDIUM
  LOW
  INFO
}

enum Exploitability {
  CONFIRMED
  CONDITIONAL
  UNKNOWN
}

enum ValidationStatus {
  UNREVIEWED
  POTENTIAL
  OBSERVED
  CONFIRMED
  INCONCLUSIVE
}

enum FindingLifecycleStatus {
  OPEN
  IN_REMEDIATION
  READY_FOR_VERIFICATION
  VERIFIED_FIXED
  ACCEPTED_RISK
  FALSE_POSITIVE
  REOPENED
}

enum SecurityCategory {
  WEAKNESS
  PRIVACY
  MALICIOUS
}

enum AssignmentType {
  PRIMARY
  SECONDARY
}

enum ClassificationSource {
  RULE
  MANUAL
  REVIEW
}

enum EvidenceGrade {
  E0
  E1
  E2
  E3
}

enum EvidenceType {
  STATIC_INDICATOR
  CONFIGURATION
  OBSERVED_BEHAVIOUR
  DEMONSTRATED_VIOLATION
  MANUAL_REVIEW
  OTHER
}

enum MatchConfidence {
  HIGH
  MEDIUM
  LOW
}

enum RemediationStatus {
  OPEN
  IN_PROGRESS
  READY_FOR_VERIFICATION
  VERIFIED
  DEFERRED
  REJECTED
  NOT_APPLICABLE
}

enum VerificationOutcome {
  FIXED
  STILL_VULNERABLE
  INCONCLUSIVE
  NOT_RETESTED
}

enum ReportType {
  TECHNICAL
  EXECUTIVE
}

enum ReportFormat {
  PDF
  CSV
  XLSX
}

enum ReportStatus {
  QUEUED
  GENERATING
  COMPLETED
  FAILED
  EXPIRED
}

enum ActorType {
  USER
  SYSTEM
  WORKER
}
```

If future product requirements introduce additional platforms, do not add platform-specific fields indiscriminately to every application table. Evaluate platform-specific metadata tables or typed extension records.

---

# 8. Relationship and Integrity Rules

These rules must be enforced in the database where possible and in application services where cross-record business logic is required.

## 8.1 Tenant Consistency

For every workspace-owned relationship:
- Child and parent workspace IDs must match.
- A scan's application and version must belong to its workspace and each other.
- A scan finding's finding and scan must refer to the same workspace and application.
- A remediation and verification must belong to the same workspace as their finding.
- A report's application and scan must belong to the same workspace.

A normal foreign key on each individual ID does not automatically enforce these multi-column tenant consistency rules. Use composite foreign keys or carefully designed database constraints where practical, and enforce the remaining rules in transaction-safe services.

## 8.2 Composite Keys and Constraints

Consider composite unique constraints such as:
- `(workspace_id, user_id)` on workspace membership.
- `(workspace_id, application_id)` where needed for scoped references.
- `(application_id, fingerprint_version, fingerprint)` on persistent findings.
- `(taxonomy_version_id, code)` on security codes.
- `(scan_id, finding_id, engine_run_id)` on scan occurrences where the occurrence model permits one such row.
- `(storage_provider, bucket, object_key)` on artifacts.

Avoid adding a unique constraint that prevents legitimate multiple observations or reprocessing.

## 8.3 Deletion Policy

Recommended default:
- User: restrict deletion while ownership or required audit relationships remain unresolved.
- Workspace: archive first; hard deletion requires a deliberate retention-aware workflow.
- Application: archive, do not cascade-delete scan history.
- AppVersion: restrict deletion when scans reference it.
- Scan: restrict deletion while findings, engine runs or reports depend on it.
- Finding: retain historical record; use lifecycle state rather than deletion for false positives or accepted risk.
- Evidence: retain or apply controlled redaction/deletion policy.
- AuditLog: no ordinary user deletion.
- Artifact: coordinate database state and object-storage deletion asynchronously.

Do not use broad `onDelete: Cascade` across security history. Cascading deletion can destroy evidence and auditability.

---

# 9. Indexing Strategy

Indexes must reflect actual query patterns. Start with these baseline indexes and validate using `EXPLAIN ANALYZE` against representative data.

## 9.1 Users and Memberships

- Unique normalized user email.
- Unique `(workspaceId, userId)`.
- Index `(userId, createdAt)` for workspace listing.
- Index `(workspaceId, role)` for membership administration.

## 9.2 Applications and Versions

- Index `(workspaceId, status, updatedAt)`.
- Index `(workspaceId, applicationId)` on versions.
- Index `(applicationId, createdAt DESC)` for version history.
- Index on `packageName` only where package lookup is needed.
- Index artifact hash for deduplication or lookup where product policy requires it.

## 9.3 Scans

- Index `(workspaceId, createdAt DESC)`.
- Index `(applicationId, createdAt DESC)`.
- Index `(appVersionId, createdAt DESC)`.
- Index `(status, createdAt)` for queue and operations views.
- Unique idempotency scope.
- Index `(scanId, status)` on engine runs.

## 9.4 Findings

- Index `(workspaceId, lifecycleStatus, severity)`.
- Index `(applicationId, lifecycleStatus, severity)`.
- Index `(workspaceId, lastDetectedAt DESC)`.
- Index `(assignedToId, lifecycleStatus)`.
- Unique fingerprint identity per application and fingerprint version.
- Index `(findingId, createdAt)` on scan occurrences.
- Index `(scanId, findingId)` on scan occurrences.

Use a dedicated full-text search index or external search system only when ordinary indexed search no longer meets measured needs.

## 9.5 Evidence and Workflow

- Index `(findingId, createdAt DESC)` on evidence.
- Index `(workspaceId, grade)` where evidence filtering is common.
- Index `(findingId, status)` or equivalent on remediation.
- Index `(assignedToId, status, dueAt)` on remediation.
- Index `(findingId, createdAt DESC)` on verification.
- Index `(workspaceId, createdAt DESC)` on audit logs.
- Index `(resourceType, resourceId, createdAt DESC)` on audit logs.

## 9.6 JSONB Indexes

Do not add GIN indexes to every JSONB column. Add them only for demonstrated query requirements. Keep JSON metadata bounded and versioned.

---

# 10. Data Lifecycle and State Consistency

## 10.1 Application Version Lifecycle

```text
UPLOADING
   |
   v
VALIDATING
   |
   +----> REJECTED
   |
   +----> FAILED
   |
   v
READY
```

Only READY versions can be scanned.

## 10.2 Scan Lifecycle

```text
QUEUED
  |
  v
VALIDATING
  |
  v
ANALYZING
  |
  v
NORMALIZING
  |
  v
CLASSIFYING
  |
  v
COMPLETED
```

Failure states:
- VALIDATION_FAILED
- SCAN_FAILED
- ENGINE_UNAVAILABLE
- TIMEOUT
- CANCELLED

Persist state transitions. Do not derive scan status only from BullMQ job state.

## 10.3 Finding Lifecycle

A finding's lifecycle is separate from its validation status.

Example:

```text
OPEN
  |
  v
IN_REMEDIATION
  |
  v
READY_FOR_VERIFICATION
  |
  +----> OPEN / REOPENED (still vulnerable)
  |
  +----> VERIFIED_FIXED
```

Other outcomes:
- ACCEPTED_RISK
- FALSE_POSITIVE

A new scan occurrence after a verified fix may reopen the finding. Preserve the previous verification result.

## 10.4 Remediation Lifecycle

```text
OPEN
  |
  v
IN_PROGRESS
  |
  v
READY_FOR_VERIFICATION
  |
  v
VERIFIED
```

Alternative outcomes:
- DEFERRED
- REJECTED
- NOT_APPLICABLE

A remediation may be completed without the underlying vulnerability being fixed. Verification determines the security outcome.

## 10.5 Verification Lifecycle

A verification record is an immutable attempt with an outcome:
- FIXED
- STILL_VULNERABLE
- INCONCLUSIVE
- NOT_RETESTED

A later attempt creates another record; it must not overwrite the previous attempt.

---

# 11. Transactions and Concurrency

Use transactions for operations that must update related records consistently.

### 11.1 Create Scan

Within a controlled transaction:
1. Validate workspace and version relationships.
2. Check idempotency.
3. Create scan in QUEUED state.
4. Persist an outbox event or equivalent dispatch record.

Then dispatch the job outside the transaction or through an outbox publisher.

**Important:** A database transaction cannot atomically commit a PostgreSQL row and enqueue a Redis job. Use a transactional outbox pattern to prevent a scan record being committed while its job is lost, or a job being queued for a rolled-back scan.

### 11.2 Persist Scan Results

Within a transaction:
1. Confirm the scan is still eligible for result persistence.
2. Upsert or resolve persistent finding identities.
3. Create scan occurrences.
4. Create evidence records.
5. Create taxonomy assignments.
6. Update scan summary and terminal status.
7. Write appropriate audit or domain events.

Do not keep the transaction open while an engine runs.

### 11.3 Finding Updates

Use optimistic concurrency or guarded state transitions for updates where two reviewers could modify the same finding concurrently.

Do not silently overwrite an intervening update.

### 11.4 Outbox Pattern

Recommended table:

`OutboxEvent`
- `id`
- `workspaceId` nullable
- `aggregateType`
- `aggregateId`
- `eventType`
- `payload`
- `occurredAt`
- `publishedAt`
- `attemptCount`
- `lastError`

The publisher reads unpublished events and dispatches jobs/messages. Publication must be idempotent.

Do not place secrets or APK bytes in outbox payloads.

---

# 12. Multi-Tenant Security

Tenant isolation is a database and application requirement, not just a UI concern.

## 12.1 Required Controls

1. Resolve the authenticated user.
2. Resolve active workspace membership.
3. Verify role permissions.
4. Query resources using tenant context.
5. Validate tenant consistency across related records.
6. Authorize artifact access before generating download URLs.
7. Apply the same checks to background job initiation and report generation.
8. Test attempts to access another workspace's records by changing IDs.

## 12.2 Repository Contract

Tenant-owned repository methods should require workspace context.

Illustrative pattern:

```ts
interface TenantContext {
  workspaceId: string;
  userId: string;
  role: WorkspaceRole;
}

interface FindingRepository {
  findById(
    context: TenantContext,
    findingId: string
  ): Promise<Finding | null>;
}
```

Avoid generic methods such as `findById(id)` for tenant-owned entities unless they are private internal methods called only after authorization.

## 12.3 PostgreSQL Row-Level Security

RLS may be introduced as defence in depth.

If used:
- Set tenant context safely per database transaction/connection.
- Ensure connection pooling cannot leak tenant context between requests.
- Define policies for reads and writes.
- Test background workers and migrations.
- Do not assume RLS replaces application authorization.

Do not enable partial RLS policies that create a false sense of protection.

---

# 13. Data Retention, Privacy and Deletion

Retention policies must be configurable and documented before production launch.

Data classes:
- Account and workspace records.
- Application metadata.
- APK binaries.
- Raw scanner output.
- Normalized findings.
- Evidence artifacts.
- Reports.
- Audit logs.

Define:
- Default retention period.
- Workspace-specific retention options where supported.
- Legal or contractual holds if applicable.
- Deletion request workflow.
- Backup expiration behaviour.
- Object-storage lifecycle behaviour.
- What remains after a workspace is archived.

Deletion of an object must be coordinated:
1. Mark the artifact for deletion.
2. Verify that no protected workflow requires it.
3. Delete the object through the storage adapter.
4. Record the outcome.
5. Mark the artifact DELETED.
6. Retry failures safely.

Do not claim data is fully deleted until all applicable storage and backup retention processes have completed.

---

# 14. Prisma Implementation Requirements

The actual Prisma schema must be created in `packages/database/prisma/schema.prisma` or the repository's agreed location.

Recommended implementation practices:

1. Use explicit relation names where multiple relations connect the same models.
2. Add `@@index` and `@@unique` for documented query and integrity requirements.
3. Use `@db.Timestamptz` for timestamp columns.
4. Use `BigInt` for file sizes and version codes where appropriate.
5. Use `Json` only for bounded metadata and versioned rule definitions.
6. Avoid storing binary APK contents in Prisma `Bytes`.
7. Use explicit deletion behaviour.
8. Add migrations for every schema change.
9. Review generated SQL for composite constraints and indexes.
10. Test migrations against a disposable PostgreSQL database.
11. Never edit an already-applied production migration.
12. Use seed scripts for taxonomy definitions, not ad hoc production inserts.

### 14.1 Migration Strategy

- Development: create and review migrations using Prisma Migrate.
- CI: apply migrations to a clean test database.
- Staging: apply migrations before application deployment where required.
- Production: use a controlled migration job and backup/recovery plan.
- Avoid destructive schema changes without a staged expand-and-contract migration.

### 14.2 Seed Data

Seed the initial taxonomy:
- W01 through W10.
- P01 and P02.
- M01.

Seed data must be versioned and repeatable. Do not overwrite a published taxonomy version during routine seeding.

---

# 15. Suggested Prisma Model Skeleton

The following is a structural starting point, not a complete production schema. The implementation must add all fields, relations, indexes, composite constraints and enums specified in this document.

```prisma
model User {
  id            String   @id @default(uuid()) @db.Uuid
  email         String   @unique
  name          String?
  passwordHash  String?
  createdAt     DateTime @default(now()) @db.Timestamptz(6)
  updatedAt     DateTime @updatedAt @db.Timestamptz(6)

  memberships   WorkspaceMember[]
}

model Workspace {
  id          String   @id @default(uuid()) @db.Uuid
  name        String
  slug        String   @unique
  ownerId     String   @db.Uuid
  createdAt   DateTime @default(now()) @db.Timestamptz(6)
  updatedAt   DateTime @updatedAt @db.Timestamptz(6)

  members     WorkspaceMember[]
  applications Application[]
}

model WorkspaceMember {
  id          String        @id @default(uuid()) @db.Uuid
  workspaceId String        @db.Uuid
  userId      String        @db.Uuid
  role        WorkspaceRole
  createdAt   DateTime      @default(now()) @db.Timestamptz(6)

  workspace   Workspace     @relation(fields: [workspaceId], references: [id], onDelete: Restrict)
  user        User          @relation(fields: [userId], references: [id], onDelete: Restrict)

  @@unique([workspaceId, userId])
  @@index([userId])
}

model Application {
  id          String   @id @default(uuid()) @db.Uuid
  workspaceId String   @db.Uuid
  name        String
  packageName String?
  createdAt   DateTime @default(now()) @db.Timestamptz(6)
  updatedAt   DateTime @updatedAt @db.Timestamptz(6)

  workspace   Workspace @relation(fields: [workspaceId], references: [id], onDelete: Restrict)
  versions    AppVersion[]

  @@index([workspaceId, updatedAt])
}

model AppVersion {
  id            String   @id @default(uuid()) @db.Uuid
  workspaceId   String   @db.Uuid
  applicationId String   @db.Uuid
  packageName   String
  versionName   String?
  versionCode   BigInt?
  createdAt     DateTime @default(now()) @db.Timestamptz(6)

  application   Application @relation(fields: [applicationId], references: [id], onDelete: Restrict)
  scans         Scan[]

  @@index([applicationId, createdAt])
}

model Scan {
  id            String     @id @default(uuid()) @db.Uuid
  workspaceId   String     @db.Uuid
  applicationId String     @db.Uuid
  appVersionId  String     @db.Uuid
  status        ScanStatus @default(QUEUED)
  createdAt     DateTime   @default(now()) @db.Timestamptz(6)
  updatedAt     DateTime   @updatedAt @db.Timestamptz(6)

  appVersion    AppVersion @relation(fields: [appVersionId], references: [id], onDelete: Restrict)
  engineRuns    ScanEngineRun[]
  occurrences   ScanFinding[]

  @@index([workspaceId, createdAt])
  @@index([applicationId, createdAt])
}

model Finding {
  id                 String   @id @default(uuid()) @db.Uuid
  workspaceId        String   @db.Uuid
  applicationId      String   @db.Uuid
  fingerprint        String
  fingerprintVersion String
  title              String
  description        String
  createdAt          DateTime @default(now()) @db.Timestamptz(6)
  updatedAt          DateTime @updatedAt @db.Timestamptz(6)

  occurrences        ScanFinding[]

  @@unique([applicationId, fingerprintVersion, fingerprint])
  @@index([workspaceId, createdAt])
}

model ScanFinding {
  id          String   @id @default(uuid()) @db.Uuid
  workspaceId String   @db.Uuid
  scanId      String   @db.Uuid
  findingId   String   @db.Uuid
  createdAt   DateTime @default(now()) @db.Timestamptz(6)

  scan        Scan     @relation(fields: [scanId], references: [id], onDelete: Restrict)
  finding     Finding  @relation(fields: [findingId], references: [id], onDelete: Restrict)

  @@index([scanId])
  @@index([findingId, createdAt])
}
```

Before using this skeleton:
- Add all missing models and enums.
- Add missing relation fields.
- Add tenant-consistency constraints.
- Add the complete lifecycle and provenance fields.
- Review Prisma support for required composite foreign keys and database-specific constraints.
- Generate and inspect the SQL migration.
- Run migration and integration tests.

Do not treat this excerpt as a deployable schema.

---

# 16. Query Patterns the Schema Must Support

The schema must support these common operations efficiently.

### Workspace dashboard
- Count active applications.
- Count open findings by severity.
- Count findings awaiting review.
- Count verified fixes.
- Show recent scans.
- Show recent activity.

### Application detail
- Fetch application metadata.
- List versions.
- List scans by date.
- Show latest scan status.
- Compare findings across versions.

### Findings list
- Filter by workspace and application.
- Filter by severity.
- Filter by taxonomy code.
- Filter by evidence grade.
- Filter by validation and lifecycle status.
- Filter by assignee.
- Sort by last detected date.

### Finding detail
- Fetch persistent finding.
- Fetch all scan occurrences.
- Fetch taxonomy assignments.
- Fetch evidence.
- Fetch remediation records.
- Fetch verification history.
- Fetch status history.

### Worker processing
- Claim eligible scan jobs.
- Load scan and artifact metadata.
- Persist engine runs.
- Match findings.
- Insert occurrences idempotently.
- Update scan lifecycle.

### Reports
- Fetch a consistent authorized snapshot.
- Include scan and application version metadata.
- Include findings and evidence.
- Include remediation and verification outcomes.

All list queries must be paginated. Avoid unbounded nested includes that load an entire application's security history in one request.

---

# 17. Data Integrity and Quality Tests

Automated tests must verify:

1. A user cannot have duplicate membership in a workspace.
2. A scan cannot reference an application version from another application.
3. A scan finding cannot link a finding from another workspace.
4. A finding cannot be assigned a code from an unrelated taxonomy version.
5. A finding cannot be marked verified fixed without an acceptable verification workflow.
6. A report cannot expose an artifact from another workspace.
7. Repeated worker delivery does not create duplicate scan occurrences.
8. A repeated scan can create new occurrences for an existing persistent finding.
9. A finding that reappears after verification retains its previous verification history.
10. A workspace cannot lose its final owner.
11. An expired invitation cannot be accepted.
12. A deleted or quarantined artifact cannot be scanned.
13. A scan cannot reach COMPLETED while required processing stages remain incomplete.
14. A failed engine run remains visible in scan history.
15. Historical taxonomy versions remain unchanged after a new version is published.

---

# 18. Database Operational Requirements

## 18.1 Backups

Production must have:
- Automated database backups.
- Defined recovery point objective (RPO).
- Defined recovery time objective (RTO).
- Periodic restore tests.
- Restricted backup access.
- Encryption at rest where supported.

A backup is not proven usable until a restore has been tested.

## 18.2 Migrations

- Review migration SQL.
- Avoid long blocking migrations on large tables.
- Use staged migrations for destructive changes.
- Monitor migration duration and locks.
- Keep schema changes backward compatible during rolling deployments where possible.

## 18.3 Monitoring

Monitor:
- Connection pool saturation.
- Slow queries.
- Lock waits.
- Deadlocks.
- Database disk usage.
- Table and index growth.
- Replication health if replicas are used.
- Backup completion.
- Migration failures.

## 18.4 Connection Management

Use bounded connection pools. Avoid opening a new database connection for every background task without concurrency controls.

API and worker pool sizes must be configured together so their combined connections remain within database capacity.

---

# 19. Future Extensions

These are not MVP requirements. Add them only when the relevant product capability is approved.

### 19.1 Integrations

Potential entities:
- `IntegrationConnection`
- `IntegrationInstallation`
- `IntegrationWebhookEvent`
- `ExternalIssueLink`

Store provider credentials in a secure secret store, not ordinary plaintext database fields.

### 19.2 Notifications

Potential entities:
- `Notification`
- `NotificationPreference`
- `NotificationDelivery`

Avoid coupling core finding persistence to a specific email or messaging provider.

### 19.3 Billing

Potential entities:
- `Subscription`
- `Plan`
- `UsageRecord`
- `InvoiceReference`
- `PaymentProviderEvent`

Keep payment-provider payloads and sensitive payment credentials out of core security tables.

### 19.4 Dynamic Analysis

Potential entities:
- `DynamicTestRun`
- `DeviceProfile`
- `RuntimeObservation`
- `NetworkObservation`

Dynamic analysis requires a separate threat model and isolated Android execution environment.

### 19.5 Finding Relationships

Potential entity:
- `FindingRelationship`

Could represent:
- DUPLICATE_OF
- RELATED_TO
- SUPERSEDES
- SPLIT_FROM
- MERGED_INTO

Do not merge finding identities without retaining historical references.

---

# 20. Implementation Checklist

## Foundation
- [ ] Configure PostgreSQL.
- [ ] Configure Prisma.
- [ ] Establish UUID and timestamp conventions.
- [ ] Implement User.
- [ ] Implement Workspace.
- [ ] Implement WorkspaceMember.
- [ ] Implement WorkspaceInvitation.
- [ ] Add tenant-scoped repository patterns.

## Applications and Artifacts
- [ ] Implement Application.
- [ ] Implement AppVersion.
- [ ] Implement Artifact.
- [ ] Add storage adapter.
- [ ] Add hash and metadata validation.
- [ ] Add lifecycle constraints.

## Scanning
- [ ] Implement Scan.
- [ ] Implement ScanEngineRun.
- [ ] Implement OutboxEvent.
- [ ] Implement ScanFinding.
- [ ] Add idempotency constraints.
- [ ] Add scan state transition tests.

## Findings and Evidence
- [ ] Implement Finding.
- [ ] Implement FindingStatusHistory.
- [ ] Implement TaxonomyVersion.
- [ ] Implement SecurityCode.
- [ ] Implement ClassificationRuleVersion and rules.
- [ ] Implement FindingCodeAssignment.
- [ ] Implement Evidence.
- [ ] Implement EvidenceArtifact.
- [ ] Add fingerprinting and matching tests.

## Remediation and Verification
- [ ] Implement Remediation.
- [ ] Implement RemediationComment.
- [ ] Implement Verification.
- [ ] Implement VerificationFindingMatch.
- [ ] Add lifecycle consistency tests.
- [ ] Add reintroduced finding tests.

## Reporting and Governance
- [ ] Implement Report.
- [ ] Implement AuditLog.
- [ ] Define retention rules.
- [ ] Define artifact deletion workflow.
- [ ] Add indexes for dashboard and findings queries.
- [ ] Add backup and restore procedures.

## Release Gate
- [ ] Review schema against PRD.
- [ ] Review schema against ARCHITECTURE.md.
- [ ] Generate and inspect migrations.
- [ ] Run clean-database migration tests.
- [ ] Run tenant isolation tests.
- [ ] Run idempotency tests.
- [ ] Run restore test.
- [ ] Document unresolved schema decisions.

---

# 21. Open Database Decisions

Resolve these before production:

1. Whether authentication is local, managed, or hybrid.
2. Whether workspace ownership is represented only by membership role or also by a denormalized owner reference.
3. Exact artifact retention periods.
4. Whether multiple APK builds with the same package/version metadata are grouped under one AppVersion or represented as separate build records.
5. Whether evidence changes are append-only or use versioned revisions.
6. Whether finding fingerprint uniqueness needs a split/merge model from the first release.
7. Whether PostgreSQL RLS is enabled in the MVP.
8. Whether reports store a full data snapshot or a snapshot reference with immutable source records.
9. Whether notifications and comments are included in the first commercial release.
10. Exact partial-index and composite-foreign-key implementation supported by the selected Prisma version.

Resolve decisions through documented ADRs. Do not silently invent behaviour in application code.

---

# 22. Definition of Done

The database layer is ready for MVP integration when:

- All core entities and relationships are implemented.
- Workspace ownership and tenant consistency are enforced.
- Core lifecycle states are explicit.
- APK binaries and large artifacts are stored outside PostgreSQL.
- Scan engine provenance is retained.
- Persistent findings are separate from scan occurrences.
- Taxonomy versions and evidence are traceable.
- Remediation and verification history is preserved.
- Idempotency is enforced for retryable operations.
- Important indexes exist for supported query patterns.
- Deletion policies protect security history.
- Migrations are repeatable and tested.
- Tenant isolation and data integrity tests pass.
- Backup and restore procedures are documented and tested.

## Final Database Principle

AppGuard's database must preserve the history and evidence behind every security outcome.

A finding is not merely a row in a scanner report. It is a persistent security issue with observations, evidence, classification, remediation attempts and verification history.

**The database must make it possible to explain what was detected, when it was detected, why it was classified, what was done about it, and what evidence supports the final outcome.**

---

## 23. Phase 2 Prisma baseline

The repository schema and initial migration are `packages/database/prisma/schema.prisma` and `packages/database/prisma/migrations/20270101160000_phase2_baseline/migration.sql`. The executable model contains users, revocable sessions, hashed password reset tokens, workspaces/members/invitations, applications/versions, private artifact upload metadata, scans/outbox events/engine runs, persistent findings and scan occurrences, taxonomy assignments, evidence/history, remediation/comments, verification attempts, reports, and audit events.

The HTTP API exposes the uppercase enum values used by this schema. In particular, scan states are `QUEUED`, `UPLOAD_VALIDATING`, `EXTRACTING_METADATA`, `RUNNING`, `COMPLETED`, `FAILED`, `CANCELLED`, and `TIMED_OUT`; finding lifecycle and verification are independent. Prisma foreign keys and application transactions protect ordinary parent relationships. Tenant consistency across distinct parent IDs is checked in workspace-scoped API queries; PostgreSQL RLS is not currently enabled.

The initial migration adds a PostgreSQL partial unique index for one active APK upload per version (`PENDING`, `UPLOADED`, `VALIDATING`, or `AVAILABLE`). The schema also scopes scan and report idempotency keys by workspace. The outbox is the durable handoff boundary, but a publisher/worker is not supplied, so queued jobs are not executed by this baseline.

To apply locally, configure `DATABASE_URL`, start PostgreSQL with `docker compose up -d postgres`, then run `npm run db:migrate`; `npm run db:generate` regenerates Prisma Client. The API stores APK/report bytes under `UPLOAD_DIR`, outside the database. This baseline validates ZIP structure and an Android manifest entry but does not verify APK signatures or extract Android metadata; those checks belong to a separately isolated analysis/validation worker before production.
