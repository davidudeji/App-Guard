# AppGuard — Product Requirements Document (PRD)

**Product:** AppGuard  
**Document:** Product Requirements Document  
**Version:** 1.0  
**Status:** Proposed — Ready for technical planning  
**Product Type:** Developer-first B2B SaaS  
**Initial Platform:** Web application  
**Initial Analysis Target:** Android APK  
**Primary Audience:** Android developers and software development teams  
**Working Product Name:** AppGuard (subject to trademark and domain verification)

---

# 1. Product Overview

## 1.1 Executive Summary

AppGuard is a developer-first mobile application security assurance platform that helps development teams identify, understand, prioritize, remediate, and verify security vulnerabilities in Android applications.

The platform integrates automated static security analysis with structured vulnerability classification, evidence assessment, remediation workflows, and repeatable verification.

Rather than functioning as another standalone vulnerability scanner, AppGuard provides a complete workflow for converting security warnings into actionable and verifiable security improvements.

The platform follows this lifecycle:

**Upload → Analyse → Classify → Review → Remediate → Verify → Report**

AppGuard will initially focus on Android application security, with an architecture that can support additional platforms and analysis capabilities in future releases.

## 1.2 Problem Statement

Mobile application developers frequently rely on automated security scanners to identify potential vulnerabilities. However, scanner output does not always translate into meaningful security improvements.

Common problems include:

- Security reports contain technical findings that developers struggle to interpret.
- Automated scanners generate false positives and findings without sufficient contextual evidence.
- Similar vulnerabilities appear across multiple reports without proper deduplication.
- Developers lack clear remediation guidance.
- Teams struggle to track vulnerabilities across application versions.
- There is often no structured process for confirming whether a reported vulnerability has actually been fixed.
- Security reports are disconnected from normal development workflows.
- Development teams may not have dedicated mobile application security specialists.

These problems create a gap between vulnerability detection and actual risk reduction.

## 1.3 Product Vision

Make mobile application security understandable, actionable, measurable, and verifiable for development teams.

## 1.4 Product Mission

Provide development teams with a reliable platform for identifying mobile application security weaknesses, understanding the supporting evidence, managing remediation, and validating security improvements.

## 1.5 Product Positioning

AppGuard is a developer-first mobile security platform that transforms automated scan results into evidence-backed vulnerabilities, actionable remediation tasks, and verified security improvements.

## 1.6 Core Value Proposition

AppGuard helps developers answer five important questions:

1. What security weaknesses exist in my application?
2. How reliable is the evidence supporting each finding?
3. What is the potential security impact?
4. What should I do to fix the problem?
5. How can I confirm that the fix actually worked?

The product must prioritize actionable findings over the volume of scanner warnings.

---

# 2. Product Objectives

## 2.1 Primary Objectives

1. Provide a secure process for uploading and analysing Android application packages.
2. Integrate established mobile application security analysis engines.
3. Normalize different scanner outputs into a consistent finding structure.
4. Classify findings using a structured security taxonomy.
5. Distinguish observed evidence from assumptions and potential weaknesses.
6. Help developers understand and prioritize vulnerabilities.
7. Provide remediation tracking and ownership.
8. Support repeatable security verification across application versions.
9. Generate understandable technical and management reports.
10. Establish a foundation for a scalable commercial SaaS product.

## 2.2 Business Objectives

- Validate demand among Android developers and software agencies.
- Convert free assessments into recurring subscriptions.
- Establish AppGuard as a trusted security workflow platform.
- Build recurring revenue through individual developer and team subscriptions.
- Develop a foundation for enterprise security assurance capabilities.

## 2.3 Product Principles

All product decisions should follow these principles:

**Evidence before certainty:** Findings must communicate what was actually observed and what remains unverified.

**Action over noise:** The platform should help developers decide what to fix rather than overwhelm them with alerts.

**Verification over assumptions:** A finding disappearing from a scan must not automatically be considered fixed.

**Security by design:** Uploaded applications, user data, and workspace resources must be protected.

**Developer-first experience:** Security information should be understandable and useful without requiring every user to be a security specialist.

**Transparent risk assessment:** Severity, exploitability, evidence confidence, and business impact must remain distinguishable.

---

# 3. Target Users and Personas

## 3.1 Primary Users

### Persona A: Independent Android Developer

**Profile:** An individual developer building and maintaining Android applications.

**Goals:**
- Understand whether an application has security weaknesses.
- Receive practical remediation instructions.
- Avoid expensive enterprise security tools.
- Validate security improvements before release.

**Pain points:**
- Limited security expertise.
- Difficulty interpreting scanner output.
- Limited time for manual security testing.

**Required capabilities:**
- Application upload.
- Security scanning.
- Finding explanations.
- Remediation guidance.
- Scan history.
- Exportable reports.

### Persona B: Development Team

**Profile:** A small or medium-sized engineering team maintaining one or more mobile applications.

**Goals:**
- Monitor multiple application versions.
- Assign vulnerabilities to developers.
- Track remediation progress.
- Verify security fixes.
- Maintain a shared security history.

**Pain points:**
- Findings are scattered across reports.
- No clear ownership of vulnerabilities.
- Security improvements are difficult to measure.

**Required capabilities:**
- Shared workspace.
- Team collaboration.
- Finding assignment.
- Remediation tracking.
- Verification history.
- Team reporting.

### Persona C: Software Agency

**Profile:** An agency developing and maintaining Android applications for multiple clients.

**Goals:**
- Assess client applications.
- Produce professional security reports.
- Demonstrate security improvements.
- Manage multiple projects independently.

**Required capabilities:**
- Multiple applications.
- Workspace isolation.
- Scan history.
- Professional reports.
- Team access control.

## 3.2 User Roles

| Role | Permissions |
|---|---|
| Workspace Owner | Full workspace control, billing, members, applications and settings |
| Administrator | Manage applications, scans, members and findings |
| Developer | View assigned applications, findings, remediation and verification |
| Viewer | Read-only access to authorized resources |

All permissions must be enforced by the backend. Hiding interface elements is not sufficient authorization.

---

# 4. Product Scope

## 4.1 MVP Scope

The first commercial release must support the complete core workflow:

1. User registration and authentication.
2. Workspace creation and management.
3. Android application registration.
4. Secure APK upload.
5. Static security analysis.
6. Finding normalization.
7. Security taxonomy classification.
8. Evidence assessment.
9. Finding management.
10. Remediation tracking.
11. Verification and retesting.
12. Scan history and version comparison.
13. Security report generation.
14. Workspace-level access control.

## 4.2 Explicitly Excluded from MVP

The following features should not delay the first usable release:

- iOS IPA analysis.
- Full dynamic application security testing.
- Automated device-based penetration testing.
- Continuous GitHub and GitLab scanning.
- Backend API security testing.
- Advanced privacy-flow monitoring.
- AI-generated code modifications.
- Enterprise single sign-on.
- Advanced compliance certification.
- Automated application-store submission checks.

These features may be introduced after the core workflow has been validated.

## 4.3 Product Release Strategy

| Release | Focus |
|---|---|
| MVP | Android static analysis and verified remediation workflow |
| V1.1 | Improved classification, reporting and collaboration |
| V1.2 | GitHub/GitLab integrations and automated scan triggers |
| V2 | Dynamic testing and deeper runtime evidence |
| V3 | Advanced privacy analysis, enterprise controls and additional platforms |

---

# 5. Core Product Modules

## 5.1 Authentication and Workspace Management

### Purpose

Provide secure user authentication and isolated environments for teams.

### Functional Requirements

**AUTH-001:** Users must be able to register using an email address and password.

**AUTH-002:** Users must be able to log in and log out securely.

**AUTH-003:** Users must be able to recover their accounts through a secure password-reset process.

**AUTH-004:** Users must be able to create a workspace.

**AUTH-005:** Users must be able to invite team members by email.

**AUTH-006:** Workspace owners must be able to assign member roles.

**AUTH-007:** Users must only access workspaces where they have valid membership.

**AUTH-008:** Workspace owners must be able to remove members.

**AUTH-009:** The system must maintain an audit history of important workspace actions.

### Acceptance Criteria

- A user can create an account and access an authorized workspace.
- Unauthorized users cannot access another workspace's applications or findings.
- Role changes are enforced by the backend.
- Workspace membership changes are auditable.

---

## 5.2 Application Management

### Purpose

Allow users to register and organize Android applications that require security assessment.

### Functional Requirements

**APP-001:** Users can create an application record.

**APP-002:** Each application must belong to exactly one workspace.

**APP-003:** Application records should contain:

- Application name.
- Package identifier.
- Description.
- Platform.
- Application owner or responsible team.
- Creation date.
- Last scan date.
- Current security status.

**APP-004:** Users can view all applications within their authorized workspace.

**APP-005:** Users can view an application's security history.

**APP-006:** Users can archive applications without immediately deleting their historical records.

**APP-007:** The system must support multiple versions of the same application.

### Acceptance Criteria

- An application can be registered and associated with a workspace.
- Duplicate application versions are handled consistently.
- Application history remains available after archiving.
- Users cannot access applications belonging to another workspace.

---

## 5.3 Secure APK Upload

### Purpose

Allow users to upload Android application packages for security analysis.

### Functional Requirements

**UPLOAD-001:** Users can upload Android APK files.

**UPLOAD-002:** The system must validate the uploaded file before accepting it for analysis.

**UPLOAD-003:** File validation must consider:

- File extension.
- MIME type.
- APK archive structure.
- File size.
- File integrity.
- Package metadata.

**UPLOAD-004:** The system must calculate and store a SHA-256 hash for every uploaded APK.

**UPLOAD-005:** The system must extract available metadata, including:

- Package name.
- Application version.
- Version code.
- Minimum supported Android version.
- Target Android version.
- Signing certificate information, where available.

**UPLOAD-006:** The system must store uploaded APKs in private object storage.

**UPLOAD-007:** The system must associate every uploaded APK with an application version.

**UPLOAD-008:** The upload process must provide clear progress and failure states.

**UPLOAD-009:** Users must not be able to upload arbitrary executable files for execution by the API server.

**UPLOAD-010:** The system must support configurable upload size limits.

### Acceptance Criteria

- Valid APK files can be uploaded and associated with the correct application.
- Invalid or malformed files are rejected.
- APK hashes are stored.
- Uploaded files are inaccessible through public object-storage URLs.
- Failed uploads provide understandable error messages.
- The API does not execute or analyse uploaded APKs directly.

---

## 5.4 Security Analysis Engine

### Purpose

Analyse Android application packages and produce structured security findings.

### Initial Analysis Engine

Use Mobile Security Framework (MobSF) as the initial static analysis engine.

Additional analysis components may include:

- Android manifest analysis.
- Network security configuration inspection.
- Permission analysis.
- Dependency vulnerability analysis.
- Cryptographic configuration inspection.
- Application signing and integrity checks.

Use OSV.dev or another suitable vulnerability intelligence source for dependency-related checks where supported.

### Functional Requirements

**SCAN-001:** Users can initiate a security scan for an uploaded application version.

**SCAN-002:** Every scan must have a unique identifier.

**SCAN-003:** Scans must execute asynchronously through a job queue.

**SCAN-004:** The system must provide scan lifecycle updates.

**SCAN-005:** The system must preserve the source scanner's original output.

**SCAN-006:** The system must record the scanner engine, version, configuration and execution metadata.

**SCAN-007:** The system must normalize findings from supported analysis engines.

**SCAN-008:** The system must detect duplicate findings where reliable matching criteria exist.

**SCAN-009:** The system must preserve incomplete and failed scan states.

**SCAN-010:** Users must be able to view scan history.

### Scan Lifecycle

`QUEUED → VALIDATING → ANALYZING → NORMALIZING → CLASSIFYING → COMPLETED`

Failure states:

- VALIDATION_FAILED
- SCAN_FAILED
- ENGINE_UNAVAILABLE
- TIMEOUT
- CANCELLED

### Acceptance Criteria

- A valid scan request creates a persistent scan record.
- Analysis executes outside the public API process.
- The scan status is updated throughout execution.
- Raw scanner output is retained.
- A completed scan produces normalized findings.
- Failed scans preserve useful diagnostic information without exposing secrets.

---

# 6. Security Finding Classification

## 6.1 Purpose

Provide a consistent classification structure for findings from different security analysis engines.

AppGuard must use a structured taxonomy based on the project's research classification.

## 6.2 Initial Security Taxonomy

### Weakness Categories

| Code | Category | Description |
|---|---|---|
| W01 | Local Storage | Insecure handling or storage of sensitive local information |
| W02 | Network Transport | Weak or insecure communication and transport protection |
| W03 | Cryptography | Weak, incorrect or insecure cryptographic implementation |
| W04 | Authentication | Weaknesses in identity verification and authentication |
| W05 | Authorization | Inadequate access control and permission enforcement |
| W06 | Input Handling | Unsafe input processing and validation |
| W07 | Inter-App Communication | Insecure communication between applications or Android components |
| W08 | WebView | Insecure WebView configuration or usage |
| W09 | Dependencies | Vulnerable or insecure third-party components |
| W10 | App Integrity | Weaknesses in application integrity or build configuration |

### Privacy Categories

| Code | Category | Description |
|---|---|---|
| P01 | Excessive Collection and Permissions | Unnecessary access to sensitive resources or excessive data collection |
| P02 | Tracking, Sharing and Consent | Tracking, disclosure, sharing or consent-related concerns |

### Malicious Functionality

| Code | Category | Description |
|---|---|---|
| M01 | Malicious Functionality | Indicators of potentially malicious application behaviour |

## 6.3 Classification Requirements

**CLASS-001:** Every normalized finding must be evaluated against the security taxonomy.

**CLASS-002:** Findings may have one primary classification and multiple secondary classifications.

**CLASS-003:** The system must support an `unknown` or `not_assessed` classification state.

**CLASS-004:** Classification must preserve the original scanner rule identifier.

**CLASS-005:** Classification decisions must record their source and reasoning.

**CLASS-006:** Classification rules must be versioned.

**CLASS-007:** The system must support manual classification review by authorized users.

**CLASS-008:** The system must not force a finding into a taxonomy category when supporting evidence is insufficient.

**CLASS-009:** A finding's taxonomy classification must remain separate from its severity.

## 6.4 Evidence Grading

Each finding must have an evidence grade.

| Grade | Meaning | Interpretation |
|---|---|---|
| E0 | General Assertion | General claim or warning without specific supporting evidence |
| E1 | Static/Configuration Indicator | A configuration or code indicator suggesting a potential weakness |
| E2 | Observed Behaviour | Behaviour observed through an analysis or testing process |
| E3 | Demonstrated Violation | A security violation demonstrated under recorded testing conditions |

### Evidence Requirements

**EVIDENCE-001:** Every finding must indicate its evidence grade or explicitly state that evidence has not been assessed.

**EVIDENCE-002:** Evidence grades must not be interpreted as severity ratings.

**EVIDENCE-003:** Findings must retain the supporting scanner output or other evidence references.

**EVIDENCE-004:** The system must record testing conditions where relevant.

**EVIDENCE-005:** Evidence records must identify their source.

**EVIDENCE-006:** The platform must allow authorized reviewers to update validation status without deleting the original evidence.

**EVIDENCE-007:** A finding must not be presented as a confirmed exploitable vulnerability solely because a static scanner reported it.

## 6.5 Validation Status

Use the following states:

- Unreviewed
- Potential
- Observed
- Confirmed
- Inconclusive

The validation status describes the state of assessment and must remain distinct from evidence grade.

## 6.6 Severity and Risk

AppGuard must keep the following dimensions separate:

1. Severity.
2. Exploitability.
3. Exposure.
4. Evidence grade.
5. Business impact.
6. Validation status.

Supported severity levels:

- Critical
- High
- Medium
- Low
- Informational

Exploitability states:

- Confirmed
- Conditional
- Unknown

CVSS may be used when appropriate for technical vulnerabilities. It must not be forced onto every privacy or malicious-functionality finding.

### Acceptance Criteria

- Findings can be classified into the supported taxonomy.
- Findings without sufficient evidence can remain unclassified.
- Severity and evidence grade can be independently displayed.
- The original scanner finding can be traced to its normalized representation.
- Classification changes are recorded in the audit history.

---

# 7. Findings Management

## 7.1 Purpose

Provide a central location for reviewing, prioritizing, assigning and managing security findings.

## 7.2 Findings List

The findings page must support:

- Search by title or identifier.
- Filtering by application.
- Filtering by application version.
- Filtering by severity.
- Filtering by taxonomy category.
- Filtering by evidence grade.
- Filtering by validation status.
- Filtering by remediation status.
- Sorting by severity, date and other relevant fields.

Each finding row should display:

- Finding title.
- Application.
- Primary classification.
- Severity.
- Evidence grade.
- Validation status.
- Remediation status.
- Assigned developer.
- Last detected date.

## 7.3 Finding Details

Every finding must have a dedicated detail page.

### Required Sections

**A. Overview**
- Finding title.
- Description.
- Severity.
- Primary taxonomy classification.
- Evidence grade.
- Validation status.
- Exploitability.
- Affected application and version.

**B. Technical Evidence**
- Scanner source.
- Original scanner rule.
- Evidence description.
- Relevant file path or component.
- Line number where available.
- Supporting metadata.
- Testing conditions.

**C. Why It Matters**
- Potential security impact.
- Affected security property.
- Conditions required for exploitation.
- Limitations of the current assessment.

**D. Remediation**
- Recommended fix.
- Implementation considerations.
- Relevant technical references where available.
- Assigned developer.
- Target completion date.

**E. Verification**
- Previous verification attempts.
- Verification outcome.
- Retest date.
- Comparison with the original finding.

**F. Activity History**
- Finding creation.
- Classification updates.
- Status changes.
- Assignments.
- Comments.
- Verification events.

## 7.4 Functional Requirements

**FIND-001:** Users can view findings belonging to authorized applications.

**FIND-002:** Users can search and filter findings.

**FIND-003:** Authorized users can update finding metadata.

**FIND-004:** Findings can be assigned to workspace members.

**FIND-005:** Users can add remediation notes.

**FIND-006:** Users can update remediation status.

**FIND-007:** The system must maintain a finding activity history.

**FIND-008:** The system must distinguish an ongoing finding from its occurrence in an individual scan.

**FIND-009:** Findings that disappear and later reappear must be identifiable.

**FIND-010:** Users must be able to access supporting evidence.

---

# 8. Remediation Management

## 8.1 Purpose

Turn security findings into trackable development tasks.

## 8.2 Remediation Lifecycle

`OPEN → IN_PROGRESS → READY_FOR_VERIFICATION → VERIFIED`

Additional outcomes:

- REJECTED
- DEFERRED
- NOT_APPLICABLE

A finding must not automatically become verified when its remediation status changes.

## 8.3 Functional Requirements

**REMED-001:** Authorized users can create a remediation record for a finding.

**REMED-002:** A remediation record must reference its parent finding.

**REMED-003:** Users can assign remediation work to authorized workspace members.

**REMED-004:** Users can add remediation descriptions.

**REMED-005:** Users can set target completion dates.

**REMED-006:** Users can update remediation status.

**REMED-007:** Users can add comments and implementation notes.

**REMED-008:** Remediation changes must be recorded.

**REMED-009:** Multiple remediation attempts may be associated with the same persistent finding.

**REMED-010:** Remediation completion must not automatically mark the vulnerability as fixed.

## 8.4 Acceptance Criteria

- Findings can be assigned to developers.
- Remediation progress is visible.
- Users can identify overdue remediation tasks.
- All important status changes are recorded.
- A completed remediation can proceed to verification.

---

# 9. Verification and Retesting

## 9.1 Purpose

Determine whether a previously identified security issue has been successfully addressed.

Verification is one of AppGuard's most important differentiators.

## 9.2 Verification Outcomes

| Outcome | Meaning |
|---|---|
| Fixed | Equivalent testing provides sufficient evidence that the issue has been addressed |
| Still Vulnerable | The issue remains detectable or demonstrable |
| Inconclusive | Available evidence cannot establish whether the issue is fixed |
| Not Retested | No verification attempt has been completed |

## 9.3 Functional Requirements

**VERIFY-001:** Users can initiate a new scan of an updated application version.

**VERIFY-002:** The system must compare the new scan against relevant historical findings.

**VERIFY-003:** The system must identify findings that remain unresolved.

**VERIFY-004:** The system must identify findings that have disappeared from the new scan.

**VERIFY-005:** The system must identify newly introduced findings.

**VERIFY-006:** The system must identify findings that reappear after previously being marked fixed.

**VERIFY-007:** Verification must preserve the original finding and all historical occurrences.

**VERIFY-008:** Verification must record the new application version and scan identifier.

**VERIFY-009:** Verification must record testing conditions and limitations.

**VERIFY-010:** The system must not automatically mark an issue as fixed when a scanner no longer reports it.

**VERIFY-011:** Authorized reviewers must be able to confirm, reject or mark verification as inconclusive.

## 9.4 Verification Logic

The platform should compare:

- Application identity.
- Package name.
- Application version.
- APK hash.
- Scanner engine and version.
- Scanner configuration.
- Finding fingerprint.
- Affected component.
- Supporting evidence.
- Relevant testing conditions.

The system should use matching confidence rather than relying exclusively on finding titles.

If equivalent test conditions cannot be established, the platform should clearly communicate that limitation.

## 9.5 Acceptance Criteria

- Users can initiate a retest.
- Historical findings remain accessible.
- Findings can be matched across application versions.
- Newly introduced vulnerabilities are identified.
- Previously resolved findings can be detected if they reappear.
- Verification results are not confused with remediation completion.

---

# 10. Reporting and Export

## 10.1 Purpose

Provide developers and team administrators with understandable security reports.

## 10.2 Supported Formats

- PDF
- CSV
- XLSX

## 10.3 Report Types

### Technical Security Report

Must contain:

- Application information.
- Application version.
- APK hash.
- Scan date.
- Scanner engine information.
- Executive summary.
- Findings by severity.
- Findings by taxonomy.
- Evidence grades.
- Technical descriptions.
- Supporting evidence.
- Remediation recommendations.
- Verification results.
- Assessment limitations.

### Executive Summary Report

Must contain:

- Application overview.
- Total findings.
- Findings by severity.
- Confirmed and potential findings.
- Outstanding remediation.
- Verified fixes.
- Newly introduced findings.
- Important security observations.

## 10.4 Functional Requirements

**REPORT-001:** Users can generate a report for an application.

**REPORT-002:** Users can generate reports for individual scans.

**REPORT-003:** Users can export findings in CSV and XLSX.

**REPORT-004:** Users can generate PDF reports.

**REPORT-005:** Reports must include the scan date and application version.

**REPORT-006:** Reports must identify the scanner and analysis limitations.

**REPORT-007:** Reports must distinguish confirmed findings from potential findings.

**REPORT-008:** Reports must include verification information where available.

**REPORT-009:** Reports must only contain information the requesting user is authorized to access.

---

# 11. Dashboard and User Experience

## 11.1 Dashboard Purpose

The dashboard must provide an actionable overview of application security and remediation progress.

It should not be designed as a collection of vanity metrics.

## 11.2 Dashboard Metrics

Display:

- Applications monitored.
- Total findings.
- Unresolved findings.
- Critical and high findings.
- Verified fixes.
- Findings awaiting review.
- Recent scans.
- Remediation progress.
- Reintroduced findings.

## 11.3 Dashboard Sections

### A. Security Overview

A summary of the workspace's application security state.

### B. Findings by Severity

Visual breakdown of critical, high, medium, low and informational findings.

### C. Findings by Classification

Breakdown of W, P and M categories.

### D. Evidence Distribution

Show the distribution of findings across E0, E1, E2 and E3.

### E. Recent Activity

Show recent scans, finding updates, assignments and verification events.

### F. Remediation Progress

Show outstanding, in-progress, completed and verified work.

## 11.4 Primary Navigation

The application should use a clear sidebar structure.

**Workspace**
- Overview
- Applications
- Security Scans

**Security Management**
- Findings
- Remediation
- Verification
- Reports

**Configuration**
- Team
- Integrations
- Settings

### Navigation Requirements

- Navigation must be grouped by functional purpose.
- Main modules should support collapsible dropdown navigation where appropriate.
- The current module and active page must be visually identifiable.
- Navigation should not repeat the same destination unnecessarily.
- The sidebar must support responsive layouts.
- Users must only see navigation items relevant to their role and permissions.

## 11.5 UX Principles

- Prioritize clarity and scannability.
- Avoid unnecessary decorative cards.
- Use consistent severity indicators.
- Provide clear empty states.
- Provide loading, success, error and retry states.
- Use progressive disclosure for complex technical evidence.
- Keep common developer actions accessible.
- Avoid presenting a single security score without a transparent calculation methodology.

---

# 12. Technical Architecture Requirements

## 12.1 Architecture Approach

Use a modular monolith for the primary SaaS application, with an independently isolated scanner worker.

This keeps the initial system manageable while allowing the analysis workload to scale separately.

## 12.2 Recommended Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js + TypeScript |
| Styling | Tailwind CSS |
| UI Components | shadcn/ui |
| Backend API | NestJS |
| Database | PostgreSQL |
| ORM | Prisma |
| Background Jobs | Redis + BullMQ |
| Security Analysis | MobSF |
| Dependency Intelligence | OSV.dev |
| Object Storage | S3-compatible private storage, such as Cloudflare R2 |
| API Documentation | OpenAPI / Swagger |
| Testing | Vitest or Jest, Playwright |
| Containerization | Docker |
| Monorepo | pnpm workspaces, optionally Turborepo |

The selected infrastructure must be evaluated against operational cost, supported file sizes, deployment requirements and security constraints.

## 12.3 High-Level Architecture

```text
                    ┌─────────────────────┐
                    │     Next.js Web     │
                    │    User Interface   │
                    └──────────┬──────────┘
                               │
                               ▼
                    ┌─────────────────────┐
                    │      NestJS API     │
                    │ Auth / RBAC / API   │
                    └──────────┬──────────┘
                               │
                 ┌─────────────┼─────────────┐
                 ▼             ▼             ▼
          ┌────────────┐ ┌───────────┐ ┌────────────┐
          │ PostgreSQL │ │   Redis   │ │ Private S3 │
          │  Database  │ │ Job Queue │ │  Storage   │
          └────────────┘ └─────┬─────┘ └────────────┘
                               │
                               ▼
                    ┌─────────────────────┐
                    │  Isolated Scanner   │
                    │       Worker       │
                    └──────────┬──────────┘
                               │
                  ┌────────────┼────────────┐
                  ▼            ▼            ▼
               MobSF      Manifest      Dependency
                          Analysis       Analysis
                  └────────────┬────────────┘
                               ▼
                    ┌─────────────────────┐
                    │ Finding Normalizer  │
                    └──────────┬──────────┘
                               ▼
                    ┌─────────────────────┐
                    │ Classification and  │
                    │ Evidence Assessment │
                    └──────────┬──────────┘
                               ▼
                    ┌─────────────────────┐
                    │ Findings / Review / │
                    │ Remediation / Tests │
                    └─────────────────────┘
```

## 12.4 Monorepo Structure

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
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── API.md
│   ├── SECURITY.md
│   ├── TAXONOMY.md
│   ├── TESTING.md
│   └── ROADMAP.md
│
├── docker-compose.yml
├── pnpm-workspace.yaml
└── README.md
```

---

# 13. Database Requirements

## 13.1 Core Entities

The database must support the following entities:

| Entity | Purpose |
|---|---|
| User | Stores user identity and authentication information |
| Workspace | Represents a tenant or team environment |
| WorkspaceMember | Defines workspace membership and roles |
| Application | Represents a registered Android application |
| AppVersion | Stores application version metadata and APK references |
| Scan | Represents an individual security analysis execution |
| ScanEngineRun | Stores execution details for each analysis engine |
| ScanFinding | Stores a finding occurrence in a particular scan |
| Finding | Represents the persistent identity of a security issue |
| SecurityCode | Stores the versioned classification taxonomy |
| FindingCodeAssignment | Associates findings with taxonomy codes |
| Evidence | Stores evidence supporting findings |
| Remediation | Stores remediation work and progress |
| Verification | Stores retest and verification outcomes |
| Report | Stores generated report metadata |
| AuditLog | Stores important user and system activities |

## 13.2 Critical Data Modelling Decisions

### Persistent Finding vs Scan Occurrence

A persistent security finding must be separate from its occurrence in an individual scan.

This distinction is required because:

- The same issue may appear in multiple scans.
- A vulnerability may be fixed and later reintroduced.
- A finding may have multiple evidence records.
- Historical remediation and verification information must remain available.

### Taxonomy Versioning

Every classification must preserve the taxonomy version used at the time of assessment.

### Scanner Provenance

Every scan must preserve:

- Scanner name.
- Scanner version.
- Scanner configuration.
- Execution date.
- Application version.
- APK hash.
- Analysis status.

### Evidence Provenance

Every evidence record must identify its source and relationship to the relevant finding and scan.

### Multi-Tenant Isolation

All workspace-owned resources must have an enforceable workspace relationship.

Cross-workspace access must be rejected by the backend.

---

# 14. API Requirements

Use REST APIs under `/api/v1`.

## 14.1 Authentication

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `POST /api/v1/auth/forgot-password`
- `POST /api/v1/auth/reset-password`
- `GET /api/v1/auth/me`

## 14.2 Workspaces

- `POST /api/v1/workspaces`
- `GET /api/v1/workspaces`
- `GET /api/v1/workspaces/:id`
- `PATCH /api/v1/workspaces/:id`
- `GET /api/v1/workspaces/:id/members`
- `POST /api/v1/workspaces/:id/invitations`
- `PATCH /api/v1/workspaces/:id/members/:memberId`
- `DELETE /api/v1/workspaces/:id/members/:memberId`

## 14.3 Applications

- `POST /api/v1/applications`
- `GET /api/v1/applications`
- `GET /api/v1/applications/:id`
- `PATCH /api/v1/applications/:id`
- `DELETE /api/v1/applications/:id`
- `GET /api/v1/applications/:id/history`

## 14.4 Application Versions and Uploads

- `POST /api/v1/applications/:id/versions`
- `GET /api/v1/applications/:id/versions`
- `POST /api/v1/versions/:id/uploads`
- `GET /api/v1/versions/:id`

## 14.5 Scans

- `POST /api/v1/versions/:id/scans`
- `GET /api/v1/scans`
- `GET /api/v1/scans/:id`
- `GET /api/v1/scans/:id/findings`
- `POST /api/v1/scans/:id/cancel`

## 14.6 Findings

- `GET /api/v1/findings`
- `GET /api/v1/findings/:id`
- `PATCH /api/v1/findings/:id`
- `GET /api/v1/findings/:id/history`
- `POST /api/v1/findings/:id/comments`

## 14.7 Remediation

- `POST /api/v1/findings/:id/remediations`
- `GET /api/v1/remediations`
- `GET /api/v1/remediations/:id`
- `PATCH /api/v1/remediations/:id`

## 14.8 Verification

- `POST /api/v1/findings/:id/verifications`
- `GET /api/v1/findings/:id/verifications`
- `GET /api/v1/verifications/:id`

## 14.9 Reporting

- `POST /api/v1/scans/:id/reports`
- `GET /api/v1/reports`
- `GET /api/v1/reports/:id`

All API endpoints must enforce authentication, authorization, validation, rate limits where appropriate, and consistent error responses.

---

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

# 27. Open Product Decisions

The following decisions require validation before implementation or commercial launch:

- Maximum APK upload size.
- APK and scan-result retention periods.
- Whether free users receive public or private reports.
- Whether users can delete individual application versions.
- Whether report generation is synchronous or asynchronous.
- Whether comments and notifications are included in the initial release.
- Whether scan quotas reset monthly or use a credit-based model.
- Whether the first commercial deployment uses managed infrastructure or self-hosted services.
- Which scanner engine versions are supported and how upgrades affect historical comparisons.
- What evidence is sufficient to label a finding as fixed.

These decisions should be recorded in architecture or product decision documents rather than implemented through undocumented assumptions.

---

# 28. Final Product Success Definition

AppGuard succeeds when a developer can:

1. Upload an Android application.
2. Receive a structured security assessment.
3. Understand why each finding matters.
4. Inspect the evidence supporting the finding.
5. Identify what needs to be fixed.
6. Assign and track remediation.
7. Upload an updated application.
8. Retest the application.
9. Understand whether the issue was fixed, remains vulnerable or is inconclusive.
10. Generate a report demonstrating the application's security improvement.

**The central product promise is simple:**

> AppGuard helps developers move from security warnings to evidence-backed, verified security improvements.

The first release should optimize for completing this workflow reliably, not for maximizing the number of features or scanner warnings displayed.