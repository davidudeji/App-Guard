# 15. Non-Functional Requirements

## 15.1 Security

**NFR-SEC-001:** All application traffic must use HTTPS in production.

**NFR-SEC-002:** Passwords must be securely hashed using a suitable password-hashing algorithm.

**NFR-SEC-003:** Workspace access must be checked on every protected resource operation.

**NFR-SEC-004:** Uploaded APKs must be treated as untrusted artifacts.

**NFR-SEC-005:** APK analysis must run in isolated worker environments.

**NFR-SEC-006:** Scanner workers must have resource limits and execution timeouts.

**NFR-SEC-007:** Scanner workers must have restricted network access.

**NFR-SEC-008:** Secrets must not be committed to source control or exposed in logs.

**NFR-SEC-009:** Private files must only be accessed through authorized mechanisms.

**NFR-SEC-010:** Important security and administrative actions must be auditable.

**NFR-SEC-011:** The platform must support data retention and deletion policies.

**NFR-SEC-012:** API endpoints must validate and sanitize user-controlled inputs.

## 15.2 Performance

Initial performance targets:

- Normal dashboard requests: p95 under 500 ms under the defined pilot workload.
- Standard API read operations: p95 under 500 ms, excluding large report generation and file transfer.
- Scan requests should be acknowledged without waiting for analysis completion.
- Background jobs must support retries for recoverable failures.
- Long-running scans must not block normal API requests.
- Lists must use pagination.

APK analysis duration depends on file size, engine workload and available infrastructure. Do not promise a universal scan-completion time before benchmarking.

## 15.3 Reliability

- Failed jobs must have clear states.
- Recoverable jobs must support controlled retries.
- Duplicate scan requests must not create uncontrolled duplicate work.
- The system must preserve scan results after successful processing.
- Critical workflow operations must be logged.
- Database backups and recovery procedures must be established before commercial launch.

## 15.4 Scalability

- API and scanner workers must be deployable independently.
- Scan workers must support horizontal scaling.
- Background jobs must support concurrency limits.
- Database queries must be indexed appropriately.
- Storage must support growth in APKs and evidence artifacts.

## 15.5 Maintainability

- Use modular domain boundaries.
- Maintain shared API contracts.
- Validate incoming data.
- Use automated tests.
- Document architecture decisions.
- Version scanner integrations and taxonomy rules.
- Avoid tightly coupling the UI to scanner-specific output formats.

---

# 16. Security Analysis Pipeline

The analysis pipeline must be implemented as a controlled sequence.

## Stage 1: APK Intake

- Validate upload.
- Verify archive structure.
- Calculate SHA-256 hash.
- Extract application metadata.
- Store the APK securely.
- Create an analysis job.

## Stage 2: Static Analysis

- Run MobSF.
- Collect manifest information.
- Inspect permissions.
- Inspect network configuration.
- Collect supported cryptographic indicators.
- Collect dependency information where available.

## Stage 3: Finding Normalization

Convert different engine outputs into a shared finding structure.

Example domain contract:

```ts
interface NormalizedFinding {
  title: string;
  description: string;

  sourceEngine: string;
  sourceRuleId?: string;

  primaryCode?: string;
  secondaryCodes?: string[];

  severity:
    | "critical"
    | "high"
    | "medium"
    | "low"
    | "info";

  evidenceGrade:
    | "E0"
    | "E1"
    | "E2"
    | "E3";

  affectedAsset?: string;
  filePath?: string;
  lineNumber?: number;

  exploitability:
    | "confirmed"
    | "conditional"
    | "unknown";

  validationStatus:
    | "unreviewed"
    | "potential"
    | "observed"
    | "confirmed"
    | "inconclusive";
}
```

This is an illustrative contract. The implementation must include persistent identifiers, provenance, timestamps, testing conditions and versioning.

## Stage 4: Classification

- Apply deterministic mapping rules.
- Evaluate classification criteria.
- Preserve uncertainty.
- Support manual review.
- Store taxonomy version.

## Stage 5: Evidence Assessment

- Identify available supporting evidence.
- Assign an appropriate evidence grade.
- Record limitations.
- Preserve raw source output.

## Stage 6: Risk Assessment

Evaluate severity, exploitability, exposure and business impact independently.

## Stage 7: Review

Allow authorized users to review, validate, reject or update finding classifications.

## Stage 8: Remediation

Create and track remediation work.

## Stage 9: Verification

Compare updated application scans and record verification outcomes.

---

# 17. System Safety and Uploaded APK Isolation

Uploaded APK files must be considered untrusted.

The scanner worker must not share the same execution environment as the public API.

Minimum controls:

1. Run analysis in isolated containers or equivalent sandboxed environments.
2. Apply CPU, memory and execution-time limits.
3. Restrict worker network access.
4. Prevent uploaded applications from accessing production credentials.
5. Avoid mounting sensitive host directories.
6. Use temporary working directories.
7. Remove temporary artifacts after analysis according to retention policy.
8. Validate scanner outputs before processing them.
9. Restrict access to raw scanner results.
10. Monitor worker failures and abnormal resource consumption.

Future dynamic analysis must use dedicated instrumented Android environments with appropriate network isolation.

---

# 18. Testing Strategy

## 18.1 Unit Testing

Test:

- Classification rules.
- Finding normalization.
- Evidence assessment.
- Finding fingerprinting.
- Risk calculations.
- Verification matching.
- API validation.
- Authorization policies.

## 18.2 Integration Testing

Test:

- API and database interactions.
- APK upload.
- Object storage.
- Redis job processing.
- Scanner integration.
- Finding persistence.
- Report generation.

## 18.3 End-to-End Testing

Validate:

1. User registration.
2. Workspace creation.
3. Application registration.
4. APK upload.
5. Scan initiation.
6. Scan completion.
7. Finding review.
8. Remediation assignment.
9. Updated APK upload.
10. Retesting.
11. Report generation.

## 18.4 Security Testing

Test:

- Cross-tenant access.
- Unauthorized API operations.
- File upload validation.
- Authentication weaknesses.
- Access control.
- Sensitive information exposure.
- Worker isolation.
- Rate limiting.
- Injection vulnerabilities.

## 18.5 Reference Test Applications

Use authorized intentionally vulnerable Android applications and security testing resources, including:

- InsecureBankv2.
- DIVA Android.
- OWASP Mobile Application Security Testing Guide (MASTG).

All testing must respect the licences and usage conditions of the relevant projects.

## 18.6 Analysis Quality Metrics

Measure:

- Detection precision.
- Detection recall where a reliable test ground truth exists.
- False-positive rate.
- Classification accuracy.
- Evidence-grade agreement.
- Scan completion rate.
- Retest consistency.
- Regression detection rate.

A scanner's output must not be presented as proof that an application is secure.

---

# 19. Product Analytics and Success Metrics

## 19.1 North Star Metric

**Verified Remediation Rate**

The percentage of eligible findings that have been remediated and subsequently verified under sufficiently comparable testing conditions.

The calculation must document how eligible findings, verification attempts and exclusions are defined.

## 19.2 Product Metrics

Initial proposed targets:

| Metric | Target |
|---|---|
| Scan completion rate | At least 95% |
| Findings with source provenance | 100% |
| Findings with classification or explicit unknown status | 100% |
| Critical/high confirmed findings manually reviewed | 100% |
| Cross-tenant access test failures | 0 |
| Retest results with recorded conditions | 100% |
| Pilot teams completing remediation workflow | At least 5 |

These are proposed release targets, not existing performance claims.

## 19.3 Business Metrics

Track:

- New registered developers.
- Activated workspaces.
- Applications added.
- First scan completion.
- Repeat scan rate.
- Remediation workflow adoption.
- Verified remediation rate.
- Free-to-paid conversion.
- Monthly recurring revenue.
- Customer retention.
- Cost per completed scan.

## 19.4 Activation Definition

A workspace is activated when it:

1. Registers an application.
2. Uploads a valid APK.
3. Completes its first scan.
4. Reviews at least one finding.
5. Initiates a remediation or verification action.

---

# 20. Monetization Strategy

The pricing model must be validated through developer interviews and pilot customers.

Proposed initial tiers:

| Plan | Indicative Monthly Price | Proposed Features |
|---|---:|---|
| Free | ₦0 | One application, limited scans, basic findings |
| Developer | ₦15,000–₦30,000 | More scans, history, detailed findings and reports |
| Team | ₦60,000–₦150,000 | Shared workspace, collaboration and remediation tracking |
| Enterprise | Custom | Advanced access controls, integrations and enterprise support |

Prices are hypotheses, not validated market prices.

Potential pricing dimensions:

- Number of applications.
- Monthly scan allowance.
- Team member count.
- Retention period.
- Report capabilities.
- Advanced integrations.

Avoid charging exclusively by the number of findings because this could discourage users from scanning frequently or addressing newly discovered issues.

---

# 21. Product Risks and Mitigation

| Risk | Impact | Mitigation |
|---|---|---|
| False positives | Developers lose trust | Evidence grading, validation and transparent limitations |
| False negatives | Undetected weaknesses | Multiple analysis sources and clear coverage limitations |
| Scanner instability | Failed scans | Worker isolation, monitoring, retries and version control |
| High infrastructure costs | Poor unit economics | Queue management, scan quotas and resource limits |
| Sensitive APK exposure | Security and legal risk | Private storage, isolation, encryption and access control |
| Weak remediation adoption | Low customer value | Actionable guidance and simple assignment workflows |
| Inaccurate classification | Misleading reports | Versioned taxonomy and manual review |
| Inconsistent retesting | Incorrect fix claims | Record and compare testing conditions |
| Multi-tenant leakage | Severe security incident | Backend authorization and automated isolation testing |

---

# 22. Development Roadmap

## Phase 1 — Product Foundation (Weeks 1–2)

Deliverables:

- Project setup.
- Monorepo configuration.
- Database foundation.
- Authentication.
- Workspace management.
- Role-based access control.
- Initial API contracts.
- Application registration.

Exit criteria:

- Users can register and create workspaces.
- Workspace permissions are enforced.
- Applications can be registered.

## Phase 2 — Upload and Scan Infrastructure (Weeks 3–4)

Deliverables:

- APK upload.
- Metadata extraction.
- SHA-256 hashing.
- Private storage.
- Redis and BullMQ.
- Scanner worker foundation.
- Scan lifecycle management.

Exit criteria:

- Valid APKs can be securely uploaded.
- Scan jobs can be queued and processed.
- Upload and scan failures are handled.

## Phase 3 — Analysis and Classification (Weeks 5–6)

Deliverables:

- MobSF integration.
- Scanner output preservation.
- Finding normalizer.
- Initial taxonomy mapping.
- Evidence assessment.
- Finding deduplication.

Exit criteria:

- Supported scanner results are normalized.
- Findings have source provenance.
- Classification and evidence states are recorded.

## Phase 4 — Findings and Review (Weeks 7–8)

Deliverables:

- Dashboard.
- Findings list.
- Finding details.
- Search and filters.
- Manual classification review.
- Finding activity history.

Exit criteria:

- Developers can understand and review findings.
- Evidence and classification are visible.
- Finding changes are auditable.

## Phase 5 — Remediation and Verification (Weeks 9–10)

Deliverables:

- Remediation assignment.
- Remediation lifecycle.
- Version comparison.
- Retesting.
- Verification history.
- PDF, CSV and XLSX reporting.

Exit criteria:

- Developers can track remediation.
- New scans can be compared with historical findings.
- Verification results are stored correctly.

## Phase 6 — Stabilization and Pilot (Weeks 11–12)

Deliverables:

- Security testing.
- Tenant-isolation testing.
- Performance testing.
- Scanner accuracy evaluation.
- UX improvements.
- Deployment.
- Documentation.
- Pilot onboarding.

Exit criteria:

- Critical security tests pass.
- The core workflow works end to end.
- At least five pilot teams are targeted for full workflow evaluation.
- Product and infrastructure limitations are documented.

---

# 23. MVP Acceptance Criteria

The MVP is not ready for release until the following requirements are satisfied.

## Core Workflow

- [ ] Users can register and authenticate.
- [ ] Users can create and manage workspaces.
- [ ] Workspace roles are enforced.
- [ ] Users can register Android applications.
- [ ] Users can upload valid APK files.
- [ ] Invalid APK files are rejected.
- [ ] APK metadata and SHA-256 hashes are recorded.
- [ ] APK files are stored privately.
- [ ] Users can initiate security scans.
- [ ] Scans execute in isolated workers.
- [ ] Scan states are visible.
- [ ] Scanner output is preserved.
- [ ] Findings are normalized.
- [ ] Findings are classified or marked unknown.
- [ ] Evidence grades are recorded.
- [ ] Severity is separate from evidence grade.
- [ ] Developers can review findings.
- [ ] Findings can be assigned.
- [ ] Remediation can be tracked.
- [ ] Updated application versions can be scanned.
- [ ] Historical findings can be compared.
- [ ] Verification outcomes are recorded.
- [ ] Reports can be exported.
- [ ] Audit history is available.

## Security and Reliability

- [ ] Cross-workspace access is blocked.
- [ ] Uploaded APKs cannot execute in the API environment.
- [ ] Scanner workers have resource and execution limits.
- [ ] Secrets are not exposed in logs.
- [ ] Sensitive resources are protected.
- [ ] Failed scans have controlled failure states.
- [ ] Background jobs support appropriate retry behaviour.
- [ ] Critical workflow operations are auditable.

---

# 24. Documentation Requirements

The engineering team must maintain the following documentation:

| Document | Purpose |
|---|---|
| PRD.md | Product requirements and scope |
| ARCHITECTURE.md | System architecture and design decisions |
| DATABASE.md | Database schema and relationships |
| API.md | API contracts and endpoint documentation |
| SECURITY.md | Security requirements and threat model |
| TAXONOMY.md | Classification definitions and rules |
| ANALYSIS_PIPELINE.md | Scanner integration and processing workflow |
| VERIFICATION.md | Finding matching and retesting logic |
| TESTING.md | Unit, integration, E2E and security testing |
| DEPLOYMENT.md | Infrastructure and deployment instructions |
| ROADMAP.md | Development phases and future capabilities |

All important technical decisions should be documented with their rationale and trade-offs.

---

# 25. Definition of Done

A feature is considered complete only when:

1. Its requirements are implemented.
2. Input validation is implemented.
3. Backend authorization is enforced.
4. Appropriate unit tests exist.
5. Integration tests cover important interactions.
6. Error and loading states are implemented.
7. API contracts are documented.
8. Audit requirements are satisfied where applicable.
9. Security implications have been reviewed.
10. The feature has been tested in the integrated application.

A visually complete interface is not sufficient if the underlying workflow, persistence, validation or authorization is incomplete.

---

# 26. Important Product Decisions and Constraints

The following decisions must guide implementation.

1. AppGuard is a security assurance and remediation platform, not merely a scanner dashboard.
2. Android APK analysis is the first supported platform.
3. MobSF is the initial static analysis integration, not the sole source of security truth.
4. Scanner outputs must be preserved before normalization.
5. Every finding must retain source provenance.
6. Taxonomy classification must support uncertainty.
7. Evidence grade must remain separate from severity.
8. A persistent finding must be distinct from its scan occurrences.
9. Remediation completion must not imply successful verification.
10. A missing finding in a later scan must not automatically mean the vulnerability is fixed.
11. Uploaded APKs must be analysed in isolated workers.
12. Workspace authorization must be enforced by the backend.
13. The application must not claim that a scan proves an application is completely secure.
14. AI-generated explanations or remediation suggestions, if introduced later, must not override the underlying evidence or silently change validated findings.

---
