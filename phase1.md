 AppGuard — Product Requirements Document (PRD)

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