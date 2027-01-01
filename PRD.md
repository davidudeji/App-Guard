# AppGuard --- Product Requirements Document

**Document:** `PRD.md`\
**Product:** AppGuard\
**Version:** 1.0\
**Status:** Proposed product baseline\
**Date:** 31 December 2026\
**Primary audience:** Developers and software teams\
**Product category:** Application security testing and assurance SaaS

------------------------------------------------------------------------

## 1. Executive summary

AppGuard is a developer-first application security platform that helps
developers discover, understand, prioritise, remediate, and verify
security weaknesses across the applications they build.

The product begins with **Android APK security analysis**. It accepts an
authorised APK, runs controlled static analysis, normalises scanner
output, and presents findings with their evidence, confidence, severity,
limitations, and remediation guidance. Developers can track remediation,
upload a later APK version, compare results, and record whether a
finding appears fixed, remains unresolved, or is inconclusive.

AppGuard is designed to expand beyond mobile applications through
additional, independently deployable scanning capabilities:

1.  **Mobile security:** Android APK analysis --- the first product
    release.
2.  **Web application security:** authorised website and web application
    assessment --- the second major product phase.
3.  **API security:** REST and GraphQL endpoint assessment --- a later
    product phase.

The product must not attempt to launch all three scanning engines in the
first MVP. It should establish shared foundations---workspaces, assets,
scan orchestration, evidence, findings, remediation, reporting, audit
history, and usage controls---then add web and API scanners as separate
modules.

**Product promise:** Don't stop at finding vulnerabilities. Understand
the evidence, fix the issue, and verify the improvement.

AppGuard does not guarantee that an application is secure or that every
vulnerability will be detected. Every result must communicate what was
tested, what evidence was observed, and what the scanner could not
establish.

------------------------------------------------------------------------

## 2. Product vision and principles

### 2.1 Vision

Make practical application security testing understandable and
repeatable for developers and teams that do not have a dedicated
security department.

### 2.2 Mission

Turn fragmented scanner output into a consistent security workflow that
developers can act on and teams can verify.

### 2.3 Product principles

1.  **Evidence before labels:** a scanner alert is not automatically a
    confirmed vulnerability.
2.  **Separate concepts:** severity, confidence, evidence strength,
    exploitability, and business impact must not be collapsed into one
    score.
3.  **Safe by default:** uploaded artefacts and remote targets are
    untrusted; scans must run within explicit security boundaries.
4.  **Authorised testing only:** users must demonstrate control or
    authorisation before scanning a web target or API.
5.  **Useful remediation:** findings should explain the affected
    component, observed evidence, likely impact, and practical next
    steps.
6.  **Verification over disappearance:** a finding disappearing from a
    later scan is not automatically proof that the underlying weakness
    was fixed.
7.  **Transparent limitations:** show scan coverage, skipped checks,
    tool versions, test conditions, and known blind spots.
8.  **Developer workflow first:** keep the product clear, fast, and
    actionable rather than overwhelming users with raw scanner output.
9.  **Tenant isolation:** each workspace's applications, targets,
    artefacts, findings, and reports must remain private.
10. **Composable architecture:** scanning engines should be replaceable
    modules behind stable internal contracts.

------------------------------------------------------------------------

## 3. Problem statement

Developers can access security tools, but using those tools effectively
often requires security knowledge, infrastructure, configuration, and
time. Scanner output may be noisy, inconsistent, difficult to
prioritise, or disconnected from the engineering workflow.

Users need to answer:

-   What did the scanner actually test?
-   Is this a confirmed issue, a static indicator, or an inconclusive
    result?
-   What evidence supports the finding?
-   How serious is the issue in the context of this application?
-   What should be fixed first?
-   What change is recommended?
-   Who owns the remediation?
-   Did the next application version resolve the issue?
-   Can the team produce a clear report showing what was tested and what
    changed?

For web application developers, the same problem appears across multiple
environments and routes. A scan can miss authenticated areas, fail to
crawl JavaScript-heavy pages, or report a security header warning
without understanding the application's deployment context. Users need
explicit scan scope and coverage, not a misleading green badge.

AppGuard addresses these problems by combining scanner integrations with
normalisation, evidence provenance, workflow management, retesting, and
reporting.

------------------------------------------------------------------------

## 4. Goals and non-goals

### 4.1 Product goals

-   Provide a reliable Android APK static-analysis workflow.
-   Make findings understandable to developers.
-   Preserve source scanner, rule, version, evidence, and test-condition
    provenance.
-   Separate severity from confidence and evidence grade.
-   Support remediation ownership and status tracking.
-   Compare application versions and record retest outcomes.
-   Generate useful technical and executive reports.
-   Build shared infrastructure for future web and API scanning.
-   Protect uploaded artefacts, scan workers, user accounts, and tenant
    data.
-   Validate demand with individual developers, agencies, and startup
    engineering teams.

### 4.2 MVP non-goals

The first public MVP does not aim to provide:

-   iOS IPA analysis.
-   Full dynamic Android testing on physical devices.
-   Runtime instrumentation or mobile traffic interception.
-   Automatic source-code fixes.
-   Complete penetration testing.
-   A guarantee that an application is free of vulnerabilities.
-   A compliance certification or formal security attestation.
-   Web application scanning.
-   API security scanning.
-   Enterprise SSO, SAML, or SCIM.
-   Customer-managed encryption keys.
-   Arbitrary user-supplied scanner plugins or scripts.
-   Public sharing of APKs, scan evidence, or reports.

These are not to be treated as hidden dependencies of the MVP.

### 4.3 Expansion non-goals

When web scanning is introduced, AppGuard must not claim to replace a
qualified penetration test, source-code review, threat model, or manual
security assessment. Web scanning must not include denial-of-service
testing, destructive payloads, unrestricted brute force, or exploitation
that changes or deletes customer data.

------------------------------------------------------------------------

## 5. Target users and personas

### 5.1 Independent Android developer

**Context:** Builds and maintains one or more Android applications,
often without a dedicated security engineer.

**Needs:** - Quickly analyse an APK before release. - Understand
security findings without becoming a specialist in every scanner. - Get
practical remediation guidance. - Compare a new APK with a previous
version.

**Success:** Completes a scan, understands the important findings, and
knows what to fix next.

### 5.2 Full-stack / web application developer

**Context:** Builds and deploys websites, dashboards, SaaS products, and
APIs.

**Needs:** - Scan a web application they own or are authorised to
test. - Review common web security misconfigurations and vulnerability
indicators. - Define target scope and exclude sensitive or irrelevant
routes. - Understand authentication and crawling coverage. - Retest
after deploying a fix.

**Success:** Runs a safe, scoped scan and receives actionable findings
with clear coverage and limitations.

### 5.3 Software agency / consultant

**Context:** Maintains applications for multiple clients.

**Needs:** - Separate client applications and scan histories. - Produce
professional reports. - Track remediation and retest outcomes. -
Collaborate with developers and reviewers.

**Success:** Repeats a consistent security review process across client
projects without mixing tenant data.

### 5.4 Startup engineering lead

**Context:** Responsible for release quality and security but has
limited specialist resources.

**Needs:** - See the highest-priority security issues. - Assign
ownership and track progress. - Understand risk across application
versions. - Demonstrate improvements to internal stakeholders.

**Success:** Uses AppGuard as a repeatable release-security workflow.

### 5.5 Security reviewer

**Context:** Reviews findings, validates evidence, and advises
engineering teams.

**Needs:** - Inspect raw evidence and scanner provenance. - Reproduce or
challenge findings. - Mark false positives or inconclusive results with
a reason. - Understand test conditions and limitations.

**Success:** Can independently assess why a finding was raised and how
its status was determined.

### 5.6 Initial audience priority

1.  Independent Android developers.
2.  Small software agencies and consultancies.
3.  Startup engineering teams.
4.  Full-stack and web developers when web scanning enters beta.
5.  Larger organisations after governance, reliability, and operational
    maturity are demonstrated.

------------------------------------------------------------------------

## 6. Product scope and release strategy

  ------------------------------------------------------------------------
  Release          Capability                    Priority Product status
  ---------------- ---------------- --------------------- ----------------
  MVP              Android APK                         P0 First release
                   static analysis                        

  MVP              Findings,                           P0 First release
                   evidence,                              
                   remediation,                           
                   retesting                              

  MVP              Workspace,                          P0 First release
                   access control,                        
                   reports, audit                         
                   history                                

  Phase 2          Web application                     P1 Planned
                   security                               expansion
                   scanning                               

  Phase 2          Web scan scope,                     P1 Planned
                   crawl coverage,                        expansion
                   authenticated                          
                   scanning                               
                   controls                               

  Phase 3          REST and GraphQL                    P2 Planned
                   API security                           expansion
                   scanning                               

  Later            CI/CD                               P2 Discovery after
                   integrations,                          validation
                   source                                 
                   repository                             
                   analysis,                              
                   advanced team                          
                   governance                             

  Later            iOS analysis and                    P3 Separate
                   deeper dynamic                         feasibility
                   mobile testing                         assessment
  ------------------------------------------------------------------------

### 6.1 Shared platform foundation

All scanner types should use common concepts:

-   Workspace
-   Member and role
-   Asset
-   Asset version or target configuration
-   Scan
-   Scan profile
-   Scan engine and engine version
-   Scan coverage
-   Finding
-   Finding occurrence
-   Evidence
-   Remediation task
-   Retest / verification record
-   Report
-   Audit event
-   Usage event

An Android package and a web target are different asset types. They
should share workflow primitives without forcing platform-specific
fields into one unstructured record.

------------------------------------------------------------------------

## 7. Core user journeys

### 7.1 First-time onboarding

1.  User creates an account.
2.  User verifies their email and signs in.
3.  User creates a workspace or joins an invited workspace.
4.  AppGuard explains supported scan types and current limitations.
5.  User registers an application.
6.  User uploads an APK.
7.  AppGuard validates the file and displays the scan configuration.
8.  User confirms they are authorised to analyse the artefact.
9.  Scan is queued and processed by an isolated worker.
10. User receives a completion notification.
11. User opens the scan summary and reviews findings.
12. User records remediation or exports a report.

**Activation event:** A user registers an application, completes a scan,
and opens the scan summary or at least one finding.

**Value milestone:** A user records a remediation action and completes a
retest of an updated APK.

### 7.2 Android APK scan

1.  Select an existing application or create a new one.
2.  Upload an APK.
3.  Validate file type, size, integrity, and package metadata.
4.  Calculate a cryptographic hash.
5.  Store the artefact in private object storage.
6.  Create a scan record and queue a scan job.
7.  Run static analysis in an isolated worker.
8.  Ingest and preserve scanner output.
9.  Normalise and deduplicate findings.
10. Classify findings and attach evidence.
11. Mark the scan complete, partial, or failed.
12. Present summary, coverage, findings, and limitations.

### 7.3 Finding remediation

1.  User opens a finding.
2.  User reviews description, evidence, severity, confidence, affected
    component, and remediation.
3.  User assigns an owner if workspace permissions allow it.
4.  User records status and remediation notes.
5.  User uploads a new APK version.
6.  AppGuard runs a new scan.
7.  AppGuard compares the new scan with the prior scan.
8.  User reviews whether the issue is resolved, unresolved, regressed,
    or inconclusive.
9.  User records or accepts the verification outcome.

### 7.4 Future web application scan

1.  User creates a web asset and enters a target origin, such as
    `https://app.example.com`.
2.  User completes domain or application ownership verification.
3.  User defines allowed hosts, ports, paths, excluded paths, and scan
    limits.
4.  User selects a scan profile and authentication method, if required.
5.  AppGuard validates scope and resolves the target safely.
6.  User reviews the planned scan boundaries and confirms authorisation.
7.  A web scanner worker crawls and performs approved checks within
    scope.
8.  AppGuard records visited URLs, skipped URLs, failed requests, and
    coverage.
9.  Findings are normalised and presented with request/response evidence
    where safe.
10. User remediates and schedules a retest.

Web scanning must be disabled until the ownership verification, scope
enforcement, egress controls, and safe scan profiles are implemented and
tested.

------------------------------------------------------------------------

## 8. Functional requirements --- MVP

Priority definitions:

-   **P0:** Required for first usable MVP.
-   **P1:** Important, but may follow the first release.
-   **P2:** Later enhancement.

### 8.1 Authentication and workspace

  ------------------------------------------------------------------------
  ID               Requirement                   Priority Acceptance
                                                          criteria
  ---------------- ---------------- --------------------- ----------------
  AUTH-001         Users can                           P0 Valid
                   register and                           credentials
                   sign in                                create a
                   securely.                              session; invalid
                                                          credentials do
                                                          not reveal
                                                          sensitive
                                                          account details.

  AUTH-002         Users can verify                    P0 Verification and
                   email addresses                        recovery tokens
                   and recover                            expire and are
                   accounts.                              single-use.

  WS-001           A user can                          P0 Workspace has an
                   create a                               owner and
                   workspace.                             isolated
                                                          resources.

  WS-002           Workspace owners                    P1 Invitations
                   can invite                             expire and can
                   members.                               only be accepted
                                                          by the intended
                                                          account.

  WS-003           Workspace roles                     P0 API authorises
                   control access.                        every workspace
                                                          resource
                                                          request; UI
                                                          hiding alone is
                                                          insufficient.

  WS-004           Users can switch                    P0 Data displayed
                   between                                and actions
                   authorised                             performed are
                   workspaces.                            scoped to the
                                                          selected
                                                          workspace.
  ------------------------------------------------------------------------

Suggested MVP roles: Owner, Admin, Member, Viewer. Permissions must be
explicit and centrally enforced.

### 8.2 Application and APK management

  -------------------------------------------------------------------------
  ID               Requirement                   Priority Acceptance
                                                          criteria
  ---------------- ---------------- --------------------- -----------------
  APP-001          User can                            P0 Name, package
                   register an                            identifier,
                   Android                                description, and
                   application.                           workspace are
                                                          saved.

  APP-002          User can upload                     P0 Upload accepts
                   an APK.                                only permitted
                                                          APK artefacts and
                                                          enforces size
                                                          limits.

  APP-003          AppGuard                            P0 Package name,
                   validates APK                          version, SDK
                   metadata.                              metadata where
                                                          available, and
                                                          file hash are
                                                          recorded.

  APP-004          AppGuard stores                     P0 No public object
                   uploaded APKs                          URL or
                   privately.                             unauthorised
                                                          cross-workspace
                                                          access is
                                                          possible.

  APP-005          User can view                       P0 Each uploaded
                   application                            version is linked
                   versions and                           to the correct
                   scan history.                          application and
                                                          scan.

  APP-006          User can delete                     P1 Deletion is
                   an application                         authorised,
                   or artefact                            audited, and
                   subject to                             applied to
                   retention rules.                       derived data
                                                          according to
                                                          documented
                                                          policy.
  -------------------------------------------------------------------------

### 8.3 Scan orchestration and analysis

  --------------------------------------------------------------------------
  ID               Requirement                   Priority Acceptance
                                                          criteria
  ---------------- ---------------- --------------------- ------------------
  SCAN-001         User can start                      P0 A scan record is
                   an APK static                          created and queued
                   scan.                                  once.

  SCAN-002         Scan status is                      P0 Status supports
                   visible.                               queued,
                                                          validating,
                                                          running,
                                                          processing,
                                                          completed,
                                                          partial, failed,
                                                          and cancelled
                                                          where supported.

  SCAN-003         Scanner                             P0 APK analysis runs
                   execution occurs                       in an isolated
                   outside the                            worker
                   public API                             environment.
                   process.                               

  SCAN-004         Scanner output                      P0 Tool name,
                   is retained with                       version, execution
                   provenance.                            time,
                                                          configuration, and
                                                          raw-output
                                                          reference are
                                                          recorded.

  SCAN-005         Failed jobs can                     P0 Retries are
                   be retried                             bounded and do not
                   safely.                                create duplicate
                                                          findings or
                                                          billing events.

  SCAN-006         User can view                       P0 Completed,
                   scan coverage                          skipped,
                   and limitations.                       unsupported, and
                                                          failed checks are
                                                          distinguishable.

  SCAN-007         User can cancel                     P1 Cancellation state
                   a queued or                            is accurate and
                   eligible running                       worker resources
                   scan.                                  are cleaned up.
  --------------------------------------------------------------------------

Initial engine: MobSF for Android static analysis, with internal
adapters for additional checks where justified. AppGuard must not assume
that every MobSF result is a confirmed vulnerability.

### 8.4 Findings and evidence

  ------------------------------------------------------------------------
  ID               Requirement                   Priority Acceptance
                                                          criteria
  ---------------- ---------------- --------------------- ----------------
  FIND-001         AppGuard                            P0 Findings use a
                   normalises                             stable internal
                   scanner output.                        schema while
                                                          retaining source
                                                          data.

  FIND-002         Findings are                        P0 A user can
                   grouped by                             inspect both
                   application and                        persistent
                   scan.                                  findings and
                                                          individual scan
                                                          occurrences.

  FIND-003         Each finding has                    P0 Severity uses a
                   a severity.                            documented scale
                                                          and can be
                                                          unknown or not
                                                          assessed.

  FIND-004         Each finding has                    P0 Confidence is
                   a confidence                           independent of
                   value.                                 severity.

  FIND-005         Each finding has                    P0 Evidence grade
                   an evidence                            describes what
                   grade.                                 was observed,
                                                          not how severe
                                                          it is.

  FIND-006         Each finding                        P0 Source engine,
                   displays source                        rule/check,
                   provenance.                            version, and
                                                          relevant
                                                          evidence
                                                          reference are
                                                          available.

  FIND-007         User can mark a                     P1 A reason and
                   finding as false                       actor are
                   positive or                            recorded;
                   accepted risk.                         original scanner
                                                          evidence remains
                                                          preserved.

  FIND-008         User can filter                     P0 Filters include
                   and search                             severity,
                   findings.                              status,
                                                          category,
                                                          confidence, and
                                                          application.

  FIND-009         Duplicate                           P0 Matching uses
                   findings are                           stable
                   deduplicated                           fingerprints and
                   carefully.                             does not merge
                                                          unrelated
                                                          occurrences.
  ------------------------------------------------------------------------

#### Evidence and classification model

AppGuard must use a three-stage evidence ledger:

1.  **Candidate warning:** a scanner or rule identifies a possible
    weakness.
2.  **Observed or reproducible behaviour:** the behaviour is supported
    by artefact, request/response, runtime, or other reproducible
    evidence under stated conditions.
3.  **Evaluated remediation:** a controlled retest assesses whether the
    same issue remains after a change.

A finding should never be promoted to a stronger evidence state without
supporting evidence and a recorded reason.

Suggested evidence grades:

-   `INDICATOR`: static or heuristic indicator only.
-   `OBSERVED`: relevant behaviour or configuration was observed.
-   `REPRODUCED`: the issue was reproduced under recorded test
    conditions.
-   `NOT_ASSESSED`: evidence is insufficient or the check was not
    performed.

These are product workflow labels, not a validated scientific scale.

Suggested confidence values: `LOW`, `MEDIUM`, `HIGH`, `UNKNOWN`.

Suggested severity values: `CRITICAL`, `HIGH`, `MEDIUM`, `LOW`, `INFO`,
`UNKNOWN`, `NOT_ASSESSED`.

Suggested finding status: `OPEN`, `IN_REVIEW`, `IN_PROGRESS`,
`RESOLVED_PENDING_VERIFICATION`, `VERIFIED_FIXED`, `ACCEPTED_RISK`,
`FALSE_POSITIVE`, `REOPENED`.

Severity must not be automatically inferred from confidence. The UI
should explain each dimension.

### 8.5 Security taxonomy

The research codebook separates security weaknesses, privacy practices,
and malicious functionality. AppGuard must preserve these distinctions
rather than label all observations as vulnerabilities.

Initial taxonomy families:

  -----------------------------------------------------------------------
  Family            Code              Category          Examples / scope
  ----------------- ----------------- ----------------- -----------------
  Security weakness W01               Network and       TLS
                                      transport         configuration,
                                      security          certificate
                                                        validation,
                                                        cleartext
                                                        transport
                                                        indicators

  Security weakness W02               Insecure data     Sensitive local
                                      storage           data, backups,
                                                        recoverable
                                                        artefacts

  Security weakness W03               Cryptographic     Weak or
                                      misuse            inappropriate
                                                        cryptographic
                                                        implementation
                                                        indicators

  Security weakness W04               Authentication    Credential
                                      and session       handling,
                                      management        token/session
                                                        weaknesses

  Security weakness W05               Authorisation and Improper access
                                      access control    boundaries,
                                                        exposed
                                                        components or
                                                        resources

  Security weakness W06               Input handling    Untrusted input,
                                      and injection     unsafe WebView or
                                                        IPC handling,
                                                        injection
                                                        indicators

  Security weakness W07               Platform          Intents, exported
                                      integration       components, deep
                                                        links, inter-app
                                                        communication

  Security weakness W08               Dependency and    Vulnerable or
                                      supply-chain risk outdated
                                                        dependencies
                                                        where evidence is
                                                        available

  Security weakness W09               Application       Signing,
                                      integrity         tampering,
                                                        repackaging,
                                                        integrity
                                                        controls

  Security weakness W10               Other /           Explicitly
                                      cross-cutting     documented issues
                                      weakness          that do not fit
                                                        another category

  Privacy practice  P01               Excessive         Unnecessary
                                      collection or     permissions or
                                      access            data collection
                                                        indicators

  Privacy practice  P02               Sharing,          Third-party
                                      tracking, or      sharing or
                                      profiling         tracking
                                                        behaviour

  Malicious         M01               Malicious or      Credential theft,
  functionality                       concealed         ransomware,
                                      behaviour         botnet or other
                                                        intentionally
                                                        harmful
                                                        functionality
  -----------------------------------------------------------------------

Important classification rules:

-   A privacy-invasive practice is not automatically a software
    vulnerability.
-   Malicious functionality is not necessarily caused by an exploitable
    vulnerability.
-   An observed network transmission is not automatically proof of an
    exploitable TLS weakness.
-   A rooted-device or trusted-certificate test condition must be
    recorded when relevant.
-   Historical findings must not be represented as current platform
    prevalence without current validation.
-   The taxonomy is an internal coding framework and must not be
    marketed as an externally validated standard.

### 8.6 Remediation workflow

  ------------------------------------------------------------------------
  ID               Requirement                   Priority Acceptance
                                                          criteria
  ---------------- ---------------- --------------------- ----------------
  REM-001          User can add                        P0 Notes are linked
                   remediation                            to a finding and
                   notes.                                 timestamped.

  REM-002          User can update                     P0 Valid
                   finding workflow                       transitions are
                   status.                                enforced and
                                                          audited.

  REM-003          Team plans can                      P1 Only authorised
                   assign findings                        roles can
                   to members.                            assign; owner is
                                                          visible.

  REM-004          User can record                     P1 Remediation
                   a proposed fix.                        advice and
                                                          user-entered
                                                          implementation
                                                          notes remain
                                                          distinct.

  REM-005          User can view                       P0 Status changes,
                   finding history.                       comments,
                                                          assignments, and
                                                          verification
                                                          events are
                                                          ordered and
                                                          attributable.
  ------------------------------------------------------------------------

### 8.7 Retesting and version comparison

  ------------------------------------------------------------------------
  ID               Requirement                   Priority Acceptance
                                                          criteria
  ---------------- ---------------- --------------------- ----------------
  VERIFY-001       User can scan a                     P0 New scan is
                   later APK                              linked to the
                   version.                               same
                                                          application.

  VERIFY-002       AppGuard                            P0 New, persistent,
                   compares                               disappeared, and
                   findings across                        changed findings
                   scans.                                 are identified.

  VERIFY-003       User can record                     P0 Outcome supports
                   a verification                         verified fixed,
                   outcome.                               unresolved,
                                                          regressed, and
                                                          inconclusive.

  VERIFY-004       Verification                        P0 Engine version,
                   includes                               scan profile,
                   test-condition                         and relevant
                   context.                               configuration
                                                          are visible.

  VERIFY-005       A disappeared                       P0 System uses
                   finding is not                         pending
                   automatically                          verification or
                   marked fixed.                          inconclusive
                                                          until the
                                                          verification
                                                          rule is
                                                          satisfied.
  ------------------------------------------------------------------------

A static scan comparison can demonstrate that a prior indicator was no
longer detected. It cannot always prove that a vulnerability is no
longer exploitable. AppGuard must communicate that distinction.

### 8.8 Reports and exports

  ----------------------------------------------------------------------------
  ID               Requirement                       Priority Acceptance
                                                              criteria
  ---------------- -------------------- --------------------- ----------------
  REP-001          User can generate a                     P0 Report includes
                   PDF report.                                scope, scan
                                                              date, app
                                                              version, tools,
                                                              summary,
                                                              findings, and
                                                              limitations.

  REP-002          User can export                         P1 Export respects
                   findings as CSV.                           workspace
                                                              permissions and
                                                              active filters.

  REP-003          Reports distinguish                     P0 Both fields are
                   evidence from                              displayed
                   severity.                                  separately.

  REP-004          Reports include scan                    P0 Report does not
                   coverage and skipped                       imply checks
                   checks.                                    were performed
                                                              when they were
                                                              not.

  REP-005          Report downloads are                    P0 Download URLs
                   access-controlled.                         are short-lived
                                                              or otherwise
                                                              protected.
  ----------------------------------------------------------------------------

### 8.9 Notifications and audit

-   Notify users when a scan completes, fails, or requires action.
-   Avoid sending sensitive evidence or raw artefacts in email
    notifications.
-   Record security-relevant events, including sign-in changes,
    workspace membership changes, uploads, scan starts, report
    downloads, finding status changes, and deletion actions.
-   Audit records must identify actor, workspace, action, target
    resource, timestamp, and relevant metadata.
-   Audit records must not store secrets, full authentication tokens, or
    unnecessary sensitive payloads.

------------------------------------------------------------------------

## 9. Functional requirements --- Phase 2 web application scanning

Web scanning is a planned product module, not part of the Android MVP.
It must be introduced only after the safety requirements in this section
are implemented.

### 9.1 Supported target types

Initial supported targets:

-   Publicly reachable websites.
-   Web applications with user-authorised access.
-   Staging environments explicitly authorised by the owner.

Potential later support:

-   Authenticated application workflows.
-   JavaScript-heavy single-page applications.
-   Multi-origin applications with explicitly approved hostnames.
-   CI-triggered scans.

Unsupported or prohibited targets:

-   Targets the user does not own or have written authorisation to test.
-   Third-party websites entered without ownership verification.
-   Internal network targets, cloud metadata endpoints, localhost, and
    private address ranges.
-   Domains or hosts outside the approved scope.
-   Targets whose scan would violate applicable law, contract, or
    service terms.

### 9.2 Ownership and authorisation

Before a web scan can start, the user must:

1.  Add a target origin.
2.  Verify control through an approved DNS TXT, HTTP file, or equivalent
    challenge.
3.  Confirm they own the target or have explicit permission to test it.
4.  Define in-scope hosts and paths.
5.  Define excluded paths and scan limits.
6.  Review the scan profile and agree to the testing policy.

For agency or consultant use, the workspace should retain an
authorisation record, including the customer or asset owner, scope,
expiry date, and evidence reference. AppGuard should not expose private
authorisation documents to unauthorised workspace members.

### 9.3 Scope enforcement and network safety

The web scanning engine MUST:

-   Enforce exact allowlisted origins and hostnames.
-   Revalidate DNS and resolved IP addresses at connection time.
-   Block loopback, link-local, private, reserved, and cloud metadata IP
    ranges.
-   Prevent DNS rebinding and redirect-based scope escape.
-   Recheck every redirect destination against scope.
-   Restrict ports and protocols to an approved list.
-   Apply strict request, concurrency, duration, response-size, and
    crawl-depth limits.
-   Use egress controls so workers cannot reach internal infrastructure.
-   Prevent user-controlled headers, cookies, or URL inputs from
    escaping the approved target.
-   Keep scanner workers isolated from the control plane, database, and
    secrets.
-   Rate-limit requests and respect configured safe request profiles.
-   Stop when the target becomes unstable or safety thresholds are
    reached.
-   Log scope decisions and blocked requests.

### 9.4 Web scan profiles

  -----------------------------------------------------------------------
  Profile                 Behaviour               Availability
  ----------------------- ----------------------- -----------------------
  Passive                 Observe responses and   First web beta
                          configuration without   
                          sending attack payloads 

  Safe active             Run bounded,            Later web beta after
                          non-destructive checks  safety validation
                          against explicitly      
                          authorised targets      

  Authenticated           Use user-provided test  Later phase
                          credentials or a        
                          supported session setup 

  Deep assessment         Extended checks         Not in initial web
                          requiring security      release
                          review and explicit     
                          approval                
  -----------------------------------------------------------------------

No profile may perform denial-of-service testing, destructive actions,
unrestricted brute force, or uncontrolled data modification.

### 9.5 Initial web checks

The first web release should prioritise safe, explainable checks such
as:

-   HTTPS availability and redirect behaviour.
-   HSTS and security-header configuration.
-   Cookie attributes such as `Secure`, `HttpOnly`, and `SameSite`.
-   Mixed-content indicators.
-   Exposed server or framework information where relevant.
-   Publicly exposed sensitive files or directory listings, using
    bounded checks.
-   Insecure cross-origin resource sharing (CORS) configuration
    indicators.
-   TLS configuration indicators.
-   Common passive misconfiguration indicators.
-   Dependency or client-side library version indicators where reliably
    identifiable.

Safe active checks may later include carefully controlled tests for
common classes such as reflected or stored XSS and SQL injection, but
only with explicit authorisation, non-destructive payload design, and
clear test-condition recording. Detection must not be represented as
proof unless the evidence supports it.

### 9.6 Web scan coverage

Every web scan must show:

-   Starting URL and approved scope.
-   Hosts and paths included.
-   Excluded paths.
-   URLs discovered, visited, skipped, and failed.
-   Authentication state and whether authentication succeeded.
-   Crawl depth and request limits.
-   Scanner profile and engine version.
-   Checks completed, skipped, unsupported, and failed.
-   Reasons for incomplete coverage.

A scan must not display "100% secure" or imply full application
coverage. A successful scan means only that the configured checks
completed under the recorded conditions.

### 9.7 Web findings evidence

Where safe and appropriate, evidence may include:

-   Request method and URL.
-   Sanitised request headers.
-   Sanitised response status and headers.
-   Redacted response excerpts.
-   Check identifier and scanner version.
-   Reproduction conditions.
-   Evidence grade and confidence.
-   Scope and authentication context.

Secrets, session cookies, access tokens, personal data, and full
sensitive response bodies must be redacted or excluded by default.

------------------------------------------------------------------------

## 10. Functional requirements --- Phase 3 API security

API security is a separate product module after web scanning is
validated.

Potential capabilities:

-   Import OpenAPI specifications.
-   Register REST and GraphQL endpoints.
-   Define authentication and role context.
-   Validate schema and input handling.
-   Identify exposed or undocumented endpoints.
-   Review authentication and authorisation weaknesses.
-   Check object-level access control using safe, controlled test
    identities.
-   Identify rate-limit and security-header misconfigurations.
-   Compare API versions and specifications.
-   Produce endpoint-level evidence and reports.

API scans must require target ownership/authorisation and explicit
endpoint scope. Tests involving account data or object-level access must
use test accounts and synthetic records. AppGuard must not access or
modify real users' data as part of automated checks.

------------------------------------------------------------------------

## 11. Dashboard and user experience requirements

### 11.1 Main navigation

Recommended primary navigation:

-   Overview
-   Applications
-   Web Targets (hidden until Phase 2 is enabled)
-   API Targets (hidden until Phase 3 is enabled)
-   Scans
-   Findings
-   Reports
-   Team / Workspace
-   Settings

Do not show unavailable modules as if they are already usable. A roadmap
or waitlist page may explain planned capabilities separately.

### 11.2 Overview dashboard

The dashboard should answer:

-   What assets are being monitored?
-   Which scans are running or need attention?
-   What are the highest-priority findings?
-   Which findings are awaiting remediation?
-   Which fixes need verification?
-   What changed since the previous scan?

Suggested widgets:

-   Registered applications.
-   Recent scans and scan status.
-   Findings by severity.
-   Findings by workflow status.
-   New and recurring findings.
-   Remediation progress.
-   Recent activity.
-   Usage allowance.

Avoid vanity security scores unless the scoring methodology is
transparent and validated. A simple count and trend view is preferable
to a misleading single "security score."

### 11.3 Findings list

The findings list should support:

-   Search by title, package, category, or identifier.
-   Filters for severity, evidence grade, confidence, status, and asset.
-   Sorting by severity, recency, and status.
-   Clear distinction between finding identity and scan occurrence.
-   Empty, loading, partial, and error states.
-   Responsive use on mobile and desktop.

### 11.4 Finding detail

The detail view should contain:

1.  Title and concise explanation.
2.  Affected asset and version.
3.  Category and taxonomy code.
4.  Severity.
5.  Confidence.
6.  Evidence grade.
7.  Source scanner and rule.
8.  Evidence and test conditions.
9.  Potential impact.
10. Recommended remediation.
11. Current workflow status and owner.
12. Historical occurrences and retest results.
13. Limitations and links to relevant technical references.

### 11.5 Accessibility and usability

-   Use semantic headings, labels, and controls.
-   Ensure keyboard navigation and visible focus states.
-   Do not use colour as the only indicator of severity or status.
-   Provide accessible contrast and readable typography.
-   Explain technical terms with concise help text.
-   Preserve user-entered notes during recoverable errors.
-   Show progress and meaningful failure messages for long-running
    scans.

------------------------------------------------------------------------

## 12. Data and domain requirements

The implementation must follow `DATABASE.md` and `API.md` as the
detailed technical contracts. At product level, the following entities
are required:

  Entity              Purpose
  ------------------- --------------------------------------------------
  User                Account identity and authentication profile
  Workspace           Tenant and resource boundary
  WorkspaceMember     Membership and role
  Application         Registered Android application
  AppVersion          Uploaded APK and metadata
  WebTarget           Verified web application target; Phase 2
  ApiTarget           Registered API target and specification; Phase 3
  Scan                Scan execution and status
  ScanProfile         Configuration and permitted checks
  ScanEngine          Tool identity and version
  ScanCoverage        Checks and target areas attempted/completed
  Finding             Persistent security issue identity
  FindingOccurrence   Observation in a particular scan
  Evidence            Evidence record and provenance
  Remediation         Notes, assignment, and progress
  Verification        Retest outcome and conditions
  Report              Generated report metadata and access policy
  AuditEvent          Security-relevant activity
  UsageEvent          Metered scans and plan consumption

Important modelling rules:

-   Every tenant-owned record must be associated with a workspace.
-   Enforce workspace authorisation at the API and data-access layers.
-   Preserve raw scanner output separately from normalised findings.
-   A finding can have multiple occurrences across scans.
-   A finding may be observed again after a prior resolution.
-   Verification is a separate record, not merely a status toggle.
-   Evidence must reference its source and collection context.
-   Asset types should be explicit and validated.
-   Store file hashes and metadata, not only original filenames.
-   Do not put large APKs or raw scan files directly in PostgreSQL.

------------------------------------------------------------------------

## 13. Non-functional requirements

### 13.1 Security

-   Enforce tenant isolation on every request and background job.
-   Use secure authentication and session handling.
-   Encrypt data in transit and at rest.
-   Store secrets in a managed secret store.
-   Validate and constrain uploads.
-   Treat all uploaded files and scanner output as untrusted.
-   Run analysis in isolated, least-privilege workers.
-   Prevent worker access to production credentials and internal
    control-plane services.
-   Apply rate limits, quotas, and resource ceilings.
-   Use short-lived, authorised download links.
-   Maintain audit trails for security-relevant operations.
-   Perform dependency, container, and application security checks in
    CI.
-   Define backup, recovery, and incident-response procedures.

### 13.2 Performance

Initial targets are product objectives and must be validated against
real workloads:

-   Normal dashboard/API reads should generally complete within 500 ms
    at the 95th percentile, excluding large report generation and
    external dependencies.
-   Scan submission should return promptly after validating the request
    and enqueueing the job.
-   Scan progress should update without requiring continuous full-page
    reloads.
-   Large artefacts should upload directly to private object storage
    using controlled upload sessions where practical.
-   Worker capacity must be independently scalable from the API.

Scan duration depends on APK size, scanner behaviour, and resource
limits. Do not promise a fixed completion time until benchmarked.

### 13.3 Reliability

-   Queue jobs must be durable.
-   Workers must be restartable and jobs idempotent.
-   Retry policies must be bounded.
-   Partial and failed scans must remain distinguishable from completed
    scans.
-   Scanner outages must not corrupt existing findings.
-   Reports must be reproducible from retained scan and evidence records
    where retention permits.
-   Backups must be tested through restore exercises.

### 13.4 Scalability

-   Use a modular monolith for the application backend.
-   Run scan workers as separate processes or containers.
-   Scale workers independently by scan type.
-   Use stable scanner adapter contracts.
-   Introduce additional services only when workload or isolation
    requirements justify them.

### 13.5 Privacy and data handling

-   Collect only data required to deliver the product.
-   Explain uploaded artefact and scan-result retention.
-   Allow workspace owners to manage deletion subject to legal and
    operational retention requirements.
-   Redact credentials and sensitive content from evidence.
-   Do not use customer APKs, scan data, or reports to train models
    without explicit consent and a clear policy.
-   Do not expose customer artefacts in public URLs.
-   Document subprocessors and data-processing responsibilities.

------------------------------------------------------------------------

## 14. Proposed technology baseline

This is a product-aligned starting point. Detailed implementation
decisions belong in `ARCHITECTURE.md`.

  -----------------------------------------------------------------------
  Layer                   Proposed technology     Responsibility
  ----------------------- ----------------------- -----------------------
  Web frontend            Next.js + TypeScript    Dashboard and user
                                                  workflows

  UI                      Tailwind CSS +          Consistent responsive
                          accessible component    interface
                          system                  

  Backend                 NestJS REST API         Product domain, auth,
                                                  orchestration

  Database                PostgreSQL              Product and workflow
                                                  records

  ORM                     Prisma                  Typed data access and
                                                  migrations

  Queue                   Redis + BullMQ          Asynchronous scan jobs

  Object storage          Private S3-compatible   APKs, raw outputs,
                          storage                 reports

  Android scanner         MobSF adapter           Initial APK static
                                                  analysis

  Web scanner             OWASP ZAP adapter,      Authorised web
                          Phase 2                 assessment

  Dependency intelligence OSV.dev where           Dependency risk context
                          applicable              

  API contract            OpenAPI                 Documented API

  Validation              Server-side schema      Input and contract
                          validation              safety

  Testing                 Unit, integration, and  Quality assurance
                          Playwright E2E          

  Local environment       Docker Compose          Reproducible
                                                  development

  Deployment              Container-based         API, workers, queue,
                          deployment              database, storage
  -----------------------------------------------------------------------

The use of an open-source scanner does not transfer its results into
AppGuard as confirmed vulnerabilities. AppGuard is responsible for
normalisation, evidence context, accurate presentation, and safe
orchestration.

------------------------------------------------------------------------

## 15. Pricing and packaging hypotheses

Pricing is not yet validated. The existing pricing strategy should be
treated as a research hypothesis rather than a final commercial
commitment.

Suggested packaging:

  -----------------------------------------------------------------------
  Plan                    Target                  Product limits and
                                                  value
  ----------------------- ----------------------- -----------------------
  Free                    Students and individual One application,
                          developers              limited monthly scans,
                                                  basic findings and
                                                  report

  Developer               Independent developers  More application slots
                                                  and scans, full
                                                  evidence, retesting,
                                                  history

  Team                    Agencies and startup    Multiple assets,
                          teams                   members, assignments,
                                                  collaboration, exports,
                                                  audit history

  Enterprise              Larger organisations    Negotiated usage,
                                                  governance, retention,
                                                  support, and
                                                  integrations when
                                                  available
  -----------------------------------------------------------------------

Potential initial price hypotheses from the pricing strategy:

-   Developer: ₦15,000--₦30,000/month.
-   Team: ₦60,000--₦150,000/month.
-   Enterprise: custom.

Do not charge for a web or API module before it is released and its
usage economics are understood. Make plan allowances visible before
scans start. Do not hide essential evidence solely to force an upgrade.

------------------------------------------------------------------------

## 16. Product analytics and success metrics

### 16.1 Activation

-   Account registration completion rate.
-   Workspace creation rate.
-   Application registration rate.
-   APK upload success rate.
-   First-scan completion rate.
-   Percentage of users who open a finding after a scan.

**Primary activation definition:** A user registers an application,
completes a scan, and reviews the scan summary or a finding.

### 16.2 Engagement and retention

-   Weekly active developers.
-   Scans per active application.
-   Repeat scans per workspace.
-   Percentage of users who revisit findings.
-   Retest completion rate.
-   Time between finding creation and remediation activity.
-   Percentage of users who complete a remediation-verification cycle.

### 16.3 Product quality

-   Scan job success rate.
-   Worker failure rate.
-   Median and 95th percentile scan duration by artefact size.
-   Upload failure rate.
-   Duplicate finding rate.
-   False-positive feedback rate.
-   Percentage of findings with complete provenance.
-   Percentage of scans with explicit coverage records.
-   Report generation success rate.

### 16.4 Business outcomes

-   Free-to-paid conversion.
-   Trial-to-paid conversion.
-   Paid workspace retention.
-   Revenue per workspace.
-   Cost per scan by engine and plan.
-   Support requests per active workspace.
-   Pilot-to-paid conversion.

### 16.5 Web-specific metrics

When Phase 2 launches:

-   Ownership verification completion rate.
-   Scan scope rejection rate.
-   Crawl completion and coverage.
-   URLs discovered versus visited.
-   Authenticated scan success rate.
-   Requests per scan and safety-limit triggers.
-   Findings confirmed, dismissed, and inconclusive after review.
-   Retest completion rate.

Do not optimise for the raw number of findings. More alerts do not
necessarily mean better security.

------------------------------------------------------------------------

## 17. MVP acceptance criteria

The MVP is ready for controlled release only when all P0 criteria below
pass.

### User and workspace

-   [ ] A user can register, verify, sign in, and recover access.
-   [ ] A user can create and access a workspace.
-   [ ] Workspace resources are isolated and server-authorised.
-   [ ] Role permissions are tested.

### APK workflow

-   [ ] A user can register an Android application.
-   [ ] A user can upload a valid APK.
-   [ ] Invalid or oversized files are rejected safely.
-   [ ] APKs are stored privately.
-   [ ] A scan can be queued and processed by an isolated worker.
-   [ ] Scan status is visible and accurate.
-   [ ] Scanner output and provenance are retained.
-   [ ] Failed and partial scans are represented correctly.

### Findings and workflow

-   [ ] Findings are normalised into the internal schema.
-   [ ] Severity, confidence, and evidence grade are separate.
-   [ ] Findings show evidence and scanner provenance.
-   [ ] Findings can be filtered and searched.
-   [ ] Users can record remediation notes and status changes.
-   [ ] New APK versions can be scanned and compared.
-   [ ] A disappeared alert is not automatically labelled verified
    fixed.
-   [ ] Verification history is visible.

### Reports and operations

-   [ ] PDF reports include scope, findings, coverage, and limitations.
-   [ ] Report downloads are access-controlled.
-   [ ] Audit events are generated for sensitive actions.
-   [ ] Queue retry and worker recovery behaviour is tested.
-   [ ] Backup and restore procedures are documented and exercised.
-   [ ] Monitoring and alerting cover API, queue, worker, storage, and
    database health.

### Security release gates

-   [ ] No APK analysis occurs in the public API process.
-   [ ] Workers run with least privilege and resource limits.
-   [ ] Upload validation and malware/untrusted-file handling are
    tested.
-   [ ] Tenant isolation tests pass.
-   [ ] Secrets are not present in source control or logs.
-   [ ] Security review covers the upload, queue, worker, evidence, and
    report paths.
-   [ ] User-facing claims accurately describe scan capabilities and
    limitations.

------------------------------------------------------------------------

## 18. Roadmap and implementation sequence

The following is a sequencing proposal, not a fixed delivery promise.
Actual duration depends on team size, scanner integration complexity,
and test results.

### Stage 0 --- Product and technical foundations

-   Confirm scope and acceptance criteria.
-   Establish repository, environments, CI, and coding standards.
-   Implement authentication and workspace tenancy.
-   Implement database migrations and audit foundations.
-   Establish object storage and upload policy.
-   Define scanner adapter and finding schemas.

**Exit criteria:** A user can securely create a workspace and register
an application.

### Stage 1 --- Android scanning MVP

-   Implement APK upload and validation.
-   Integrate MobSF through an isolated worker.
-   Implement job orchestration and status updates.
-   Preserve raw output and tool provenance.
-   Normalise findings and taxonomy.
-   Implement evidence, severity, confidence, and coverage presentation.

**Exit criteria:** A user can upload an authorised APK and review a
completed scan with understandable findings.

### Stage 2 --- Remediation, verification, and reports

-   Implement finding status and remediation notes.
-   Implement application version history.
-   Implement scan comparison and verification records.
-   Generate PDF reports.
-   Add notifications, audit history, and usage metering.
-   Conduct security and usability testing.

**Exit criteria:** A user can follow a finding from initial scan through
remediation and retest.

### Stage 3 --- Controlled MVP release

-   Recruit independent developers and design partners.
-   Use authorised test APKs and deliberately vulnerable training apps.
-   Measure scan quality, false positives, activation, and retention.
-   Collect feedback on evidence clarity and remediation usefulness.
-   Fix reliability and usability issues before increasing usage.

**Exit criteria:** The core workflow is reliable and users can explain
the value they receive.

### Stage 4 --- Web application scanning discovery and safety foundation

-   Interview web developers and agencies.
-   Validate demand and target use cases.
-   Design target ownership verification.
-   Implement scope model and egress isolation.
-   Build safe passive scan profiles.
-   Integrate OWASP ZAP behind a dedicated adapter.
-   Test redirect, DNS rebinding, private IP, and scope-escape
    protections.

**Exit criteria:** AppGuard can safely run passive scans against
verified, explicitly scoped targets.

### Stage 5 --- Web scanning beta

-   Add web target management.
-   Add crawl coverage and scan configuration.
-   Add passive findings and sanitised evidence.
-   Add safe active checks after security review.
-   Add retesting and report support.
-   Recruit authorised beta users and measure false positives and
    coverage.

**Exit criteria:** Web scans are bounded, explainable, and useful
without creating unacceptable target or infrastructure risk.

### Stage 6 --- API security module

-   Validate API security use cases.
-   Add OpenAPI import and endpoint inventory.
-   Add authentication context and test identities.
-   Build safe REST and GraphQL checks.
-   Add endpoint-level findings and verification.
-   Validate with synthetic test environments.

**Exit criteria:** API assessment can run within explicit authorisation
and test-data boundaries.

------------------------------------------------------------------------

## 19. Risks and mitigations

  -----------------------------------------------------------------------
  Risk                    Impact                  Mitigation
  ----------------------- ----------------------- -----------------------
  Scanner false positives Loss of developer trust Evidence grades,
                                                  confidence, provenance,
                                                  review and dismissal
                                                  workflow

  Scanner misses issues   False sense of security Coverage reporting,
                                                  limitations, no
                                                  completeness claims

  APK compromises worker  Infrastructure breach   Isolated, ephemeral,
                                                  least-privilege worker;
                                                  no production secrets

  Tenant data leakage     Severe privacy and      Server-side
                          security impact         authorisation,
                                                  isolation tests,
                                                  private storage

  Unbounded scan resource High cost or service    File limits, quotas,
  use                     outage                  worker limits,
                                                  timeouts, concurrency
                                                  controls

  Web scanner attacks an  Legal and operational   Ownership verification,
  unauthorised target     harm                    explicit authorisation,
                                                  strict scope and egress
                                                  enforcement

  Web scan causes         Customer impact         Passive-first profiles,
  application disruption                          safe rate limits, stop
                                                  conditions, explicit
                                                  active-scan approval

  Evidence contains       Data exposure           Redaction,
  secrets or personal                             minimisation, access
  data                                            control, retention
                                                  policy

  Product scope becomes   Delayed MVP             Release gates and
  too broad                                       separate mobile, web,
                                                  and API modules

  Pricing does not match  Unprofitable usage      Measure cost per scan
  scan costs                                      and validate plan
                                                  limits

  Misleading security     Incorrect decisions     Avoid opaque scores;
  score                                           show findings,
                                                  evidence, and coverage

  Outdated vulnerability  Incorrect advice        Versioned rules, source
  intelligence                                    tracking, periodic
                                                  updates
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 20. Open product decisions

These decisions should be validated during implementation and pilot
discovery:

1.  Maximum APK size for each plan.
2.  Supported Android package metadata and APK variants.
3.  Raw scan-output retention duration.
4.  Default artefact deletion policy.
5.  Whether authenticated web scanning will use browser-session import,
    test credentials, or a dedicated agent.
6.  Which web ownership-verification methods will be supported first.
7.  Whether web scanning will be metered by target, scan, or both.
8.  Which report sections are required by agency customers.
9.  Which finding taxonomy labels should be visible to developers versus
    retained as internal codes.
10. Whether team collaboration is part of the initial paid tier or a
    later release.

Do not block the first Android MVP on decisions that only affect future
web or API scanning.

------------------------------------------------------------------------

## 21. Dependencies and related documents

This PRD defines product behaviour and release scope. The following
documents provide the detailed implementation contracts:

-   `ARCHITECTURE.md` --- system components, boundaries, infrastructure,
    and scanner adapters.
-   `DATABASE.md` --- entities, relations, constraints, and migrations.
-   `SECURITY.md` --- threat model, security controls, worker isolation,
    and operational safeguards.
-   `API.md` --- endpoint contracts, payloads, authentication, and error
    handling.
-   `DASHBOARD_UI.md` --- navigation, screens, states, and interaction
    requirements.
-   `pricing.md` --- packaging and pricing hypotheses.
-   `content marketing.md` --- positioning, audience, messaging, and
    launch content.
-   `research_brief.md` --- evidence-map method, findings, and research
    limitations.
-   `codebook.md` --- mobile security weakness, privacy-practice, and
    malicious-functionality taxonomy.
-   `evidence_map.csv` --- coded study-level evidence records.

Where documents conflict, use this precedence:

1.  Security requirements and legal authorisation constraints.
2.  This PRD for product scope and user-visible behaviour.
3.  Architecture and database documents for technical implementation.
4.  API and UI documents for interface details.
5.  Pricing and marketing documents for commercial presentation.

Any material conflict must be documented and resolved rather than
silently choosing a convenient interpretation.

------------------------------------------------------------------------

## 22. Research basis and interpretation

The product direction is informed by the supplied mobile application
security research materials:

-   The rapid evidence map covers 35 selected primary research/methods
    studies, the focal 2019 overview, and contextual references. It is a
    purposive map, not a systematic review or meta-analysis.
-   The research distinguishes network and transport weaknesses, local
    storage and recoverable artefacts, input handling, WebView and
    inter-application communication, cryptographic misuse, and related
    security domains.
-   The codebook distinguishes security weaknesses from privacy
    practices and malicious functionality. These phenomena must not be
    collapsed into one vulnerability category.
-   The research highlights an important evidence gap: detecting a
    warning is not the same as demonstrating an attack, and removing an
    alert is not the same as evaluating a fix.
-   Study access and methods vary. Some records were coded from
    abstracts or selected full-text sections; the evidence map must not
    be used to claim a pooled vulnerability prevalence or universal
    effectiveness of a mitigation.

Product implications:

1.  Store the original scanner observation and its provenance.
2.  Record test conditions and threat-model assumptions.
3.  Separate indicators from reproduced behaviour.
4.  Track fixes with controlled retesting.
5.  Report uncertainty and coverage honestly.
6.  Avoid using historical results as proof of current platform
    prevalence.
7.  Keep privacy practices and malicious functionality distinguishable
    from exploitable implementation flaws.

The research is a foundation for product hypotheses and taxonomy design,
not proof that AppGuard's scanners will detect every category. Each
detection rule must be validated against representative test cases
before being advertised as supported.

------------------------------------------------------------------------

## 23. Definition of product success

AppGuard is succeeding when developers repeatedly use it to make better
security decisions---not merely when it produces a large number of
alerts.

The product should demonstrate that users can:

1.  Analyse an application they are authorised to test.
2.  Understand what the scanner found and what it did not test.
3.  Distinguish evidence, confidence, and severity.
4.  Prioritise and track remediation.
5.  Retest a later version under recorded conditions.
6.  Communicate the outcome through a trustworthy report.

**North-star product outcome:** The number of findings that move through
an evidence-backed remediation and verification workflow.

This metric should be interpreted alongside scan coverage,
false-positive feedback, and user retention. It must not incentivise
hiding unresolved findings or automatically marking findings as fixed.

**Final product principle:** AppGuard should make security work more
understandable, traceable, and verifiable---not promise perfect
security.
