# 12.4 Phase 2 Implementation Specification

**Product:** AppGuard
**Document:** `phase2.md`
**Status:** Proposed implementation baseline
**Scope:** Shared backend, persistence, REST API, upload and scan infrastructure, findings workflow, and reporting foundations for the Android MVP

This document defines the requirements that must be implemented to complete Phase 2. It extends `PRD.md`, `API.md`, and `ARCHITECTURE.md` when available. In case of conflict, the more specific API contract in `API.md` governs endpoint behavior, while this document governs domain and implementation requirements.

## 12.4.1 Normative language

The terms **must**, **must not**, **should**, and **may** indicate required, prohibited, recommended, and optional behavior respectively.

Any completed implementation must be verifiable by an automated test or a documented operational check. “Authenticated,” “authorized,” “validated,” and “isolated” are not acceptable as implementation statements without an enforced control.

---

# 13. Target Repository Structure

The target monorepo is a recommended organization, not a mandate to introduce every package before it has an implementation. Avoid empty placeholder packages.

```text
appguard/
├── apps/
│   ├── web/
│   │   ├── app/
│   │   ├── components/
│   │   ├── features/
│   │   ├── hooks/
│   │   └── lib/
│   │
│   ├── api/
│   │   ├── src/
│   │   │   ├── auth/
│   │   │   ├── workspaces/
│   │   │   ├── applications/
│   │   │   ├── uploads/
│   │   │   ├── scans/
│   │   │   ├── findings/
│   │   │   ├── remediation/
│   │   │   ├── verification/
│   │   │   ├── reports/
│   │   │   └── audit/
│   │   └── test/
│   │
│   └── scanner-worker/
│       ├── src/
│       │   ├── jobs/
│       │   ├── engines/
│       │   ├── normalizers/
│       │   ├── classifiers/
│       │   ├── evidence/
│       │   └── security/
│       └── test/
│
├── packages/
│   ├── database/
│   ├── contracts/
│   ├── security-taxonomy/
│   ├── analysis-engine/
│   ├── validation/
│   └── config/
│
├── infrastructure/
│   ├── docker/
│   ├── mobsf/
│   ├── redis/
│   └── deployment/
│
├── docs/
│   ├── PRD.md
│   ├── API.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── SECURITY.md
│   ├── TAXONOMY.md
│   ├── TESTING.md
│   └── ROADMAP.md
│
├── docker-compose.yml
├── pnpm-workspace.yaml
└── README.md
```

Rules:

- The public API must not contain scanner implementation details or execute scanner binaries.
- Scanner engines must communicate through versioned internal contracts.
- UI code must not depend on raw MobSF or engine-specific response shapes.
- Domain, database, and transport schemas must be distinct where their stability requirements differ.
- Shared workspace isolation, authorization, validation, and audit behavior must be implemented once and reused by controllers.

---

# 13. Database Requirements

## 13.1 Core Entities

| Entity | Purpose |
|---|---|
| User | Authentication identity and account state |
| Session/RefreshToken | Revocable authenticated sessions |
| Workspace | Tenant or team environment |
| WorkspaceMember | Workspace membership and role |
| WorkspaceInvitation | Pending membership invitation |
| Application | Registered Android application |
| AppVersion | One Android application version |
| ArtifactUpload | APK upload lifecycle and private storage reference |
| Scan | One queued, executed, or terminated analysis |
| ScanEngineRun | Execution details for one engine within a scan |
| Finding | Persistent security issue identity associated with an application or workspace |
| ScanFinding | Finding occurrence produced or not produced in a specific scan |
| SecurityCode | Versioned taxonomy code |
| FindingCodeAssignment | Taxonomy codes associated with a finding |
| Evidence | Evidence supporting or contradicting a finding |
| Remediation | Remediation work and progress |
| Verification | Retest and verification outcome |
| Report | Generated report metadata |
| AuditLog | Security and administrative activity |

Entity names may change by ORM, but the persisted concepts and relationships must remain distinct.

## 13.2 Ownership and Isolation

Every tenant-owned resource must retain a `workspaceId` directly or through a non-bypassable parent relationship:

- Workspace memberships and invitations belong to a workspace.
- Applications and app versions belong to a workspace.
- Uploads and scans belong to a workspace and application/version.
- Findings belong to a workspace and application.
- Remediations and verifications belong to a workspace and finding.
- Reports belong to a workspace and source scan or application context.
- Audit records must include the workspace when the action is workspace-scoped.

The API must enforce workspace membership and resource permissions on every operation. Row-level security or equivalent database-level isolation must be used when possible. Tests must verify direct object ID access across tenants returns `404 Not Found` or a non-disclosing equivalent.

## 13.3 Persistent Finding and Scan Occurrence

The same weakness may appear across multiple scans. A persistent `Finding` must therefore be separate from `ScanFinding`.

Required semantics:

- `Finding` stores persistent identity, current status, owner, and aggregated review state.
- `ScanFinding` stores the finding identity, scan identity, engine occurrence, confidence, evidence, and result state for that scan.
- Fingerprints must be versioned and stable within a defined matching scope.
- A new scan may create, match, open, or supersede a finding occurrence according to documented matching rules.
- A fixed or resolved finding must not be silently deleted when a later scan changes its status.
- Historical remediation and verification records must remain immutable except by explicitly audited corrections.

## 13.4 Required Enumerations

Implementations must store and validate the following states rather than using ambiguous booleans:

| Domain | Required values |
|---|---|
| Scan | `queued`, `upload_validating`, `extracting_metadata`, `running`, `completed`, `failed`, `cancelled`, `timed_out` |
| Finding | `open`, `accepted_risk`, `fixed`, `false_positive`, `inconclusive`, `archived` |
| Remediation | `open`, `in_progress`, `blocked`, `ready_for_verification`, `completed`, `cancelled` |
| Verification | `pending`, `fixed`, `regressed`, `remains`, `inconclusive`, `unable_to_verify` |
| Evidence grade | `E0`, `E1`, `E2`, `E3` |
| Severity | `critical`, `high`, `medium`, `low`, `info` |

Additional workflow states require migration and API documentation.

## 13.5 Taxonomy and Scanner Provenance

Every classification assignment must preserve:

- Taxonomy code
- Taxonomy version
- Assignment source (`engine`, `rule`, or `manual`)
- Assigner or system identity
- Timestamp
- Confidence or uncertainty, if known

Every `ScanEngineRun` must preserve:

- Engine name
- Engine version
- Configuration and profile
- Start and completion timestamps
- Exit status
- APK identity and SHA-256
- Test conditions
- Warnings and limitations
- Raw output reference or explicit absence

Raw outputs must be access-controlled and must not be returned in normal finding list responses.

## 13.6 Evidence Provenance

Every evidence record must include:

- Source engine or evidence collector
- Source rule or indicator
- Associated scan and finding/occurrence
- Evidence grade
- Extracted value or private artifact reference
- Timestamp
- Collection or extraction limitations
- Whether the evidence supports or contradicts the finding

Evidence must not contain secrets, credentials, private keys, or unrelated file content. Sensitive evidence must be redacted before persistence or response serialization.

## 13.7 Indexes and Constraints

Schema migrations must enforce, at minimum:

- Unique workspace slug or other documented workspace identifier
- Unique application identity within a workspace
- Unique upload intent/idempotency key within the relevant scope
- Unique SHA-256 for a completed artifact only when the design uses artifact deduplication
- One active remediating record per policy if the workflow requires it
- Indexes for workspace, application, version, scan, finding, status, and creation time
- Foreign keys for all tenant hierarchy relationships
- Soft deletion or archival fields rather than destructive deletion of audit/review history

---

# 14. API Requirements

Use REST APIs under `/api/v1`. The detailed request and response schemas remain authoritative in `API.md`; this section defines required additions and behavior.

## 14.1 Authentication

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `POST /api/v1/auth/forgot-password`
- `POST /api/v1/auth/reset-password`
- `GET /api/v1/auth/me`

All protected endpoints must require a valid authenticated session. Refresh or session rotation behavior must be documented and tested. Password reset tokens must be single-use, short-lived, and not exposed in API responses.

## 14.2 Workspaces

- `POST /api/v1/workspaces`
- `GET /api/v1/workspaces`
- `GET /api/v1/workspaces/:id`
- `PATCH /api/v1/workspaces/:id`
- `GET /api/v1/workspaces/:id/members`
- `POST /api/v1/workspaces/:id/invitations`
- `PATCH /api/v1/workspaces/:id/members/:memberId`
- `DELETE /api/v1/workspaces/:id/members/:memberId`

Workspace members must have documented roles. For the MVP, `owner`, `admin`, `analyst`, and `viewer` are the recommended baseline. Mutating, export, invite, and report operations must require at least the minimum role documented in the authorization policy.

## 14.3 Applications and Versions

- `POST /api/v1/applications`
- `GET /api/v1/applications`
- `GET /api/v1/applications/:id`
- `PATCH /api/v1/applications/:id`
- `DELETE /api/v1/applications/:id`
- `GET /api/v1/applications/:id/history`
- `POST /api/v1/applications/:id/versions`
- `GET /api/v1/applications/:id/versions`
- `GET /api/v1/versions/:id`

`DELETE` for applications must archive the application unless a stronger account deletion operation is implemented. It must not remove findings, audit records, reports, or evidence by default.

## 14.4 Uploads

- `POST /api/v1/versions/:id/uploads`
- `GET /api/v1/versions/:id`
- `POST /api/v1/uploads/:id/complete`
- `GET /api/v1/uploads/:id/download`

The exact upload contract may use pre-signed storage URLs or direct multipart upload, but must provide:

- Server-generated upload intent
- Maximum APK size
- Accepted MIME and archive validation
- SHA-256 calculation or verification
- Upload expiration
- Complete/abort states
- Idempotency
- Private download authorization

Completing an upload must not trust a client-reported hash; the server must calculate or verify the artifact hash before scan acceptance.

## 14.5 Scans

- `POST /api/v1/versions/:id/scans`
- `GET /api/v1/scans`
- `GET /api/v1/scans/:id`
- `GET /api/v1/scans/:id/findings`
- `POST /api/v1/scans/:id/cancel`

Creating a scan must:

1. Validate application/version ownership.
2. Validate that an upload is complete and accepted.
3. Return `202 Accepted` and create a durable queued job.
4. Return an idempotent result when the same idempotency key is reused.
5. Refuse duplicate active work when the duplicate rule is enabled.
6. Preserve engine configuration and taxonomy version.

Scan updates must be delivered through polling and may additionally use server-sent events or webhooks. Webhooks must be signed and retry-safe.

## 14.6 Findings

- `GET /api/v1/findings`
- `GET /api/v1/findings/:id`
- `PATCH /api/v1/findings/:id`
- `GET /api/v1/findings/:id/history`
- `GET /api/v1/findings/:id/evidence`
- `POST /api/v1/findings/:id/comments`

Finding updates must support optimistic concurrency and must create audit history for status, severity, classification, owner, or evidence changes.

List endpoints must support cursor or offset pagination, filtering, sorting, and documented maximum page sizes. Default ordering must be explicit. Public list responses must not include raw engine output or private storage paths.

## 14.7 Remediation

- `POST /api/v1/findings/:id/remediations`
- `GET /api/v1/remediations`
- `GET /api/v1/remediations/:id`
- `PATCH /api/v1/remediations/:id`
- `POST /api/v1/remediations/:id/comments`

## 14.8 Verification

- `POST /api/v1/findings/:id/verifications`
- `GET /api/v1/findings/:id/verifications`
- `GET /api/v1/verifications/:id`

Verification creation must require a target app version or scan. The outcome must record matching methodology and limitations and must not infer fixed status solely from disappearance.

## 14.9 Reporting

- `POST /api/v1/scans/:id/reports`
- `GET /api/v1/reports`
- `GET /api/v1/reports/:id`
- `GET /api/v1/reports/:id/download`

Report generation must be asynchronous. The report record must expose generation status and must preserve the report format, data snapshot version, and source scan. Downloads must use short-lived authorized URLs.

## 14.10 Standard API Behavior

All endpoints must enforce authentication, authorization, validation, rate limits where appropriate, concurrency control, and consistent error responses.

Required response conventions:

- JSON request and response bodies use `application/json`.
- Timestamps use ISO 8601 UTC strings.
- Collection responses include total count or cursor state, page metadata, and stable item ordering.
- Successful mutations return the affected resource or an asynchronous operation reference.
- `202` is used for queued work, not completion.
- `409` is used for conflicting state or optimistic concurrency conflicts.
- `422` is used for valid JSON that violates domain rules.
- Errors use a stable code, human-readable message, request ID, and field details where relevant.
- Unexpected errors must not return stack traces or secrets.

---

# 15. Scan Lifecycle and Job Contract

The scan state machine must be enforced and append-only:

```text
queued
  -> upload_validating
  -> extracting_metadata
  -> running
  -> completed
  -> failed
  -> cancelled
  -> timed_out
```

Terminal states must not transition back except through an explicitly created rescan or audited administrative retry.

## 15.1 Intake

The system must:

1. Validate file size and container format.
2. Confirm the APK signature and archive structure.
3. Calculate SHA-256.
4. Extract package, version, and build metadata.
5. Quarantine invalid files.
6. Store the artifact in private object storage.
7. Create a durable analysis job.

## 15.2 Worker Processing

The worker must:

- Use one immutable scan configuration snapshot.
- Emit heartbeats and progress.
- Preserve partial engine results before terminal failure.
- Retry only recoverable infrastructure or temporary engine failures.
- Avoid retrying invalid APK or permanent validation failures.
- Prevent the same job from producing duplicate results under at-least-once delivery.
- Make engine timeout and worker termination states observable.

## 15.3 Finding Matching

Engine results must pass through a versioned normalizer and classifier. Matching must use a documented identity:

- Application/package identity
- APK or version context
- Fingerprint version
- Engine rule
- Location and affected component
- Certainty or fallback matching criteria

Finding reassessment must not change immutable historical scan occurrences. It may create a new review or correction event.

---

# 16. Security and Isolation Requirements

## 16.1 Uploaded Artifact Isolation

Uploaded APK files are untrusted. Minimum controls:

- Separate public API and scanner worker execution environments.
- Isolated containers or equivalent worker sandboxes.
- CPU, memory, process, disk, and execution-time limits.
- Default-deny network policy for scanner workers.
- No production credentials, host secrets, or database write access inside workers.
- Temporary working directories with cleanup after completion.
- Validation of scanner output size and structure before parsing.
- Restricted access to raw engine results and private artifacts.
- Worker resource and abnormal-failure monitoring.
- Malware scanning or equivalent quarantine where infrastructure supports it.

## 16.2 Authorization

Authorization must deny by default and must check:

- Authenticated session
- Workspace membership
- Workspace role
- Resource ownership
- Action-specific permissions
- Tenant and artifact isolation

All authorization decisions must happen server-side. UI hidden controls are not access control.

## 16.3 Secrets and Data Protection

- Production traffic must use HTTPS.
- Passwords and reset secrets must use suitable one-way hashing.
- Secrets must be in a secret manager or environment-provided configuration.
- Secrets must not appear in source control, logs, reports, or API errors.
- Private artifacts must require authenticated signed access.
- Data retention and deletion policies must be implemented and tested.
- Backup and restore procedures must be established before commercial launch.

---

# 17. Testing and Release Gates

## 17.1 Unit Tests

Required coverage:

- Classification rules
- Finding normalization
- Fingerprint generation
- Evidence-grade validation
- Risk calculation
- Verification matching
- Request validation
- Authorization policies
- State transition guards

## 17.2 Integration Tests

Required coverage:

- API to database transactions
- Direct upload and pre-signed upload flows
- Object storage lifecycle
- Redis/BullMQ job processing
- Duplicate job delivery
- Scanner integration
- Report generation
- Audit persistence

## 17.3 End-to-End Tests

At minimum, validate:

1. Registration and authentication
2. Workspace creation
3. Application and version registration
4. APK upload
5. Scan initiation
6. Scan completion
7. Finding review
8. Remediation assignment
9. Updated APK upload
10. Retest and verification
11. Report creation and download

## 17.4 Security Tests

Required security test cases:

- Cross-workspace object access
- Unauthorized application, finding, upload, and report operations
- Upload file-size and format abuse
- Path traversal and malicious archive handling
- SQL/NoSQL injection
- Authentication and reset-token misuse
- Secret exposure in logs or responses
- Worker isolation and network restrictions
- Idempotency and race conditions
- Rate-limit behavior

## 17.5 Reference Test Applications

Testing may use licensed, authorized vulnerable Android applications and official testing guidance such as OWASP MASTG resources. Test targets must be recorded as non-production fixtures.

---

# 18. Acceptance Criteria

Phase 2 is complete only when all relevant items are verified:

- [ ] User registration, login, logout, password reset, and session handling work.
- [ ] Workspace and role-based membership operations are enforced.
- [ ] A workspace cannot access another workspace's resources.
- [ ] Applications, versions, and private APK uploads persist correctly.
- [ ] Invalid, oversized, duplicate, expired, or partially uploaded artifacts are rejected safely.
- [ ] Scan jobs are acknowledged asynchronously and transition through documented states.
- [ ] Job retries and at-least-once delivery do not duplicate findings or terminal results.
- [ ] MobSF and normalized engine output preserve provenance and taxonomy version.
- [ ] Findings, evidence, remediation, verification, and history are auditable.
- [ ] Raw evidence and private artifacts require authorization.
- [ ] Reports generate asynchronously and are downloadable only by authorized users.
- [ ] API validation, pagination, errors, and concurrency behavior match this spec and `API.md`.
- [ ] Automated tenant-isolation and security tests pass.
- [ ] Backup, restore, and data retention procedures are documented and exercised.
- [ ] The core workflow passes end-to-end testing.

---

# 19. Implementation Sequence

1. **Foundation:** monorepo, migrations, authentication, workspace authorization, audit log
2. **Applications:** application/version domain, API contracts, fixture data
3. **Artifacts:** private upload lifecycle, validation, hashing, storage cleanup
4. **Orchestration:** durable queue, scan state machine, cancellation, retries
5. **Analysis:** isolated worker, MobSF integration, output preservation
6. **Normalization:** shared finding model, taxonomy, evidence, deduplication
7. **Workflow:** findings review, remediation, verification, history
8. **Reports:** generation jobs, formats, downloads, audit events
9. **Release:** security testing, performance testing, backups, documentation

Do not begin report or UI work before durable scan and finding persistence is stable.
