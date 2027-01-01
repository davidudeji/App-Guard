# AppGuard Dashboard UI Specification

**Document:** `DASHBOARD_UI.md`  
**Product:** AppGuard — Mobile Application Security Assurance  
**Version:** 1.0  
**Status:** Proposed — MVP implementation baseline  
**Primary users:** Android developers, software agencies, startup engineering teams  
**Frontend:** Next.js + TypeScript  
**API:** AppGuard REST API `/api/v1`

---

## 1. Purpose

This document defines the dashboard experience, information architecture, page structure, interaction patterns, reusable UI components, and frontend acceptance criteria for AppGuard.

It is intended to guide implementation of a coherent, production-quality developer security product—not merely a collection of dashboard cards.

The dashboard must help a developer answer five questions quickly:

1. Which applications and versions are being monitored?
2. What security issues were detected?
3. Which issues are important and supported by evidence?
4. What needs to be fixed, and who owns the work?
5. Which fixes have actually been verified?

AppGuard's product workflow is:

**Upload APK → Analyse → Review evidence → Remediate → Retest → Verify improvement**

The UI must make that workflow clear from the first visit.

### 1.1 Source-of-truth documents

Implementation must align with:
- `PRD.md` — product scope and requirements.
- `ARCHITECTURE.md` — frontend/backend boundaries and system architecture.
- `DATABASE.md` — resource relationships and lifecycle definitions.
- `SECURITY.md` — security and trust requirements.
- `API.md` — endpoint contracts, DTOs, statuses, and permissions.

Do not create frontend-only states or data fields that contradict these documents. Where an API capability is not implemented, show a deliberate disabled or unavailable state rather than simulating a successful operation.

---

## 2. Product and UX Principles

### 2.1 Product promise

AppGuard is not positioned as another scanner dashboard. It helps developers move from scanner warnings to evidence-backed issues and verified remediation.

Every important screen should reinforce this sequence:

**Detection → Evidence → Decision → Action → Verification**

### 2.2 Core UX principles

1. **Clarity before decoration:** Make risk, evidence, ownership, and next actions easy to understand.
2. **Evidence before confidence:** Show what was observed and under which conditions; do not present guesses as confirmed vulnerabilities.
3. **Actionable density:** Developers need useful detail without excessive whitespace or decorative cards.
4. **Progressive disclosure:** Show a concise summary first, then reveal technical evidence and context when requested.
5. **Consistent status language:** Use the same lifecycle and validation labels throughout the product.
6. **No misleading security scores:** Do not display a single security score unless its calculation, limitations, and version are documented.
7. **Accessible by default:** Keyboard navigation, readable contrast, clear focus states, and non-colour status cues are mandatory.
8. **Predictable navigation:** Keep primary modules stable and use contextual tabs for detail pages.
9. **Honest asynchronous states:** A queued or running scan is not a completed analysis.
10. **Tenant-aware UI:** Users should only see data and actions permitted by their active workspace membership.

### 2.3 What the UI must not do

- Do not equate severity with evidence grade.
- Do not label every scanner output a confirmed vulnerability.
- Do not imply an app is secure because a scan completed.
- Do not claim a finding is fixed solely because a later scan no longer reports it.
- Do not display a fabricated percentage for scan progress.
- Do not use decorative charts that do not support a decision.
- Do not expose internal storage keys, worker details, scanner stack traces, or secrets.
- Do not make destructive actions visually equivalent to routine actions.

---

## 3. Users and Primary Jobs

| User | Main job | UI priority |
|---|---|---|
| Developer | Understand and fix findings | Technical evidence, reproduction context, remediation |
| Team lead | Prioritize and assign work | Ownership, severity, age, progress |
| Workspace admin | Manage team and applications | Members, roles, app inventory, activity |
| Workspace owner | Monitor security progress and usage | Overview, verified fixes, reports, workspace settings |

The MVP is developer-first. Executive summaries should be understandable to non-specialists, but the main interaction model should remain useful to engineers.

---

## 4. Information Architecture

### 4.1 Primary navigation

Use a persistent left sidebar on desktop and a navigation drawer on small screens.

```text
AppGuard
├── Overview
├── Applications
├── Security
│   ├── Scans
│   └── Findings
├── Remediation
├── Verification
├── Reports
└── Workspace
    ├── Team
    ├── Integrations
    └── Settings
```

Recommended route structure:

```text
/app
/applications
/applications/new
/applications/[applicationId]
/applications/[applicationId]/versions/[versionId]
/scans
/scans/[scanId]
/findings
/findings/[findingId]
/remediation
/remediation/[remediationId]
/verification
/reports
/reports/[reportId]
/workspace/team
/workspace/integrations
/workspace/settings
```

If the API uses workspace-scoped paths, the frontend route may use a selected workspace context, but all API calls must include the correct `workspaceId`.

### 4.2 Sidebar behaviour

- Display AppGuard logo and product name at the top.
- Show current workspace selector below the brand.
- Use a clear active navigation state.
- Use text labels with icons; icons must not be the only source of meaning.
- Group Security and Workspace items with expandable navigation.
- Show notification dots or counts only when they are meaningful and current.
- Keep the user profile and account menu at the bottom.
- On mobile, use a drawer with a visible close control and focus management.
- Preserve navigation state when moving between a list and its detail page.

### 4.3 Workspace selector

The selector should show:
- Workspace name.
- Optional workspace avatar/initials.
- Current selection.
- Search when the user belongs to many workspaces.
- A clear action to create a workspace, if permitted.

Switching workspaces must:
- Change the API workspace context.
- Clear or invalidate workspace-scoped cached data.
- Reset selected filters that are not valid in the new workspace.
- Prevent stale data from the previous workspace appearing during loading.

---

## 5. Global Application Shell

### 5.1 Desktop layout

Recommended structure:

```text
┌──────────────────┬──────────────────────────────────────────────┐
│ AppGuard         │ Top bar                                      │
│ Workspace        ├──────────────────────────────────────────────┤
│                  │ Breadcrumb / page title / primary action     │
│ Overview         │                                              │
│ Applications     │ Main page content                            │
│ Security         │                                              │
│   Scans          │                                              │
│   Findings       │                                              │
│ Remediation      │                                              │
│ Verification     │                                              │
│ Reports          │                                              │
│                  │                                              │
│ Workspace        │                                              │
│   Team           │                                              │
│   Settings       │                                              │
│ Profile          │                                              │
└──────────────────┴──────────────────────────────────────────────┘
```

### 5.2 Top bar

Include:
- Breadcrumbs.
- Page-level context where useful.
- Global search only when implemented with meaningful cross-resource results.
- Help/documentation link when available.
- Notifications only when a real notification service exists.
- User menu.

Avoid adding a search box, notification bell, or command palette as non-functional decoration.

### 5.3 Content width

- Use a readable maximum content width for overview and settings pages.
- Allow wider layouts for dense findings tables and evidence views.
- Maintain consistent page gutters.
- Avoid horizontal overflow at common laptop widths.
- Use sticky table headers where long lists require them.

---

## 6. Visual Design System

### 6.1 Design direction

**Aesthetic:** Professional, technical, calm, precise developer-focused B2B SaaS.

The interface should feel like a serious security engineering tool. Avoid hacker clichés, neon gradients, glowing borders, excessive glassmorphism, and decorative cyber imagery.

### 6.2 Theme

- Light theme is the MVP default.
- Build semantic tokens so dark mode can be introduced without rewriting components.
- Use neutral surfaces and restrained accent colours.
- Reserve red/orange for meaningful risk and warning states.
- Do not communicate severity or status by colour alone.

### 6.3 Suggested colour tokens

These are proposed starting tokens and should be reviewed against contrast requirements before release.

```css
:root {
  --color-bg: #F7F9FC;
  --color-surface: #FFFFFF;
  --color-surface-muted: #F1F4F8;
  --color-border: #E2E8F0;

  --color-text: #172033;
  --color-text-muted: #64748B;
  --color-text-subtle: #94A3B8;

  --color-primary: #2457D6;
  --color-primary-hover: #1D46B2;
  --color-primary-soft: #EAF0FF;

  --color-critical: #991B1B;
  --color-critical-bg: #FEE2E2;
  --color-high: #C2410C;
  --color-high-bg: #FFEDD5;
  --color-medium: #A16207;
  --color-medium-bg: #FEF3C7;
  --color-low: #1D4ED8;
  --color-low-bg: #DBEAFE;
  --color-info: #475569;
  --color-info-bg: #E2E8F0;

  --color-success: #15803D;
  --color-success-bg: #DCFCE7;
  --color-warning: #A16207;
  --color-warning-bg: #FEF3C7;
  --color-danger: #B91C1C;
  --color-danger-bg: #FEE2E2;
}
```

Do not hardcode these values inside individual components. Map them to semantic design tokens.

### 6.4 Typography

Recommended:
- Inter or another highly legible modern sans-serif for UI.
- A monospace font such as JetBrains Mono for hashes, package identifiers, code snippets, and technical paths.

Typography hierarchy:
- Page title: 24–30px, semibold.
- Section title: 16–20px, semibold.
- Body: 14–16px.
- Table content: 13–14px, with adequate line height.
- Metadata: 12–13px, never below accessible readability without a strong reason.
- Code/evidence: 12–14px monospace.

Do not use tiny grey text for important evidence or statuses.

### 6.5 Spacing and surfaces

Use a consistent 4px-based spacing scale. Prefer:
- 8px for tight inline spacing.
- 12–16px for component internals.
- 20–24px for section spacing.
- 28–32px for major page separation.

Use cards when they group related content or actions. Avoid wrapping every small metric or label in a separate card.

### 6.6 Status presentation

All statuses must include text labels. Badges may be used for compact status display, but should not replace explanations.

Severity:
- Critical
- High
- Medium
- Low
- Informational

Evidence:
- E0 — General assertion
- E1 — Static/configuration indicator
- E2 — Observed behaviour
- E3 — Demonstrated violation

Validation:
- Unreviewed
- Potential
- Observed
- Confirmed
- Inconclusive

Verification:
- Fixed
- Still vulnerable
- Inconclusive
- Not retested

Lifecycle statuses must match the canonical API/database enums. Do not invent alternative labels that obscure the underlying state.

---

## 7. Overview Dashboard

### 7.1 Purpose

The overview should show the current security workload and verified progress—not just activity volume.

### 7.2 Page header

Display:
- Title: `Security overview`
- Supporting text: `Monitor application security, review evidence, and track verified fixes.`
- Workspace context.
- Primary action: `Add application`
- Secondary action: `View findings`

If no application exists, use the empty-state onboarding described in Section 8.

### 7.3 KPI summary

Use four primary metrics:

1. **Applications monitored** — active applications in the selected workspace.
2. **Open findings** — findings currently requiring action.
3. **Critical and high findings** — unresolved findings in these severity levels.
4. **Verified fixes** — findings with a valid successful verification outcome within the selected time window or current application history.

Each metric must:
- Have a precise definition.
- Link to the relevant filtered list.
- Show a comparison only when a valid previous period exists.
- Use a loading skeleton while data is loading.
- Show an explicit unavailable state if the API cannot provide the metric.

Do not label total scanner alerts as total vulnerabilities.

### 7.4 Main overview sections

Recommended desktop arrangement:

```text
┌─────────────────────────────────────────────────────────────┐
│ Security overview                         [Add application] │
├────────────┬────────────┬────────────┬───────────────────────┤
│ Apps       │ Open       │ Critical + │ Verified fixes        │
│ monitored  │ findings   │ high       │                       │
├───────────────────────────────┬─────────────────────────────┤
│ Findings by severity          │ Evidence distribution       │
│                               │ E0 / E1 / E2 / E3           │
├───────────────────────────────┼─────────────────────────────┤
│ Recent scans                  │ Remediation progress        │
├───────────────────────────────┴─────────────────────────────┤
│ Recent findings / items requiring attention                  │
└─────────────────────────────────────────────────────────────┘
```

### 7.5 Findings by severity

Use a horizontal bar chart or compact stacked chart showing current open findings by severity.

Requirements:
- Values must be derived from API data.
- Each segment must have a visible label or accessible tooltip.
- Clicking a segment navigates to the corresponding findings filter.
- Show an empty state if there are no findings.
- Do not use a pie chart when precise comparison is difficult.

### 7.6 Evidence distribution

Show the number of findings by evidence grade (E0–E3).

Include explanatory helper text:

`Evidence grade describes the strength of supporting evidence. It is not a severity rating.`

The user should be able to open the findings list filtered by grade.

### 7.7 Recent scans

Show the latest scans with:
- Application name.
- App version.
- Scan profile.
- Scan status.
- Start/completion time.
- Findings count when complete.
- Link to scan detail.

Do not show a completed findings count while the scan is still running unless the API explicitly returns a partial count and labels it as partial.

### 7.8 Remediation progress

Show:
- Open remediation tasks.
- In-progress tasks.
- Ready for verification.
- Verified tasks.

Use clear definitions and link each group to the relevant remediation filter.

Do not use a percentage if the denominator is undefined or if task statuses are not fully available.

### 7.9 Items requiring attention

Prioritize:
- Critical/high confirmed findings.
- Findings without an assignee.
- Findings awaiting review.
- Failed or incomplete scans.
- Remediations overdue, if due dates are implemented.
- Findings reintroduced in a later version.

The list must be bounded and include a `View all` link.

### 7.10 Time range

If overview metrics support a time range, provide a simple selector such as:
- Last 7 days
- Last 30 days
- Last 90 days
- All time

Clearly distinguish time-window metrics from current-state metrics. For example, open findings are a current-state count; verified fixes may be a period count.

---

## 8. Applications

### 8.1 Applications list

Page title: `Applications`

Primary action: `Add application`

Table columns:
- Application.
- Package name, when extracted.
- Platform.
- Latest version.
- Latest scan.
- Open findings.
- Last activity.
- Actions.

Use a table on desktop and compact stacked rows/cards on mobile.

Search and filters:
- Search by application name or package name.
- Platform.
- Application status.
- Sort by name, last activity, or creation date.

Only expose filters supported by the API.

### 8.2 Add application flow

Use a short modal or dedicated page.

Required fields:
- Application name.
- Platform (Android only in MVP).

Optional:
- Description.

After creation:
- Navigate to the application detail page.
- Show a clear next step: `Upload APK`.
- Do not ask for APK version details in the same form unless the implementation can preserve a simple flow.

### 8.3 Application detail

Header:
- Application name.
- Package name.
- Platform.
- Application status.
- `Upload new version` primary action.
- Overflow menu for permitted application actions.

Tabs:
1. Overview
2. Versions
3. Findings
4. Scan history

#### Overview tab

Show:
- Latest version and scan.
- Open findings summary.
- Severity breakdown.
- Verified fixes.
- Recent activity.
- A clear action to upload a new version or review findings.

#### Versions tab

Table columns:
- Version name.
- Version code.
- Upload date.
- Artifact validation status.
- SHA-256 (copy action; truncate visually).
- Scan count.
- Latest scan.
- Actions.

#### Findings tab

Show persistent findings for this application. Include filters and links to finding details.

#### Scan history tab

Show each scan with profile, status, engine summary, findings count, and date.

### 8.4 Upload version flow

Recommended step sequence:

1. Select APK.
2. Review file name and size.
3. Upload to private storage.
4. Wait for server-side validation.
5. Review extracted package/version metadata.
6. Start scan.

Show clear progress states:
- Preparing upload
- Uploading
- Validating APK
- Ready to scan
- Upload failed
- APK rejected

A successful upload transfer is not the same as successful APK validation.

Validation failure must show a safe reason and a next step. Never display raw parser exceptions or storage details.

---

## 9. Scans

### 9.1 Scan list

Page title: `Security scans`

Table columns:
- Application.
- Version.
- Scan profile.
- Status.
- Engines completed/failed.
- Findings.
- Requested by.
- Started.
- Completed.
- Action.

Filters:
- Application.
- Version.
- Status.
- Date range.
- Scan profile.

### 9.2 Scan status presentation

Canonical statuses:
- Queued
- Validating
- Analyzing
- Normalizing
- Classifying
- Completed
- Validation failed
- Scan failed
- Engine unavailable
- Timeout
- Cancelled

Use user-friendly display labels while retaining exact API values in typed code.

### 9.3 Scan detail

Header:
- Application and version.
- Scan ID (copy).
- Status.
- Scan profile.
- Requested time.
- `View findings` action when available.

Sections:
1. Scan progress.
2. Engine execution summary.
3. Findings summary.
4. Warnings and limitations.
5. Scan metadata.

#### Progress

Show named stages rather than a fabricated progress percentage.

Example:

```text
Queued          Complete
Validating      Complete
Analyzing       In progress
Normalizing     Pending
Classifying     Pending
```

The visual state must be based on persisted API state.

#### Engine execution

For each engine show:
- Engine name.
- Engine version.
- Status.
- Duration, when available.
- Finding count.
- Warning count.
- Safe failure message, if failed.

If a required engine fails, clearly explain whether the overall scan is partial or failed.

#### Findings summary

Show findings by severity and evidence grade, plus a link to scan-specific finding occurrences.

### 9.4 Scan failure state

Show:
- What failed in safe user-facing language.
- Whether retry is allowed.
- Whether a new scan is required.
- A correlation/request ID for support.

Never show:
- Stack traces.
- Container IDs.
- Internal IP addresses.
- File-system paths.
- Worker secrets.
- Raw engine command output.

---

## 10. Findings

### 10.1 Findings list

Page title: `Findings`

Supporting text: `Review security issues, understand their evidence, and track remediation.`

Table columns:
- Finding.
- Application.
- Severity.
- Evidence.
- Validation.
- Exploitability.
- Lifecycle.
- Assignee.
- Last detected.

Filters:
- Application.
- Severity.
- Primary taxonomy code.
- Evidence grade.
- Validation status.
- Lifecycle status.
- Assignee.
- Date detected.

Search:
- Finding title.
- Description.
- Package name or asset where supported.

Default sort:
1. Critical/high unresolved findings.
2. Confirmed or observed findings.
3. Oldest unresolved findings.

The exact ordering must be implemented as a documented server/client policy, not an arbitrary sort that changes between visits.

### 10.2 Row interaction

- Clicking the finding title opens finding detail.
- Clicking a badge may apply the matching filter only if that interaction is discoverable.
- Row actions must be keyboard accessible.
- Avoid nested clickable controls that make row behaviour ambiguous.
- Show a clear hover and focus state.

### 10.3 Finding detail

This is one of the most important pages in AppGuard.

#### Header

Show:
- Finding title.
- Severity.
- Primary taxonomy code.
- Validation status.
- Lifecycle status.
- Application and affected version.
- Assignee.
- Primary action based on state: `Create remediation`, `Assign`, or `Start verification`.

#### Overview section

Show:
- Concise description.
- Why it matters.
- Affected asset.
- First detected.
- Last detected.
- Exploitability.
- Evidence grade.

Clearly separate:
- **Severity:** estimated impact if exploited.
- **Exploitability:** whether and under what conditions exploitation is feasible.
- **Evidence grade:** strength of supporting evidence.
- **Validation status:** current review conclusion.
- **Lifecycle status:** whether the issue is open, resolved, or otherwise tracked.

#### Technical evidence

Show:
- Evidence summary.
- Source engine and rule identifier.
- Evidence type.
- File path or configuration location, when safe.
- Relevant code/configuration excerpt, if available.
- APK SHA-256 and affected version.
- Collection timestamp.
- Evidence grade.
- Validation notes and testing conditions.

Use a code viewer with:
- Monospace font.
- Line wrapping controls.
- Copy action.
- Clear truncation for large evidence.
- No automatic execution or unsafe HTML rendering.

Scanner-controlled strings must be treated as untrusted text. Never render scanner HTML as trusted markup.

#### Taxonomy

Show:
- Primary code, e.g. W02.
- Human-readable category and name.
- Secondary codes when present.
- A short definition.
- A link to taxonomy documentation if published.

Do not force a code assignment when the classifier returns unknown or not assessed.

#### Remediation panel

Show:
- Recommended remediation guidance.
- Existing remediation tasks.
- Assignee.
- Due date, if supported.
- Status.
- Comments/activity.
- Action to create or update remediation.

AI-generated remediation is outside the MVP unless explicitly added to the product scope. The initial guidance should be curated, deterministic, and reviewable.

#### Verification history

Show:
- Each verification attempt.
- Tested app version.
- Scan reference.
- Outcome.
- Conditions.
- Reviewer.
- Timestamp.
- Supporting evidence summary.

For a fixed finding, show the verification basis. Do not show a green fixed state without a corresponding successful verification record.

#### Activity history

Show a chronological timeline of:
- Finding created/detected.
- Assignment changes.
- Validation changes.
- Remediation updates.
- Comments.
- Verification attempts.
- Reopened/reintroduced events.

### 10.4 Unknown and unclassified findings

If no taxonomy code can be assigned:
- Display `Unclassified` or `Not assessed`.
- Explain that the result has not been mapped confidently to the current taxonomy.
- Preserve the original scanner rule and evidence.
- Allow authorized manual review.
- Do not assign a guessed code to make the UI appear complete.

---

## 11. Remediation

### 11.1 Remediation list

Page title: `Remediation`

Show tasks with:
- Task title.
- Related finding.
- Application.
- Severity.
- Assignee.
- Status.
- Due date.
- Last updated.

Filters:
- Status.
- Assignee.
- Application.
- Severity.
- Due date, if implemented.

### 11.2 Remediation detail

Show:
- Task description.
- Related finding summary.
- Recommended action.
- Owner.
- Due date.
- Status.
- Comments.
- Activity history.
- Action to prepare verification.

### 11.3 Status transitions

Use canonical remediation lifecycle values from the API/database.

The UI must not allow arbitrary status changes. Disable invalid actions and explain why where useful.

A remediation marked `VERIFIED` does not independently establish that the security finding is fixed. Verification must be recorded through the verification workflow.

---

## 12. Verification

### 12.1 Verification list

Page title: `Verification`

Show:
- Finding.
- Application.
- Tested version.
- Scan.
- Outcome.
- Reviewer.
- Date.

Filters:
- Outcome.
- Application.
- Reviewer.
- Date range.

### 12.2 Start verification flow

The flow should guide the user to:
1. Select the new app version.
2. Select a completed scan for that version.
3. Review whether the scan conditions are sufficiently comparable.
4. Review supporting evidence.
5. Choose a supported outcome.
6. Add reviewer notes.
7. Submit the verification attempt.

Do not default the outcome to `FIXED`.

### 12.3 Outcome guidance

**Fixed**
- Use only when equivalent enough retesting and supporting evidence justify the conclusion.

**Still vulnerable**
- Use when the issue remains present or the same security weakness is reproduced.

**Inconclusive**
- Use when the available evidence or test conditions do not support a reliable conclusion.

**Not retested**
- Use when no meaningful retest has been performed.

Show an inline warning when test conditions differ from the original scan.

---

## 13. Reports

### 13.1 Reports list

Page title: `Reports`

Columns:
- Report name/type.
- Application or scope.
- Format.
- Status.
- Requested by.
- Created.
- Completed.
- Action.

### 13.2 Generate report

Form fields:
- Report type.
- Scope: application, scan, or workspace, according to supported API capabilities.
- Target application/scan.
- Format: PDF, CSV, XLSX.
- Include evidence.
- Include remediation.

Only display combinations supported by the backend.

### 13.3 Report status

- Queued
- Generating
- Completed
- Failed
- Expired, if the API supports expiry

### 13.4 Report detail

Show:
- Scope.
- Format.
- Generated time.
- Snapshot/reference context.
- Included sections.
- Download action when ready.

Downloads must use an authorized, short-lived URL or a protected streaming endpoint.

### 13.5 Report content expectations

A security report should include:
- Application and version metadata.
- Scan metadata and engine provenance.
- Executive summary.
- Findings by severity.
- Evidence grades and validation status.
- Technical details.
- Remediation recommendations.
- Verification outcomes.
- Known limitations and failed/omitted engines.

Do not imply that a scan proves complete application security.

---

## 14. Workspace Team and Settings

### 14.1 Team

Show:
- Member name/email.
- Role.
- Invitation state.
- Joined date.
- Actions permitted by current user's role.

Roles must match the backend's canonical role enum.

### 14.2 Invitations

Show:
- Email.
- Role.
- Status.
- Sent date.
- Expiry.
- Resend/revoke actions where supported.

Never display invitation tokens in the UI after the initial secure delivery flow.

### 14.3 Workspace settings

MVP settings may include:
- Workspace name.
- Workspace slug, if editable.
- Basic security/usage information.
- Data retention information, when configured.
- Workspace archive action, only if implemented and properly protected.

Do not display fake integrations or settings that have no backend support.

---

## 15. Empty, Loading, Error, and Partial States

Every major page and data panel must define these states.

### 15.1 Empty states

Examples:

**No applications**
- Heading: `No applications yet`
- Text: `Add an Android application to begin reviewing its security posture.`
- Action: `Add application`

**No scans**
- Heading: `No scans yet`
- Text: `Upload a validated APK version and start your first security scan.`
- Action: `View applications`

**No findings**
- Heading: `No findings reported`
- Text: `No findings were returned for the selected scope. This does not guarantee that the application is free of security issues.`
- Action: `View scan details`

**No remediation tasks**
- Heading: `No remediation tasks`
- Text: `Create a remediation task from a finding to track the work required to address it.`

### 15.2 Loading states

- Use skeletons shaped like the content being loaded.
- Preserve page layout to reduce layout shift.
- Do not show placeholder metrics as real zero values.
- Keep unrelated parts of the page usable where possible.
- Use a clear loading label for long-running operations.

### 15.3 Error states

Display:
- A concise explanation.
- Whether retry is possible.
- A retry action where safe.
- A request/correlation ID for support.

Do not display raw server errors.

### 15.4 Partial data

If one dashboard panel fails while others load:
- Render successful panels.
- Show an inline error in the failed panel.
- Do not replace the entire dashboard with a generic error unless the page cannot function.
- Do not silently treat failed API data as zero.

### 15.5 Permission states

If a user can view a resource but cannot mutate it:
- Keep the information visible.
- Hide or disable unauthorized actions according to product policy.
- Explain the missing permission where helpful.
- Never rely on hidden buttons as the authorization control; the API remains authoritative.

---

## 16. Interaction and Behaviour Requirements

### 16.1 Tables

- Use consistent column alignment and row height.
- Keep important identifiers readable.
- Support sorting only where implemented.
- Show active filters clearly.
- Provide a clear `Clear filters` action.
- Preserve filters when navigating back from a detail page where practical.
- Use pagination controls with current page and total context.
- On mobile, prioritize the most important fields and move secondary data into an expandable row or detail page.

### 16.2 Forms

- Show labels above inputs.
- Mark required fields.
- Validate on submit and, where useful, after blur.
- Associate errors with the relevant field.
- Preserve user input after recoverable errors.
- Prevent duplicate submission while a request is pending.
- Use confirmation for destructive or irreversible actions.

### 16.3 Destructive actions

For archive, remove member, revoke invitation, or other destructive operations:
- Use a confirmation dialog.
- State the target clearly.
- Explain material consequences.
- Require explicit confirmation.
- Do not use ambiguous labels such as `Continue`.

### 16.4 Toasts and notifications

Use toast notifications for short-lived operation feedback:
- Application created.
- Upload initiated.
- Scan queued.
- Remediation updated.
- Report ready.

Use persistent inline status for important workflow state. A toast must not be the only indication that a scan or report is still running.

### 16.5 Copy actions

Support copy for:
- Finding ID.
- Scan ID.
- Package name.
- SHA-256.
- Evidence identifiers where useful.

Provide accessible feedback after copying.

---

## 17. Responsive Behaviour

### 17.1 Breakpoints

Use the project's configured responsive breakpoints. Suggested targets:

| Layout | Approximate width | Behaviour |
|---|---:|---|
| Small mobile | Under 480px | Single column, drawer navigation |
| Mobile | 480–767px | Single column, compact tables |
| Tablet | 768–1023px | Collapsible sidebar, two-column panels where suitable |
| Desktop | 1024–1439px | Full sidebar and dashboard grid |
| Wide desktop | 1440px+ | Wider tables and content, controlled max width |

### 17.2 Mobile priorities

- Keep page title and primary action visible.
- Use a navigation drawer.
- Convert wide tables to readable stacked layouts.
- Keep finding severity, evidence grade, and status visible.
- Avoid horizontal scrolling for primary actions.
- Allow technical evidence/code blocks to scroll horizontally where necessary.
- Use full-width dialogs or dedicated pages for complex forms.

---

## 18. Accessibility

Target WCAG 2.2 AA.

Requirements:
- Semantic landmarks and heading hierarchy.
- Full keyboard operation.
- Visible focus indicators.
- Sufficient text and non-text contrast.
- Labels for all form controls.
- Accessible dialog focus management.
- Screen-reader announcements for asynchronous status changes.
- Text labels for severity and lifecycle states.
- Accessible chart summaries and data alternatives.
- No colour-only status communication.
- Respect reduced-motion preferences.
- Touch targets sized appropriately for mobile use.

Test with keyboard-only navigation and at least one screen reader.

---

## 19. Frontend Architecture

### 19.1 Recommended stack

- Next.js App Router.
- TypeScript with strict mode.
- Tailwind CSS using semantic tokens.
- shadcn/ui or an equivalent accessible component foundation.
- Lucide icons.
- TanStack Query for server state, if adopted by the project.
- React Hook Form + Zod for form validation, if adopted by the project.
- Recharts or another accessible charting library for the limited dashboard charts.

Use the existing project conventions where already established. Do not introduce duplicate libraries for the same responsibility.

### 19.2 Suggested frontend structure

```text
apps/web/src/
├── app/
│   ├── (auth)/
│   └── (dashboard)/
│       ├── layout.tsx
│       ├── page.tsx
│       ├── applications/
│       ├── scans/
│       ├── findings/
│       ├── remediation/
│       ├── verification/
│       ├── reports/
│       └── workspace/
├── components/
│   ├── layout/
│   ├── navigation/
│   ├── dashboard/
│   ├── applications/
│   ├── scans/
│   ├── findings/
│   ├── evidence/
│   ├── remediation/
│   ├── verification/
│   ├── reports/
│   ├── tables/
│   ├── charts/
│   └── ui/
├── features/
│   ├── auth/
│   ├── workspaces/
│   ├── applications/
│   ├── scans/
│   ├── findings/
│   ├── remediation/
│   ├── verification/
│   └── reports/
├── hooks/
├── lib/
│   ├── api/
│   ├── auth/
│   ├── permissions/
│   ├── formatters/
│   └── constants/
├── types/
└── styles/
```

### 19.3 Component boundaries

Create reusable components for:
- `AppShell`
- `Sidebar`
- `WorkspaceSwitcher`
- `Topbar`
- `PageHeader`
- `Breadcrumbs`
- `MetricCard`
- `SeverityBadge`
- `EvidenceGradeBadge`
- `ValidationStatusBadge`
- `LifecycleStatusBadge`
- `ScanStatusBadge`
- `DataTable`
- `FilterBar`
- `EmptyState`
- `ErrorState`
- `LoadingSkeleton`
- `ConfirmationDialog`
- `CopyButton`
- `ActivityTimeline`
- `EvidencePanel`
- `CodeSnippet`
- `ScanStageList`

Do not create a generic abstraction for every one-off element. Reuse should improve consistency, not make the code harder to understand.

### 19.4 Server state and local state

Server state:
- Applications.
- Versions.
- Scans.
- Findings.
- Evidence.
- Remediations.
- Verifications.
- Reports.
- Workspace members.

Local UI state:
- Open/closed navigation groups.
- Dialog visibility.
- Temporary form values.
- Table column visibility.
- Expanded evidence sections.

Do not duplicate API state in unrelated global stores.

### 19.5 API integration

- Use the typed API client defined by `API.md`.
- Keep API calls out of presentational components.
- Use typed request and response DTOs.
- Centralize error parsing.
- Invalidate relevant queries after mutations.
- Include workspace context in all tenant-owned requests.
- Never fetch private artifacts directly from an unprotected public URL.
- Do not trust UI permission checks as security controls.

### 19.6 Polling

For scans and reports:
- Poll only while the resource is non-terminal.
- Use a sensible interval and backoff.
- Pause or reduce polling when the tab is inactive if supported.
- Stop polling on terminal status.
- Handle transient network errors without immediately marking the job failed.
- Avoid polling every row in a large list independently; use list refresh or a controlled strategy.

---

## 20. Data and Metric Definitions

Dashboard metrics must have documented definitions shared with backend implementation.

| Metric | Definition |
|---|---|
| Applications monitored | Active applications in the selected workspace |
| Open findings | Persistent findings whose lifecycle requires action |
| Critical/high findings | Open findings with severity Critical or High |
| Verified fixes | Findings with a valid successful verification outcome in the chosen scope/window |
| Findings by severity | Count of persistent findings grouped by severity, with lifecycle scope stated |
| Evidence distribution | Count of findings grouped by current evidence grade |
| Remediation progress | Count of remediation tasks grouped by canonical status |
| Recent scans | Latest scan records ordered by persisted request/start time |

Rules:
- State whether counts are current-state or period-based.
- Do not double-count the same persistent finding because it appeared in multiple scans.
- Use `ScanFinding` counts only when explicitly describing scan occurrences.
- Define how reopened/reintroduced findings are counted.
- Keep filters and metric definitions consistent between overview and detail lists.
- If data is incomplete because of partial scans, communicate that limitation.

---

## 21. Security and Privacy Requirements for UI

- Never place secrets or long-lived tokens in client-side bundles.
- Do not log signed upload/download URLs.
- Treat scanner output, filenames, package metadata, and comments as untrusted input.
- Render text using safe framework defaults; do not use unsafe HTML rendering for scanner content.
- Avoid exposing sensitive evidence to users without the required permission.
- Do not cache workspace data across users or workspace contexts.
- Clear sensitive cached data on logout and workspace switch.
- Do not expose raw APK bytes or internal object keys in page data.
- Ensure downloads are authorized by the API.
- Avoid putting confidential finding details in URL query strings.
- Protect mutation forms against CSRF according to the authentication model.
- Keep audit-relevant actions traceable to the authenticated user.
- Use confirmation for sensitive membership and archive actions.

---

## 22. Performance Requirements

Proposed MVP targets:

- Initial dashboard shell should render quickly and avoid blocking on every dashboard panel.
- Use server pagination for large lists.
- Avoid fetching full evidence blobs in list responses.
- Lazy-load large evidence sections and charts where appropriate.
- Use route-level loading boundaries.
- Keep table rendering efficient for the supported page size.
- Avoid unnecessary client-side re-renders caused by broad context state.
- Use image assets sparingly; the dashboard is a data/workflow product.
- Prevent layout shifts with skeletons and reserved content dimensions.

Measure performance on a representative mid-range mobile device and a typical developer laptop.

---

## 23. Testing Strategy

### 23.1 Component tests

Test:
- Status badges and accessible labels.
- Metric cards and empty states.
- Filter interactions.
- Tables and pagination.
- Dialog behaviour.
- Form validation.
- Evidence/code display and copy actions.
- Navigation active states.

### 23.2 Integration tests

Test:
- Workspace switching invalidates previous data.
- Permission-aware actions.
- Scan polling and terminal states.
- Upload validation flow.
- Finding detail evidence rendering.
- Remediation mutation and cache refresh.
- Verification workflow restrictions.
- Report generation and download states.
- Partial dashboard API failure.

### 23.3 End-to-end tests

1. Sign in and open the workspace dashboard.
2. Create an application.
3. Upload an APK and wait for server validation.
4. Start a scan.
5. View scan progress and engine status.
6. Open a finding and inspect evidence.
7. Assign the finding and create remediation.
8. Upload a new version and run a retest.
9. Record a valid verification result.
10. Generate and download a report.
11. Switch workspaces and confirm that previous workspace data is not visible.
12. Use keyboard-only navigation for core flows.

### 23.4 Visual regression

Cover:
- Desktop overview.
- Mobile overview.
- Applications table.
- Scan detail.
- Findings table.
- Finding detail.
- Empty states.
- Error states.
- Light theme.

Visual tests must not replace functional and accessibility tests.

---

## 24. MVP Build Priority

### P0 — Required for first usable release

- App shell and workspace selector.
- Overview dashboard.
- Application list and detail.
- Add application.
- APK upload and validation UI.
- Scan list and scan detail.
- Findings list and finding detail.
- Evidence display.
- Remediation creation and status.
- Verification workflow.
- Basic report generation and download.
- Loading, empty, error, and permission states.
- Responsive layout and accessibility fundamentals.

### P1 — Important improvements

- Advanced findings filters.
- Finding activity timeline.
- Team member management.
- Rich application version comparison.
- Dashboard time range.
- Report history and richer report configuration.
- Better search and saved filters.

### Out of MVP

Unless separately approved:
- iOS IPA workflows.
- Full dynamic device testing.
- GitHub/GitLab continuous scanning.
- Backend API security testing.
- Advanced privacy-flow monitoring.
- AI-generated remediation.
- Enterprise SSO.
- Complex custom dashboard builder.
- Custom chart authoring.
- Real-time WebSocket event infrastructure.

---

## 25. UI Acceptance Criteria

| ID | Requirement | Acceptance evidence |
|---|---|---|
| UI-001 | Dashboard has stable primary navigation | Navigation E2E tests |
| UI-002 | Workspace selector changes tenant context safely | Workspace-switch tests |
| UI-003 | Overview shows four defined core metrics | Metric definition and API tests |
| UI-004 | Severity and evidence are visually distinct | Component and visual tests |
| UI-005 | No unsupported security score is displayed | Product review |
| UI-006 | Applications can be created and listed | E2E tests |
| UI-007 | Application detail separates versions, findings, and scans | Route/component tests |
| UI-008 | Upload UI waits for server validation | Upload E2E tests |
| UI-009 | Only READY versions expose scan action | UI and API tests |
| UI-010 | Scan progress uses real persisted stages | Scan integration tests |
| UI-011 | Failed/partial scans show limitations | Failure-state tests |
| UI-012 | Findings list supports documented filters | Filter tests |
| UI-013 | Finding detail shows evidence provenance | Contract tests |
| UI-014 | Unclassified findings remain unclassified | Classification UI tests |
| UI-015 | Finding history is visible | Finding detail tests |
| UI-016 | Remediation actions follow valid transitions | Workflow tests |
| UI-017 | Verification does not default to FIXED | Form tests |
| UI-018 | Fixed status requires valid verification evidence | API/domain E2E tests |
| UI-019 | Report download is authorized | Security E2E tests |
| UI-020 | Empty/loading/error/partial states exist | Component tests |
| UI-021 | Tables work on mobile and desktop | Responsive tests |
| UI-022 | Core flows are keyboard accessible | Accessibility tests |
| UI-023 | Scanner-controlled text is safely rendered | XSS/security tests |
| UI-024 | Workspace data is cleared on logout/switch | Cache isolation tests |
| UI-025 | No secrets or internal storage details are exposed | Security review |
| UI-026 | UI uses typed API contracts | Type-check and contract tests |

---

## 26. Definition of Done

The dashboard UI MVP is complete when:

- The application shell and navigation are implemented.
- Workspace context is consistently applied.
- Overview metrics are backed by documented API definitions.
- Applications and versions can be managed.
- APK upload and validation states are represented accurately.
- Scans can be started and tracked asynchronously.
- Findings can be filtered, reviewed, and assigned.
- Evidence provenance and evidence grade are visible.
- Remediation tasks can be created and tracked.
- Verification attempts can be recorded without overstating certainty.
- Reports can be generated and securely downloaded.
- All key pages include loading, empty, error, and permission states.
- Responsive and accessibility requirements are tested.
- No frontend-only logic is relied upon for security enforcement.
- UI contracts match `API.md`, `DATABASE.md`, and `SECURITY.md`.

**Final product rule:** Every dashboard screen should help a user understand what is known, what remains uncertain, what action is required, and whether the improvement has been verified.
