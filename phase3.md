# Phase 3: Analysis, Classification, and Workflow Specification

**Product:** AppGuard
**Document:** `phase3.md`
**Status:** Proposed implementation baseline
**Phase goal:** Convert raw scanner output into auditable, normalized findings and complete the review, remediation, verification, and reporting workflow.
**Scope:** Android static analysis MVP
**Implementation sequence:** Phase 2 upload and scan infrastructure must be complete and stable before Phase 3 work begins.

This document defines the implementation requirements for the analysis and workflow release. It extends `phase2.md`, `PRD.md`, `API.md`, `DATABASE.md`, `SECURITY.md`, and `DASHBOARD_UI.md`.

Source precedence:

1. `API.md` governs public and internal endpoint behavior.
2. `DATABASE.md` governs persistence, relationships, states, and retention.
3. `SECURITY.md` governs security and isolation behavior.
4. `phase2.md` governs Phase 2 backend and infrastructure requirements.
5. This document governs analysis quality, workflow behavior, testable release gates, and cross-cutting acceptance criteria.
6. `PRD.md` governs product scope. Marketing targets and roadmap dates in this document are not commitments.

If documents conflict, stop and resolve the conflict in the documents and implementation rather than choosing an implicit behavior.

## 1. Normative Language

The terms **must**, **must not**, **should**, and **may** indicate required, prohibited, recommended, and optional behavior.

Every **must** requirement must be enforced by implementation and verifiable by an automated test or documented operational check. UI behavior is not authorization or validation.

## 2. Scope and Audit Resolution

Phase 3 means the following Android MVP capability is complete:

- MobSF and built-in engine output is preserved and normalized.
- Findings, occurrences, taxonomy assignments, evidence, history, remediation, verification, reports, and audit events are persistent.
- Authorized users can review findings and track remediation.
- A later completed scan can reassess an existing finding without overwriting historical scan occurrences.
- Verification can only claim fixed status when the required comparable evidence exists.
- A report exposes a snapshot of the recorded source data and is downloadable only by authorized workspace members.

The following items are not part of this baseline:

- Web application scanning.
- REST or GraphQL API security scanning.
- Dynamic Android instrumentation.
- iOS analysis.
- AI-generated findings or automated security decisions.
- Autonomous remediation.
- CI/CD integrations.
- Supply-chain security or source repository analysis.

Web and API scanning are separate future phases. They must not appear as usable navigation or imply availability in the Android MVP.

## 3. Terminology and Enum Alignment

Public API enum values must match `API.md` and the persisted Prisma/database enum values. Unless a specific external contract requires otherwise, JSON enum values are uppercase:

| Domain | Required values |
|---|---|
| Scan | `QUEUED`, `UPLOAD_VALIDATING`, `EXTRACTING_METADATA`, `RUNNING`, `COMPLETED`, `FAILED`, `CANCELLED`, `TIMED_OUT` |
| Finding | `OPEN`, `ACCEPTED_RISK`, `FIXED`, `FALSE_POSITIVE`, `INCONCLUSIVE`, `ARCHIVED` |
| Finding validation | `UNREVIEWED`, `POTENTIAL`, `OBSERVED`, `CONFIRMED`, `INCONCLUSIVE` |
| Remediation | `OPEN`, `IN_PROGRESS`, `BLOCKED`, `READY_FOR_VERIFICATION`, `COMPLETED`, `CANCELLED` |
| Verification | `PENDING`, `FIXED`, `REGRESSED`, `REMAINS`, `INCONCLUSIVE`, `UNABLE_TO_VERIFY` |
| Evidence grade | `E0`, `E1`, `E2`, `E3` |
| Severity | `CRITICAL`, `HIGH`, `MEDIUM`, `LOW`, `INFO` |

Severity and evidence grade are independent dimensions. A critical finding may have weak evidence, and an E3 finding may have low exploitability or business impact.

# 4. Non-Functional Requirements

## 4.1 Security

- NFR-SEC-001: Production traffic must use HTTPS. CORS must allow only explicitly configured origins.
- NFR-SEC-002: Passwords and password reset secrets must use suitable one-way hashing.
- NFR-SEC-003: Every protected operation must resolve authentication, active workspace membership, role, and resource ownership server-side.
- NFR-SEC-004: Direct cross-workspace object access must return `404` or a non-disclosing equivalent.
- NFR-SEC-005: Uploaded APKs must remain untrusted until server-side validation succeeds.
- NFR-SEC-006: Scanner execution must use isolated containers or an equivalent sandbox.
- NFR-SEC-007: Scanner workers must enforce CPU, memory, process, disk, network, and execution-time limits.
- NFR-SEC-008: Secrets must not appear in source control, logs, report content, API errors, or worker output.
- NFR-SEC-009: APKs, raw engine output, and report files must require authorization and private signed access.
- NFR-SEC-010: Security-relevant and administrative actions must create append-only audit records.
- NFR-SEC-011: Data retention, deletion, backup, and restore behavior must be documented and tested.
- NFR-SEC-012: User-controlled strings, scanner output, archive paths, headers, and HTML must be validated and safely serialized.

## 4.2 Performance

Performance release gates must use a documented workload and a dedicated test environment:

| Operation | Target | Scope |
|---|---|---|
| Normal dashboard read | p95 <= 500 ms | Pilot workload, 20 concurrent users |
| Standard API read | p95 <= 500 ms | Excludes report generation and file transfer |
| Scan acknowledgement | <= 1 second p95 | Before analysis completion |
| Job progress polling | Stable, bounded, and workspace-scoped | No fabricated progress |
| Collection response | Maximum 100 items per page | Stable ordering |

APK duration must not be represented as a fixed completion SLA before benchmarking representative APK sizes and engine profiles. A scan timeout must be visible and retained in the scan lifecycle.

## 4.3 Reliability

- The database must be the source of truth for scan and finding state.
- Redis or BullMQ state must not be treated as source of truth.
- Recoverable infrastructure failures may be retried; invalid APKs and permanent validation failures must not.
- At-least-once job delivery must not duplicate findings or terminal scan state.
- Partial engine results must be preserved before terminal failure.
- Terminal states must not transition to active states without an explicit new scan or audited administrative retry.
- Report generation and file completion must be idempotent.
- Critical operations must use transactions or optimistic concurrency where concurrent mutation is possible.

## 4.4 Scalability and Maintainability

- API and scanner workers must be deployable independently.
- Scan workers must support horizontal scaling and concurrency limits.
- Database queries must use tenant, status, application, finding, scan, and creation-time indexes.
- Shared workspace isolation, authorization, validation, audit, and pagination behavior must be implemented once and reused.
- Domain, database, transport, and scanner output schemas must remain distinct.
- Scanner engines must communicate only through versioned internal contracts.

# 5. Analysis Pipeline

Every successful and failed scan must record a durable state history and enough provenance to explain partial or incomplete coverage.

## 5.1 Intake

Before a scan may enter `RUNNING`, the system must:

1. Confirm that the upload is `AVAILABLE` and belongs to the authorized version.
2. Verify archive structure and Android metadata.
3. Recalculate or verify SHA-256 against the stored artifact.
4. Quarantine and reject invalid, oversized, expired, or partially uploaded artifacts.
5. Extract package name, version name, version code, and only required metadata.
6. Store the private artifact reference.
7. Create a durable queue job and immutable configuration snapshot.
8. Create all applicable `ScanEngineRun` records.

The worker must not trust client-reported package metadata or hashes.

## 5.2 Worker Execution

The worker must:

- Use one immutable scan configuration snapshot.
- Emit heartbeats or equivalent observable progress.
- Prevent the public API from executing scanner binaries.
- Use default-deny network policy.
- Store temporary files only in a cleanup-managed directory.
- Preserve partial engine results before failure.
- Validate the shape and size of engine output before parsing.
- Reject malformed output without exposing scanner stack traces.
- Retry only recoverable infrastructure or temporary engine failures.
- Record warnings, limitations, test conditions, engine version, and exit status.
- Refrain from persisting secrets or unrelated file content.

## 5.3 Scanner State Machine

The implemented scan transition matrix must be:

```text
QUEUED -> UPLOAD_VALIDATING -> EXTRACTING_METADATA -> RUNNING -> COMPLETED
QUEUED/UPLOAD_VALIDATING/EXTRACTING_METADATA/RUNNING -> FAILED
QUEUED/UPLOAD_VALIDATING/EXTRACTING_METADATA/RUNNING -> CANCELLED
UPLOAD_VALIDATING/EXTRACTING_METADATA/RUNNING -> TIMED_OUT
```

Completed, failed, cancelled, and timed-out scans are terminal. A terminal state must not be mutated back into an active state. A retry or rescan creates a new scan.

## 5.4 Normalization Contract

Scanner output must pass through a versioned normalizer before domain persistence. The normalized shape must include:

```ts
interface NormalizedFinding {
  engineName: string;
  engineRuleId: string;
  title: string;
  description: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "INFO";
  exploitability: "CONFIRMED" | "CONDITIONAL" | "UNKNOWN";
  validationStatus:
    | "UNREVIEWED"
    | "POTENTIAL"
    | "OBSERVED"
    | "CONFIRMED"
    | "INCONCLUSIVE";
  component?: string;
  location?: string;
  evidenceGrade: "E0" | "E1" | "E2" | "E3";
  evidenceSummary: string;
  extractedValue?: string;
  confidence?: number;
  limitations?: string;
}
```

The normalized shape is transport-neutral. It must not replace persistent provenance fields or expose raw scanner output.

## 5.5 Taxonomy Classification

- Classification must use a deterministic, versioned rule set.
- Mapping may assign primary and secondary taxonomy codes.
- Unknown classification must be explicit; no UI placeholder code may be presented as a real classification.
- Each assignment must preserve code, taxonomy version, source (`ENGINE`, `RULE`, or `MANUAL`), assigner/system identity, timestamp, and confidence or uncertainty.
- Manual review must create auditable history.
- A later rule version must not silently rewrite historical scan occurrences.

## 5.6 Evidence Assessment

Evidence grades must be defined and applied consistently:

| Grade | Meaning |
|---|---|
| E0 | Assertion or warning without adequate supporting detail |
| E1 | Static indicator or source-derived evidence |
| E2 | Behavior observed under controlled or documented conditions |
| E3 | Demonstrated violation or reproducible exploit condition |

Every evidence record must include source engine or collector, source rule or indicator, associated scan occurrence, grade, polarity, summary, private artifact reference or extracted value, timestamp, limitations, and whether it supports or contradicts the finding.

Evidence must be redacted before persistence or response serialization. Credentials, private keys, cookies, tokens, personal data, and unrelated file content must not be stored or returned.

## 5.7 Finding Identity and Matching

A persistent `Finding` must remain separate from a `ScanFinding` occurrence.

Fingerprint version `v1` must use this documented input set:

```text
fingerprint-v1
package identity
engine name
engine rule
affected component
normalized location
```

Matching must use application/package identity and the versioned fingerprint. The implementation must document fallback behavior for missing component or location data.

For each scan:

- A matched finding updates `lastDetectedAt` and creates a new immutable occurrence.
- A new fingerprint creates a persistent finding.
- A fixed or archived finding may be reopened only by a reassessment event and must retain prior history.
- A finding absent from a later scan must not change the finding status to fixed.
- A later scan result must not overwrite immutable scan occurrence evidence.

## 5.8 Persistent Remediation and Verification

Remediation records must:

- Belong to the workspace and finding.
- Use the documented remediation state machine.
- Prevent unsafe or unreviewed status transitions.
- Preserve comments and historical audit events.
- Use optimistic concurrency for status updates.

Verification creation must:

- Require a target app version and completed scan.
- Verify that the finding and target scan belong to the same workspace and application.
- Record target conditions, comparison methodology, reviewer, limitations, and supporting evidence.
- Never infer fixed status from finding disappearance alone.
- Require comparable evidence and a reviewer record before an outcome of `FIXED`.
- Require an explicit new scan before regression or remains verification.

# 6. Scanner Provenance

Every `ScanEngineRun` must preserve:

- Engine name and version.
- Configuration/profile snapshot.
- Start and completion timestamps.
- Exit status.
- APK identity and SHA-256.
- Test conditions.
- Warnings and limitations.
- Raw output reference or explicit absence.

Raw outputs must be access-controlled and must not appear in normal finding list responses.

# 7. Testing Strategy

## 7.1 Unit Tests

Required coverage:

- Classification rules.
- Normalization and field validation.
- Fingerprint generation and fallback behavior.
- Evidence-grade validation.
- Severity/evidence independence.
- Finding and occurrence reassessment.
- Verification matching.
- Request DTO validation.
- Authorization policies.
- All lifecycle transition guards.
- Pagination and filter validation.

## 7.2 Integration Tests

Required coverage:

- API to database transactions.
- Direct and pre-signed upload flows.
- Object storage lifecycle and private downloads.
- Redis/BullMQ job processing.
- Duplicate job delivery and at-least-once processing.
- Worker stage and result contracts.
- MobSF integration.
- Report generation and completion.
- Audit persistence.
- Optimistic concurrency and idempotency races.

## 7.3 End-to-End Tests

The core workflow must be validated:

1. Registration and authentication.
2. Workspace creation.
3. Application and version registration.
4. APK upload, validation, and rejection.
5. Scan initiation and polling.
6. Scan completion or controlled failure.
7. Finding review and classification.
8. Remediation assignment and comments.
9. Updated APK upload.
10. Retest and verification.
11. Report creation and authorized download.

## 7.4 Security Tests

Required test cases:

- Cross-workspace object access.
- Unauthorized applications, findings, uploads, reports, and worker operations.
- File size and format abuse.
- Path traversal and malicious archive handling.
- SQL/NoSQL injection.
- Authentication, session rotation, and reset-token misuse.
- Secret exposure in logs or responses.
- Worker isolation and network restrictions.
- Idempotency and race conditions.
- Rate-limit behavior.
- Scanner output injection and output-size abuse.

## 7.5 Reference Test Applications

Reference apps must be licensed or authorized, non-production fixtures. Recommended sources include OWASP MASTG resources and purpose-built test APKs. The repository must record provenance and license constraints.

## 7.6 Analysis Quality Metrics

The implementation must calculate metrics from recorded test results and not from scanner output alone:

- Detection precision.
- Detection recall where a reliable ground truth exists.
- False-positive rate.
- Classification accuracy.
- Evidence-grade agreement.
- Scan completion rate.
- Partial completion rate.
- Retest consistency.
- Verification regression rate.

A scan must never display a claim that the application is completely secure.

# 8. Product Analytics

## 8.1 North Star Metric

**Verified Remediation Rate**

The rate is calculated only from eligible findings that:

1. Have an assigned remediation or documented risk review.
2. Have a completed retest scan.
3. Received a verification outcome under recorded comparable conditions.

The implementation must document denominator rules, exclusions, fixed-status precedence, and reintroduced findings.

## 8.2 Release Targets

The following values are proposed release targets, not existing performance claims:

| Metric | Target |
|---|---|
| Scan completion rate | >= 95% for benchmarked supported APK profiles |
| Findings with source provenance | 100% |
| Findings with taxonomy or explicit unknown status | 100% |
| Critical/high findings with documented review | 100% |
| Cross-tenant access test failures | 0 |
| Retests with recorded conditions | 100% |
| Verified remediation rate | Reported, with denominator and exclusions |

# 9. Monetization Boundaries

Pricing must not charge solely for findings. Finding counts can discourage repeat scanning or security improvements.

Potential metering dimensions may include:

- Workspace count or team membership.
- Application count.
- Monthly scan allowance.
- Retention period.
- Report formats and advanced exports.
- Integrations and enterprise controls.

Free and paid plans must be defined only after pilot capacity, infrastructure cost, retention, and user activation are measured.

# 10. Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| False positives | Developers lose trust | Evidence grading, validation, limitations, and manual review |
| False negatives | Undetected weaknesses | Explicit coverage limitations and future multi-engine analysis |
| Scanner instability | Failed or partial scans | Isolation, monitoring, bounded retries, and immutable engine versions |
| Excessive infrastructure cost | Poor unit economics | Queue limits, quotas, size limits, retention, and resource benchmarking |
| Sensitive APK exposure | Security/legal risk | Private storage, short-lived access, isolation, encryption, and deletion |
| Weak remediation adoption | Low product value | Clear ownership, workflow transitions, and verification |
| Incorrect classification | Misleading findings | Versioned taxonomy and manual corrections |
| Inconsistent retesting | Incorrect fixed claims | Comparable conditions and evidence requirements |
| Multi-tenant leakage | Severe security incident | Backend authorization and automated isolation tests |
| Report drift | Reported data differs from source | Snapshot version and immutable source IDs |

# 11. Implementation Sequence

1. **Foundation gate:** Database migrations, auth, workspace authorization, and audit behavior.
2. **Artifact gate:** Private upload, validation, hashing, rejection, expiration, and cleanup.
3. **Orchestration gate:** Durable scans, state transitions, cancellation, retries, and at-least-once delivery.
4. **Analysis gate:** Isolated worker, MobSF integration, raw output preservation, and bounded parsing.
5. **Normalization gate:** Stable fingerprints, taxonomy, evidence, and persistent occurrence identity.
6. **Workflow gate:** Finding review, remediation, comments, verification, and history.
7. **Reporting gate:** Asynchronous snapshot generation, private downloads, and audit events.
8. **Release gate:** Security, isolation, performance, backups, data-retention exercise, and end-to-end testing.

Do not begin report or UI work until durable scan and finding persistence is stable.

# 12. Documentation and Operational Requirements

The implementation must maintain:

| Document | Purpose |
|---|---|
| `PRD.md` | Product scope |
| `ARCHITECTURE.md` | System boundaries and design decisions |
| `DATABASE.md` | Persistence and lifecycle invariants |
| `API.md` | Public/internal contracts |
| `SECURITY.md` | Threat model and isolation requirements |
| `TAXONOMY.md` | Versioned classification definitions |
| `ANALYSIS_PIPELINE.md` | Scanner integration and processing |
| `VERIFICATION.md` | Finding matching and retest methodology |
| `TESTING.md` | Test strategy and test fixtures |
| `DEPLOYMENT.md` | Infrastructure, backup, restore, and release |
| `ROADMAP.md` | Sequenced future capabilities |

Backup, restore, and data retention procedures must be tested before commercial launch.

# 13. Release Acceptance Criteria

The Android MVP is not complete until every applicable criterion is verified:

## Core Workflow

- [ ] AG-001: Registration, login, logout, password reset, and session rotation work.
- [ ] AG-002: Workspace roles and membership operations are enforced.
- [ ] AG-003: Cross-workspace resource access is blocked.
- [ ] AG-004: Applications, versions, and private APKs persist correctly.
- [ ] AG-005: Invalid, oversized, duplicate, expired, or partial uploads are rejected safely.
- [ ] AG-006: Scan requests return `202` and create durable queued jobs.
- [ ] AG-007: Scans transition through the enforced state machine.
- [ ] AG-008: Cancellation, retry, timeout, and terminal state behavior is tested.
- [ ] AG-009: MobSF and built-in engine provenance is preserved.
- [ ] AG-010: Normalized findings retain source, fingerprint, evidence, and taxonomy data.
- [ ] AG-011: Duplicate worker delivery does not duplicate findings or occurrences.
- [ ] AG-012: Fixed, archived, and false-positive findings can be reassessed without losing history.
- [ ] AG-013: Finding comments, remediation, and verification records are auditable.
- [ ] AG-014: Remediation completion does not automatically imply verification.
- [ ] AG-015: Fixed verification requires comparable evidence and a completed target scan.
- [ ] AG-016: Reports are generated asynchronously and downloaded only by authorized members.
- [ ] AG-017: API validation, pagination, errors, concurrency, and idempotency match `API.md`.
- [ ] AG-018: Automated tenant-isolation and security tests pass.
- [ ] AG-019: The core workflow passes end-to-end testing.
- [ ] AG-020: Backup, restore, retention, and deletion procedures are documented and exercised.

## Security and Isolation

- [ ] AG-021: Workers cannot access production credentials or the database.
- [ ] AG-022: Workers have CPU, memory, process, disk, network, and time limits.
- [ ] AG-023: Raw engine output and private APK/report storage are access-controlled.
- [ ] AG-024: Secrets are absent from source control, logs, reports, and API errors.
- [ ] AG-025: Malicious archive and scanner-output cases are covered.

# 14. Definition of Done

A feature is complete only when:

1. Its requirements are implemented and documented.
2. Input validation is implemented at the API and domain boundaries.
3. Authorization is enforced server-side.
4. Unit and integration tests cover important behavior.
5. End-to-end behavior is tested where applicable.
6. Loading, partial, failed, empty, and retry states are implemented.
7. API contracts and migrations are complete.
8. Audit and retention requirements are satisfied.
9. Security implications are reviewed.
10. The release gate criteria are verified.

A visually complete interface is not sufficient if persistence, validation, authorization, or lifecycle behavior is incomplete.
