# AppGuard Security Specification

**Document:** `SECURITY.md`  
**Product:** AppGuard — Mobile Application Security Assurance  
**Status:** Implementation specification  
**Version:** 1.0  
**Scope:** MVP and security foundations for future releases

---

## 1. Purpose

This document defines the security requirements, trust boundaries, threat model, controls, operational procedures, and acceptance criteria for AppGuard.

AppGuard accepts Android application packages (APKs), analyses them using third-party and internal security engines, stores security findings and evidence, and allows teams to manage remediation and verification.

APKs and scanner outputs must be treated as untrusted input. AppGuard must protect:

- AppGuard users, workspaces, and tenant data.
- Uploaded APKs and associated metadata.
- Scanner workers and analysis infrastructure.
- Findings, evidence, reports, and remediation history.
- Authentication credentials, signing keys, storage credentials, and service secrets.
- The availability and integrity of the platform.

Security is a product requirement, not a later hardening task. Security controls must be incorporated into the architecture, implementation, testing, deployment, and operations.

### 1.1 Normative language

The terms **MUST**, **MUST NOT**, **SHOULD**, **SHOULD NOT**, and **MAY** express requirement priority:

- **MUST / MUST NOT:** Mandatory for the stated scope.
- **SHOULD / SHOULD NOT:** Expected unless a documented and approved reason exists.
- **MAY:** Optional or context-dependent.

### 1.2 Security objectives

AppGuard must:

1. Prevent one workspace from accessing another workspace's resources.
2. Prevent uploaded APKs from compromising the API, worker host, storage, or other tenants.
3. Preserve the integrity and provenance of scan results and evidence.
4. Prevent unauthorized changes to findings, remediation records, verification results, and reports.
5. Protect credentials, secrets, and sensitive operational data.
6. Maintain availability through bounded resource use and controlled job execution.
7. Make security-relevant actions traceable through audit records.
8. Communicate uncertainty accurately; never represent an unverified result as a confirmed vulnerability or verified fix.

---

## 2. Scope and assumptions

### 2.1 In scope for the MVP

- User authentication and session management.
- Workspace membership, invitations, and role-based access control.
- Application and app-version management.
- APK upload, validation, storage, and deletion.
- Scan orchestration and isolated scanner workers.
- MobSF and other static-analysis integrations.
- Scanner output ingestion, parsing, normalization, classification, and evidence storage.
- Findings, remediation assignments, comments, and status history.
- Retesting and verification records.
- Report generation and download.
- Audit logging, monitoring, backups, and incident response.

### 2.2 Out of scope for the MVP

The following capabilities require a separate security design before implementation:

- Dynamic testing on physical devices or emulators.
- iOS IPA analysis.
- Runtime instrumentation and interception of app traffic.
- Backend API penetration testing.
- Arbitrary user-supplied scanner plugins or scripts.
- Customer-managed encryption keys.
- Enterprise SSO / SAML / SCIM.
- Automated code changes or AI-generated remediation applied directly to repositories.
- Public sharing of APKs, raw scan output, or evidence.

Do not silently enable an out-of-scope capability through an undocumented feature flag or administrative endpoint.

### 2.3 Architecture assumptions

The MVP uses a modular-monolith application architecture with separate scan workers:

- **Web:** Next.js and TypeScript.
- **API:** NestJS.
- **Database:** PostgreSQL with Prisma.
- **Queue:** Redis and BullMQ.
- **Object storage:** Private S3-compatible storage, such as Cloudflare R2.
- **Static analysis:** MobSF and internal analysis modules.
- **Worker:** Docker-isolated scanner worker.
- **API contract:** OpenAPI / Swagger.

The public API process MUST NOT execute APK analysis. APK analysis MUST run in a separate, constrained worker environment.

---

## 3. Security architecture and trust boundaries

### 3.1 High-level data flow

```text
Browser
  |
  | HTTPS
  v
Next.js Web Application
  |
  | Authenticated API requests
  v
NestJS API
  |-------------------- PostgreSQL
  |-------------------- Private Object Storage
  |-------------------- Redis / BullMQ
                              |
                              | Authenticated job claim
                              v
                       Isolated Scan Worker
                              |
                              | Restricted scanner execution
                              v
                         MobSF / Analysis Tools
                              |
                              | Untrusted scanner output
                              v
                     Output Parser and Normalizer
                              |
                              v
                     Findings / Evidence Storage
```

### 3.2 Trust zones

| Zone | Components | Trust level | Required controls |
|---|---|---|---|
| User device | Browser, downloaded reports | Untrusted | HTTPS, secure sessions, authorization |
| Public application | Web and API ingress | Exposed | Input validation, rate limits, secure headers |
| Application services | API business logic | Trusted but attackable | Least privilege, validation, authorization |
| Data services | PostgreSQL, Redis, object storage | Restricted | Private networking, credentials, encryption |
| Scan execution | Worker containers and scanners | High risk | Isolation, resource limits, restricted network |
| External services | MobSF images, vulnerability feeds, email provider | External | Pinning, validation, minimal credentials |
| Operations | CI/CD, deployment, secrets management | Privileged | MFA, protected environments, audit trail |

### 3.3 Trust-boundary rules

1. Never trust data because it came from an authenticated user.
2. Never trust APK metadata, archive paths, filenames, MIME types, or scanner output.
3. Never trust a workspace ID supplied by the client without checking membership and resource ownership.
4. Never allow scanner output to directly update persistent finding state without validation and normalization.
5. Never expose private object-storage paths or permanent public URLs.
6. Never let the scan worker inherit API, database-owner, or cloud-administrator credentials.
7. Treat all data crossing a service boundary as untrusted until validated.

---

## 4. Threat model

### 4.1 Assets

| Asset | Security property | Example impact if compromised |
|---|---|---|
| User accounts and sessions | Confidentiality and integrity | Account takeover |
| Workspace data | Tenant confidentiality and integrity | Cross-customer data exposure |
| APK artifacts | Confidentiality and integrity | Source/IP exposure or malicious execution |
| Scanner worker | Isolation and availability | Host compromise or lateral movement |
| Findings and evidence | Integrity and provenance | Incorrect security decisions |
| Verification records | Integrity | False claims that vulnerabilities are fixed |
| Reports | Confidentiality and integrity | Leakage or tampering |
| Secrets and credentials | Confidentiality | Service or infrastructure compromise |
| Audit records | Integrity and availability | Loss of accountability |
| Platform capacity | Availability | Denial of service and cost exhaustion |

### 4.2 Threat actors

- Malicious or compromised AppGuard users.
- A user attempting to access another workspace.
- An attacker uploading a crafted or malicious APK.
- An attacker exploiting a scanner or archive parser.
- A compromised third-party scanner image or dependency.
- An attacker abusing public endpoints to exhaust resources.
- A compromised employee, administrator, CI runner, or service credential.
- An attacker attempting to alter findings, reports, or verification history.

### 4.3 Threat scenarios and required mitigations

| Threat | Example | Required mitigation |
|---|---|---|
| Broken tenant isolation | User changes an application ID in a request | Workspace-scoped authorization on every operation |
| Malicious APK | APK exploits a parser or scanner | Disposable isolated worker, no host mounts, strict limits |
| Archive traversal | ZIP entry writes outside extraction directory | Safe extraction, canonical path checks, reject traversal |
| Parser exploit | Malformed scanner JSON triggers unsafe parsing | Schema validation, bounded parsing, process isolation |
| SSRF | APK or scanner causes a request to internal services | Worker egress restrictions and blocked private ranges |
| Resource exhaustion | Huge APK or decompression bomb | Upload limits, archive limits, CPU/memory/time quotas |
| Queue abuse | User submits excessive scans | Per-workspace quotas, concurrency caps, rate limits |
| Credential theft | Secret appears in logs or image layers | Secret manager, log redaction, no build-time secrets |
| Report leakage | Predictable report URL is shared | Authorization before download and short-lived signed URLs |
| Finding tampering | User changes evidence or verification state | RBAC, immutable history, audit logs |
| Dependency compromise | Malicious package enters build | Lockfiles, dependency scanning, provenance checks |
| Supply-chain compromise | Untrusted container image is deployed | Pinned digests, trusted registries, image scanning |
| Stored XSS | Finding title contains HTML/script payload | Contextual output encoding and safe rendering |
| CSRF | Browser session used for unauthorized state change | SameSite cookies, CSRF protection where applicable |
| Brute force | Repeated login attempts | Rate limits, throttling, alerting, MFA for privileged accounts |

### 4.4 Residual risks

Static analysis cannot reliably establish every runtime property. AppGuard must clearly identify:

- What was observed.
- What was inferred from static indicators.
- What remains conditional or unknown.
- Which tests were not performed.
- Whether a finding was manually reviewed.
- Whether retest conditions were equivalent.

The platform MUST NOT claim that an app is secure merely because a scan completed or no findings were returned.

---

## 5. Authentication and session security

### 5.1 Authentication requirements

- Passwords MUST be hashed using Argon2id or another currently approved password-hashing algorithm with a documented work factor.
- Passwords MUST never be stored or logged in plaintext.
- Authentication endpoints MUST use rate limiting and progressive abuse controls.
- Login errors SHOULD avoid revealing whether an email address is registered.
- Password reset tokens MUST be cryptographically random, single-use, short-lived, and stored hashed.
- Password reset MUST invalidate relevant existing sessions or provide an explicit session-revocation option.
- Email verification SHOULD be required before invitations or sensitive workspace actions are accepted.
- Privileged accounts SHOULD support MFA in the MVP; MFA MUST be required for production administrators if supported by the authentication provider.
- Authentication provider configuration and callback URLs MUST be restricted to approved origins.

### 5.2 Session requirements

For cookie-based sessions:

- Cookies MUST use `HttpOnly`, `Secure`, and an appropriate `SameSite` setting.
- Session identifiers MUST be rotated after login and privilege changes.
- Sessions MUST have documented idle and absolute expiration limits.
- Logout MUST invalidate the server-side session or refresh-token chain.
- Refresh tokens MUST be rotated and reuse detection SHOULD be enabled.
- Session tokens MUST NOT be stored in local storage when an HttpOnly cookie approach is available.
- Sensitive actions SHOULD require recent authentication.

For bearer-token authentication:

- Tokens MUST be short-lived.
- Refresh credentials MUST be stored securely.
- Tokens MUST be audience- and issuer-validated.
- Signing keys MUST be managed outside source control and rotated under a documented process.

### 5.3 Account lifecycle

The platform MUST support:

- Account registration and verification.
- Invitation acceptance.
- Account suspension.
- Session revocation.
- Password reset.
- Workspace membership removal.
- Administrative access review.

Removing a user from a workspace MUST revoke that user's access immediately, including access through previously issued application-level sessions or cached authorization data.

---

## 6. Authorization and tenant isolation

### 6.1 Workspace as the tenant boundary

A workspace is the primary tenant boundary. Every application, app version, artifact, scan, finding, evidence record, remediation, verification, report, and relevant audit record MUST be associated with a workspace directly or through a parent resource.

Every resource query and mutation MUST be scoped to a workspace the authenticated user is authorized to access.

### 6.2 Authorization rules

- Authorization MUST be enforced server-side.
- Hiding a button or navigation item is not authorization.
- Client-supplied `workspaceId`, `applicationId`, or resource IDs MUST NOT be trusted without ownership checks.
- Every nested resource lookup MUST validate the full parent-child relationship.
- List endpoints MUST filter by authorized workspace before pagination.
- Search, exports, background jobs, report downloads, and WebSocket/SSE subscriptions MUST apply the same tenant rules.
- Background jobs MUST carry a validated workspace context and re-check resource ownership before processing.
- Object-storage access MUST be authorized through the API or a short-lived signed URL issued after authorization.
- Errors MUST avoid confirming the existence of another tenant's resource.

### 6.3 Roles and permissions

Initial roles:

| Capability | Owner | Admin | Developer |
|---|---:|---:|---:|
| View workspace data | Yes | Yes | Yes |
| Manage workspace settings | Yes | Yes | No |
| Invite and remove members | Yes | Yes, subject to policy | No |
| Manage applications | Yes | Yes | Yes |
| Upload APKs and start scans | Yes | Yes | Yes |
| View findings and evidence | Yes | Yes | Yes |
| Assign remediation | Yes | Yes | Yes |
| Update finding workflow status | Yes | Yes | Yes |
| Record verification | Yes | Yes | Yes |
| Manage billing | Yes | Policy-dependent | No |
| Transfer ownership | Yes | No | No |
| Delete workspace | Yes | No | No |

The permission matrix MUST be implemented as explicit permissions or a centralized policy service. Do not scatter role-name checks throughout controllers.

### 6.4 Database safeguards

- All tenant-owned tables MUST include a `workspaceId` directly or have an unambiguous parent relationship.
- Composite foreign keys or equivalent database/service validation SHOULD ensure that parent and child records belong to the same workspace.
- Unique constraints MUST include workspace scope where uniqueness is tenant-specific.
- Queries MUST use explicit workspace filters.
- PostgreSQL Row-Level Security MAY be added as defence in depth.
- RLS MUST NOT replace application-level authorization.
- Database connections used by the application SHOULD NOT use a superuser or table-owner role that bypasses RLS.
- Automated tests MUST attempt cross-tenant reads, writes, deletes, exports, and downloads.

### 6.5 Cache and queue isolation

Cache keys MUST include tenant and resource identity where relevant. Queue payloads MUST include validated identifiers, not authorization claims that remain trusted indefinitely. Workers MUST re-check that referenced resources still exist and belong to the expected workspace before processing.

---

## 7. Secure APK intake and artifact handling

APK intake is one of the highest-risk areas of AppGuard.

### 7.1 Upload authorization

- Only authenticated workspace members with upload permission may upload an APK.
- Upload authorization MUST be checked before issuing an upload URL.
- Upload URLs MUST be scoped to one object key and one upload operation.
- Upload URLs MUST expire quickly.
- Uploads MUST use private storage.
- Upload completion MUST be confirmed server-side before a scan can start.
- The API MUST enforce per-workspace and global upload quotas.

### 7.2 Upload validation

The server MUST NOT rely on the filename extension or client-supplied `Content-Type`.

Validate:

1. Maximum file size.
2. Expected APK ZIP container structure.
3. File signature and archive readability.
4. Required Android package metadata where applicable.
5. Package name and version metadata extracted from the artifact.
6. Archive entry count and total uncompressed size.
7. Maximum individual entry size.
8. Compression ratio limits.
9. Duplicate or suspicious archive entries.
10. Path traversal attempts and malformed paths.

The exact size and archive limits MUST be configurable and documented. Initial limits should be selected based on expected customer APK sizes and worker capacity, then adjusted using pilot telemetry.

### 7.3 File naming and storage keys

- Generate object keys server-side using non-guessable identifiers.
- Never use the original filename as the storage path.
- Store the original filename only as sanitized display metadata.
- Do not permit user-controlled path segments.
- Keep uploaded APKs in a private bucket/container.
- Do not make the bucket public.
- Do not expose provider credentials to the browser.

### 7.4 Integrity and provenance

For every uploaded APK:

- Calculate SHA-256 server-side.
- Record file size, upload time, uploader, workspace, storage object identifier, and validation result.
- Extract package name, version name, version code, and signing-certificate metadata when available.
- Preserve the original artifact unchanged.
- Record the exact artifact hash used for each scan.
- Associate every scan with the artifact and scanner configuration used.

A filename or package name is not a reliable artifact identity. The cryptographic hash is the primary content-integrity identifier.

### 7.5 Archive extraction

If extraction is required:

- Extract only inside a dedicated temporary directory.
- Resolve and validate every destination path.
- Reject absolute paths, `..` traversal, symlink entries, and paths escaping the extraction root.
- Enforce entry count, size, and nesting limits.
- Avoid following symlinks.
- Use a dedicated unprivileged process.
- Delete temporary files after processing.
- Do not extract directly into a shared or persistent application directory.

### 7.6 Malware handling

AppGuard is not a general malware sandbox in the MVP. It MUST still treat uploaded APKs as potentially malicious.

- Do not install or launch uploaded APKs on the API host.
- Do not execute embedded scripts or binaries.
- Do not automatically forward customer APKs to public malware-analysis services.
- Any future external submission MUST require an explicit product, privacy, and legal review.
- Preserve access controls and audit access to artifacts.

---

## 8. Scanner worker isolation

### 8.1 Mandatory isolation

All APK analysis MUST execute outside the public API process in a dedicated worker environment.

Each scan SHOULD run in a fresh, disposable container or equivalent isolation boundary. Reuse of a long-lived worker process is permitted only where the worker is demonstrably reset between jobs and cannot retain customer data or attacker-controlled state.

### 8.2 Container requirements

Scanner containers MUST:

- Run as a non-root user.
- Use a read-only root filesystem where practical.
- Drop unnecessary Linux capabilities.
- Disable privileged mode.
- Disable host PID, IPC, and network namespaces.
- Avoid Docker socket mounts.
- Avoid host filesystem mounts.
- Use a dedicated temporary working directory.
- Apply CPU, memory, process-count, disk, and execution-time limits.
- Have a bounded temporary-storage quota.
- Be destroyed or reset after each job.
- Use pinned scanner images and dependencies.

Scanner containers MUST NOT:

- Access the host Docker daemon.
- Access cloud metadata endpoints.
- Access the PostgreSQL database directly unless explicitly required by a narrowly scoped design.
- Access Redis directly with broad credentials.
- Access other tenants' artifacts.
- Reach internal services unrelated to the scan.
- Have unrestricted outbound internet access.

### 8.3 Network restrictions

Default worker network policy MUST deny outbound traffic.

If a scanner requires external vulnerability intelligence:

- Prefer a controlled internal service that fetches and caches approved vulnerability data.
- Allow only required destinations and protocols.
- Block loopback, link-local, private, and internal network ranges unless explicitly required.
- Block cloud metadata IPs and service-discovery endpoints.
- Prevent DNS rebinding and redirect-based bypasses.
- Do not allow arbitrary destinations derived from APK content.

The worker MUST NOT make network requests to URLs found in the APK unless a separately reviewed feature explicitly requires it.

### 8.4 Worker credentials

- Worker credentials MUST be short-lived where possible.
- A worker MUST receive access only to the specific artifact and scan job it is assigned.
- Worker credentials MUST NOT grant broad workspace access.
- Worker credentials MUST NOT be embedded in container images.
- Secrets MUST be injected at runtime through a secure mechanism.
- Credentials MUST be revoked or expire after the job.
- Worker-to-API communication MUST be authenticated and encrypted.

### 8.5 Resource limits and job controls

Configure and enforce:

- Maximum APK size.
- Maximum extracted size.
- Maximum archive entries.
- CPU quota.
- Memory limit.
- Process and thread limit.
- Temporary disk quota.
- Scan timeout.
- Per-workspace concurrent scan limit.
- Global concurrent scan limit.
- Queue retention and retry limits.

Retries MUST be bounded. A failed or malicious artifact MUST NOT create an infinite retry loop.

### 8.6 Worker lifecycle

Recommended lifecycle:

1. Receive a job containing a scan ID and narrowly scoped artifact reference.
2. Authenticate the job and validate its state.
3. Retrieve the artifact through an authorized, short-lived mechanism.
4. Verify the artifact hash.
5. Create a clean temporary workspace.
6. Run validation and analysis under enforced limits.
7. Capture scanner output and execution metadata.
8. Validate output against expected schemas.
9. Submit normalized results through an authenticated internal interface.
10. Remove temporary files and terminate the scan environment.
11. Record completion or a bounded, classified failure state.

A worker MUST NOT mark a scan complete merely because a scanner process exited. The output must be validated and persisted successfully.

---

## 9. Scanner integration and output validation

### 9.1 Scanner supply chain

- Use trusted scanner images and package registries.
- Pin production images by digest, not only mutable tags.
- Track MobSF and scanner versions.
- Review release notes and security advisories before upgrades.
- Scan container images and dependencies.
- Generate and retain an SBOM for production images where feasible.
- Do not install unpinned dependencies during production job execution.

### 9.2 Output is untrusted

Scanner output MUST be treated as untrusted, even when produced by an approved scanner.

Before persistence:

- Validate JSON or other output against a strict schema.
- Enforce maximum output size and nesting depth.
- Reject or safely handle unexpected types.
- Normalize strings and enforce field-length limits.
- Prevent HTML and script execution in rendered fields.
- Validate file paths and line numbers.
- Validate severity values against the supported enum.
- Preserve raw output separately with restricted access where retention is required.
- Record scanner name, version, configuration, run ID, and artifact hash.

Malformed output MUST produce a controlled scan failure or partial-result state. It MUST NOT crash the API or corrupt existing findings.

### 9.3 Finding normalization

- Scanner rule IDs MUST be preserved where available.
- Original scanner severity MUST be preserved separately from AppGuard's normalized severity.
- Classification MUST use versioned, deterministic rules where possible.
- Findings that cannot be mapped confidently MUST be classified as `unknown` or `not_assessed`.
- Evidence grade MUST remain distinct from severity, exploitability, and business impact.
- Classification changes MUST be traceable to a taxonomy or rule version.
- A scanner alert MUST NOT automatically become a confirmed vulnerability.

### 9.4 Evidence integrity

Evidence records SHOULD include:

- Source scanner and rule identifier.
- Artifact hash.
- Scan ID and engine run ID.
- Evidence type.
- Evidence grade (E0–E3).
- Collection timestamp.
- Relevant file or component reference.
- Testing conditions.
- Validation status.
- Reviewer identity where manually reviewed.

Raw evidence MUST be access-controlled. Avoid placing secrets, personal data, or full sensitive file contents into ordinary application logs.

---

## 10. Findings, remediation, and verification integrity

### 10.1 Separate concepts

The system MUST keep these dimensions separate:

- Severity.
- Exploitability.
- Evidence grade.
- Validation status.
- Workflow status.
- Business impact.

Do not use one field as a substitute for another.

### 10.2 Workflow authorization

- Only authorized workspace members may update findings.
- Sensitive transitions SHOULD require a reason or comment.
- Verification outcomes MUST record who performed the verification and when.
- Changes to severity, classification, evidence grade, and validation status MUST be auditable.
- Deletion of security history SHOULD be restricted; prefer archival or soft deletion where appropriate.

### 10.3 Verification rules

Supported outcomes:

- `FIXED`
- `STILL_VULNERABLE`
- `INCONCLUSIVE`
- `NOT_RETESTED`

A finding MUST NOT be marked `FIXED` solely because it disappeared from scanner output.

A fixed result SHOULD require:

1. A new artifact/version identity.
2. A completed retest.
3. Recorded scanner and configuration versions.
4. Recorded testing conditions.
5. A meaningful comparison with the original finding.
6. Supporting evidence or reviewer rationale.

If the new scan did not exercise equivalent conditions, the result MUST be `INCONCLUSIVE` or otherwise clearly qualified.

### 10.4 Audit history

Preserve an append-only history of security-significant events, including:

- Finding creation and classification.
- Severity and evidence changes.
- Status changes.
- Assignment changes.
- Remediation comments.
- Verification attempts and outcomes.
- Report generation and downloads where appropriate.
- Artifact deletion and retention actions.
- Membership and role changes.

Audit records MUST identify the actor, workspace, action, target, timestamp, and relevant change metadata. Do not store secrets or unnecessary sensitive content in audit payloads.

---

## 11. API security

### 11.1 General API controls

- All production API traffic MUST use HTTPS.
- Enforce request body and upload size limits.
- Validate all request parameters, query values, headers, and bodies.
- Use DTO/schema validation with explicit allowlists.
- Reject unknown fields for sensitive mutation endpoints where practical.
- Apply rate limits by IP, account, workspace, and operation.
- Use pagination limits and query timeouts.
- Avoid leaking stack traces or internal implementation details.
- Return consistent error structures.
- Set secure CORS policies with explicit trusted origins.
- Use security headers at the web edge.
- Disable production debug endpoints and verbose framework errors.

### 11.2 Endpoint-specific controls

| Endpoint / operation | Required security controls |
|---|---|
| Create application | Workspace membership, input validation, rate limit |
| Upload URL creation | Upload permission, quota check, scoped short-lived URL |
| Upload completion | Verify object ownership, size, hash, and upload state |
| Start scan | Artifact ownership, idempotency, quota and concurrency check |
| Read scan | Workspace authorization |
| List findings | Workspace authorization, bounded pagination |
| Update finding | Permission check, allowed transition, audit event |
| Create remediation | Permission check, validation, audit event |
| Create verification | Permission check, artifact/scan linkage, evidence and conditions |
| Generate report | Workspace authorization, job quota, safe rendering |
| Download report | Authorization before signed URL issuance |

### 11.3 Idempotency and replay protection

- Scan creation and other expensive mutations SHOULD support idempotency keys.
- Idempotency keys MUST be scoped to the user/workspace and operation.
- Repeated requests MUST NOT create duplicate scans or duplicate side effects.
- Signed upload and download URLs MUST expire.
- Sensitive callbacks and webhooks MUST use signature verification, timestamps, and replay protection if introduced.

### 11.4 SSRF protection

Any feature that accepts a URL, including future integrations, MUST:

- Allowlist destinations where possible.
- Reject loopback, private, link-local, multicast, and reserved IP ranges.
- Resolve and validate DNS results.
- Revalidate redirect destinations.
- Restrict protocols to HTTPS unless explicitly justified.
- Apply response-size and timeout limits.
- Avoid forwarding internal credentials.
- Never fetch URLs extracted from APKs by default.

---

## 12. Web application security

### 12.1 XSS and content rendering

Potentially attacker-controlled fields include:

- APK filename.
- Package metadata.
- Scanner finding title and description.
- File paths.
- Evidence text.
- Remediation comments.
- Imported report content.

Requirements:

- Render untrusted content as text by default.
- Use framework contextual escaping.
- Do not use unsafe HTML rendering unless content is sanitized with a maintained allowlist sanitizer.
- Never interpolate untrusted values into script, style, or event-handler contexts.
- Use a restrictive Content Security Policy.
- Validate links and restrict dangerous URL schemes.
- Test stored and reflected XSS in findings, comments, reports, and search results.

### 12.2 CSRF

For cookie-authenticated state-changing endpoints:

- Use `SameSite` cookies.
- Validate Origin/Referer or use anti-CSRF tokens as appropriate.
- Do not allow state-changing GET requests.
- Restrict CORS to known origins.
- Re-authenticate for high-impact actions.

### 12.3 Clickjacking and browser protections

Configure appropriate headers, including:

- `Content-Security-Policy` with `frame-ancestors`.
- `X-Content-Type-Options: nosniff`.
- `Referrer-Policy`.
- `Strict-Transport-Security` in production after HTTPS is correctly configured.
- A restrictive permissions policy where appropriate.

### 12.4 Client-side data

- Do not expose service secrets in browser bundles.
- Do not store APKs, reports, or sensitive evidence in public client caches.
- Avoid persistent storage of access tokens in local storage.
- Clear sensitive client state on logout and workspace switching.
- Prevent browser caching of sensitive responses where appropriate.

---

## 13. Data protection and privacy

### 13.1 Data classification

| Classification | Examples | Handling |
|---|---|---|
| Public | Public product documentation | Approved public distribution |
| Internal | Operational configuration | Authenticated access |
| Confidential | Workspace names, findings, reports | Workspace-scoped access |
| Restricted | APKs, raw scanner output, credentials, security evidence | Private storage, strict access, audit |

### 13.2 Encryption

- Use TLS for data in transit.
- Use provider-managed encryption at rest for database, backups, and object storage.
- Encrypt backups.
- Keep encryption keys and service credentials outside source control.
- Restrict key access to services that require it.
- Define a key-rotation procedure.
- Do not log encryption keys, tokens, passwords, or signed URLs.

### 13.3 Data minimization

- Collect only information required to provide the service.
- Do not collect APK contents beyond the analysis purpose.
- Do not send APKs or customer evidence to external services without explicit approval and clear disclosure.
- Avoid storing unnecessary personal data in scan results.
- Redact credentials and tokens discovered in evidence where possible while preserving sufficient proof for remediation.

### 13.4 Retention and deletion

Define configurable retention periods for:

- Original APK artifacts.
- Temporary extraction data.
- Raw scanner output.
- Normalized findings and evidence.
- Generated reports.
- Audit logs.
- Backups.

Requirements:

- Temporary scan files MUST be deleted after job completion or failure.
- Failed uploads and abandoned multipart uploads MUST be cleaned up.
- Artifact deletion MUST remove or schedule removal of the corresponding object.
- Deletion MUST be auditable.
- Retention policies MUST state how backup copies expire.
- Legal holds, if introduced, MUST be explicit and access-controlled.
- Deleting an APK MUST NOT silently erase required audit history or misrepresent prior scan provenance.

The exact retention durations are a product and legal decision and MUST be documented before production launch.

---

## 14. Secrets and configuration management

### 14.1 Secret handling

Secrets include:

- Database credentials.
- Redis credentials.
- Object-storage keys.
- Authentication signing keys.
- Email provider credentials.
- Internal service tokens.
- Webhook secrets.
- CI/CD deployment credentials.

Requirements:

- Never commit secrets to Git.
- Never place secrets in Dockerfiles, image layers, frontend variables, or checked-in `.env` files.
- Provide a safe `.env.example` containing placeholders only.
- Use a secret manager or deployment platform secret store in production.
- Use different secrets for development, staging, and production.
- Apply least privilege and separate credentials by service.
- Rotate credentials after suspected exposure.
- Redact secrets from logs and error reports.

### 14.2 Configuration validation

At startup, services MUST validate required security configuration and fail safely when critical values are missing or insecure.

Examples:

- Production must not run with development authentication secrets.
- Production must not enable permissive CORS.
- Object storage must not be public.
- Worker mode must not permit privileged containers.
- Database connections must use production credentials and TLS where supported.

---

## 15. Database, queue, and storage security

### 15.1 PostgreSQL

- Use a dedicated application database role with minimum privileges.
- Do not use the database superuser from application services.
- Restrict database network access to approved services.
- Require TLS where supported by the hosting environment.
- Use parameterized queries and Prisma's safe query APIs.
- Avoid raw SQL string concatenation.
- Apply migrations through a controlled deployment process.
- Back up the database and test restoration.
- Monitor failed authentication and unusual query patterns.

### 15.2 Redis and BullMQ

- Redis MUST NOT be publicly exposed.
- Require authentication and private network access.
- Use separate credentials or logical isolation for services where practical.
- Do not store secrets or full APK contents in job payloads.
- Store only identifiers and minimal processing metadata in queue messages.
- Validate all job payloads.
- Set job retention and retry policies.
- Prevent unbounded queue growth.
- Restrict access to queue administration and dashboard interfaces.

### 15.3 Object storage

- Buckets MUST remain private.
- Use server-generated object keys.
- Use short-lived signed URLs.
- Apply least-privilege credentials.
- Separate upload, read, and delete permissions where practical.
- Enforce object-size limits.
- Validate object ownership before issuing signed URLs.
- Avoid public listing.
- Enable versioning or recovery controls where justified.
- Log privileged access and deletion events.

---

## 16. Logging, monitoring, and alerting

### 16.1 Security events to log

- Successful and failed authentication.
- Password reset and session revocation.
- Invitation creation and acceptance.
- Membership and role changes.
- Authorization failures.
- Upload initiation, completion, rejection, and deletion.
- Scan creation, cancellation, completion, timeout, and failure.
- Worker isolation or policy violations.
- Report generation and download.
- Finding classification and verification changes.
- Administrative configuration changes.
- Rate-limit and abuse events.

### 16.2 Logging requirements

- Use structured logs.
- Include correlation ID, actor ID where available, workspace ID, operation, and timestamp.
- Avoid logging passwords, access tokens, secrets, full signed URLs, or unnecessary APK contents.
- Sanitize newline and control characters to prevent log injection.
- Restrict access to logs.
- Protect audit records from ordinary application-user modification.
- Apply retention and deletion policies.

### 16.3 Monitoring and alerts

Alert on:

- Repeated login failures or suspected account takeover.
- Repeated cross-tenant authorization failures.
- Unusual upload volume or scan activity.
- Worker crashes, sandbox violations, or resource-limit events.
- Unexpected worker outbound network attempts.
- Queue growth and excessive retry rates.
- Database or storage permission errors.
- Secret exposure indicators.
- Unusual report download patterns.
- Elevated 5xx rates or service degradation.

Monitoring must not disclose customer data in alert payloads sent to third-party channels.

---

## 17. Secure development and software supply chain

### 17.1 Repository controls

- Protect the production branch.
- Require pull-request review.
- Require automated tests and security checks before merge.
- Restrict who can approve production deployments.
- Require MFA for source-control accounts.
- Use least-privilege repository and CI credentials.
- Prevent secrets from entering commits.

### 17.2 CI/CD checks

The pipeline SHOULD include:

1. Formatting, linting, and type checks.
2. Unit and integration tests.
3. Dependency vulnerability scanning.
4. Secret scanning.
5. Static application security testing.
6. Container image scanning.
7. Infrastructure configuration checks.
8. SBOM generation for release artifacts where practical.
9. Build artifact integrity and provenance checks.

Critical or high-severity findings MUST be reviewed before release. Exceptions MUST be documented with an owner, rationale, compensating controls, and expiry date.

### 17.3 Dependency management

- Commit lockfiles.
- Pin or constrain dependency versions.
- Review dependency changes.
- Prefer maintained packages with a clear security history.
- Remove unused dependencies.
- Monitor advisories.
- Avoid installing packages dynamically in production.
- Rebuild and redeploy promptly when a critical dependency vulnerability affects AppGuard.

### 17.4 Environment separation

Development, staging, and production MUST be separated.

- Production data MUST NOT be copied into development without approved sanitization.
- Staging credentials MUST NOT access production resources.
- Production deployments MUST use protected CI/CD environments.
- Debug tools and test accounts MUST be disabled or tightly restricted in production.

---

## 18. Backup, recovery, and availability

### 18.1 Backup requirements

Back up:

- PostgreSQL data.
- Required configuration and infrastructure definitions.
- Security-relevant metadata.
- Object-storage artifacts according to the agreed retention and recovery policy.

Backups MUST be encrypted and access-controlled.

### 18.2 Recovery testing

- Define recovery point objective (RPO) and recovery time objective (RTO) before production launch.
- Test database restoration.
- Test restoration or recovery of required object-storage data.
- Verify that restored data preserves workspace relationships and artifact hashes.
- Document recovery steps and responsible personnel.

### 18.3 Availability controls

- Enforce scan quotas and concurrency limits.
- Apply request and upload rate limits.
- Bound scanner execution time.
- Bound retries and queue retention.
- Use health checks for API, database, Redis, storage, and workers.
- Fail safely when scanner services are unavailable.
- Do not allow a scanner outage to corrupt or silently discard scan records.

---

## 19. Incident response

### 19.1 Incident categories

Examples include:

- Suspected cross-tenant data exposure.
- Account takeover.
- APK-triggered worker compromise.
- Unauthorized artifact or report access.
- Credential or signing-key exposure.
- Database or object-storage compromise.
- Malicious dependency or container image.
- Destructive data loss or ransomware.
- Significant denial of service.

### 19.2 Response procedure

1. **Detect:** Review alerts, logs, and reports.
2. **Triage:** Identify affected services, tenants, artifacts, and time window.
3. **Contain:** Revoke credentials, disable affected workers, block malicious traffic, or suspend compromised accounts.
4. **Preserve evidence:** Protect relevant logs, hashes, job metadata, and audit records.
5. **Investigate:** Establish root cause and scope without unnecessarily exposing customer data.
6. **Recover:** Patch, rotate credentials, rebuild compromised infrastructure, and restore data if needed.
7. **Communicate:** Notify affected customers and stakeholders according to contractual and legal requirements.
8. **Review:** Document lessons learned and track corrective actions.

### 19.3 Incident records

Each security incident MUST record:

- Incident identifier.
- Discovery time.
- Severity and status.
- Affected systems and workspaces, where known.
- Summary and suspected cause.
- Containment and recovery actions.
- Evidence references.
- Communications and notifications.
- Follow-up actions and owners.

Do not claim that an incident is resolved until containment and recovery have been verified.

---

## 20. Security testing plan

Security testing must cover both the AppGuard platform and the accuracy/integrity of its security-analysis workflow.

### 20.1 Authentication and authorization tests

- Unauthenticated access to protected routes is denied.
- Expired sessions are rejected.
- Revoked sessions cannot continue accessing protected resources.
- Users cannot read or modify another workspace's data.
- Users cannot access another workspace's artifact through a guessed object key.
- Role restrictions are enforced on the server.
- Membership removal takes effect immediately.
- Background jobs reject invalid or mismatched workspace references.

### 20.2 APK and worker tests

Use intentionally malformed and adversarial test artifacts to verify:

- Oversized upload rejection.
- Invalid APK rejection.
- ZIP path traversal rejection.
- Excessive archive entry rejection.
- Decompression bomb limits.
- Malformed manifest handling.
- Scanner timeout handling.
- Memory and CPU limits.
- Worker cleanup after failure.
- No host filesystem access.
- No Docker socket access.
- No access to cloud metadata.
- No unauthorized outbound network access.
- No cross-job or cross-tenant artifact leakage.

Only use test APKs and artifacts that the team is authorized to analyse.

### 20.3 Web and API tests

Test for:

- Stored and reflected XSS.
- CSRF.
- SQL injection.
- SSRF in any URL-accepting feature.
- Broken object-level authorization.
- Mass assignment.
- Path traversal.
- Unsafe file download.
- Rate-limit bypass.
- Replay and duplicate scan creation.
- Information disclosure in errors.
- Insecure CORS and security headers.

### 20.4 Data integrity tests

- Artifact hashes match the uploaded bytes.
- Scan records identify the exact artifact hash.
- Scanner engine version and configuration are preserved.
- Raw and normalized findings remain linked.
- Taxonomy versions are immutable after publication.
- Finding history is retained.
- A missing scanner alert does not automatically produce a fixed verification.
- Inconclusive retests remain inconclusive.
- Reports match the underlying authorized data.

### 20.5 Test environments and fixtures

Use deliberately vulnerable Android applications and approved test artifacts, such as:

- InsecureBankv2: https://github.com/dineshshetty/Android-InsecureBankv2
- DIVA Android: https://github.com/payatu/diva-android
- OWASP Mobile Application Security Testing Guide: https://mas.owasp.org/MASTG/

These are testing resources, not evidence that AppGuard detects every vulnerability category. Record the exact artifact version and hash used in each test.

### 20.6 Release gates

A production release MUST NOT proceed if:

- A critical tenant-isolation test fails.
- A scanner worker can access host or unrelated tenant resources.
- A critical/high AppGuard platform vulnerability is unresolved without an approved exception.
- Secrets are detected in the release artifact or repository.
- Upload validation can be bypassed.
- A report or APK can be downloaded without authorization.
- Security-significant audit events are missing.
- A known data-integrity defect can falsely mark a finding as fixed.

---

## 21. Security acceptance criteria

The MVP is security-ready for a controlled pilot only when all mandatory criteria below are met.

| ID | Requirement | Acceptance evidence |
|---|---|---|
| SEC-001 | Workspace-scoped authorization on every tenant resource | Automated cross-tenant API tests |
| SEC-002 | Server-side role enforcement | Permission-matrix tests |
| SEC-003 | Private APK and report storage | Storage policy review and access tests |
| SEC-004 | Server-generated object keys | Upload implementation review |
| SEC-005 | APK hash recorded for every scan | Integration test |
| SEC-006 | APK analysis isolated from public API | Deployment and architecture review |
| SEC-007 | Worker runs without root or privileged mode | Container configuration test |
| SEC-008 | Worker has no Docker socket or host mounts | Runtime inspection |
| SEC-009 | Worker egress is restricted | Network-policy test |
| SEC-010 | Worker CPU, memory, disk, and time are bounded | Adversarial artifact tests |
| SEC-011 | Scanner output is schema-validated | Parser tests with malformed payloads |
| SEC-012 | Scanner provenance is retained | Database integration test |
| SEC-013 | Evidence grade is separate from severity | Schema and API tests |
| SEC-014 | Unknown classification is supported | Classification tests |
| SEC-015 | Finding changes are auditable | Audit-history tests |
| SEC-016 | Missing alert cannot alone prove a fix | Verification workflow tests |
| SEC-017 | Signed URLs are short-lived and scoped | Storage integration tests |
| SEC-018 | Secrets are absent from source and client bundles | CI secret scan |
| SEC-019 | Rate limits and scan quotas are enforced | API and queue tests |
| SEC-020 | Backup and restoration are tested | Recovery exercise |
| SEC-021 | Security logs avoid secrets and sensitive payloads | Log review |
| SEC-022 | Critical security release gates are enforced | CI/CD configuration review |

A controlled pilot is not equivalent to a claim of certification or comprehensive security assurance.

---

## 22. Operational security checklist

### Before development

- [ ] Document the threat model and trust boundaries.
- [ ] Define workspace permissions.
- [ ] Define upload and archive limits.
- [ ] Choose worker isolation and network policy.
- [ ] Define artifact and evidence retention.
- [ ] Define secrets-management approach.

### Before staging

- [ ] Configure private database, Redis, and object storage.
- [ ] Enable HTTPS.
- [ ] Configure secure cookies and CORS.
- [ ] Configure API and upload rate limits.
- [ ] Run tenant-isolation tests.
- [ ] Run malicious APK and archive tests.
- [ ] Verify worker restrictions.
- [ ] Enable structured security logging.
- [ ] Scan dependencies and container images.

### Before production pilot

- [ ] Review all SEC-001 through SEC-022 acceptance criteria.
- [ ] Test backup restoration.
- [ ] Review privileged access.
- [ ] Verify no production secrets are committed.
- [ ] Verify APKs and reports are private.
- [ ] Verify incident contacts and response process.
- [ ] Review customer-facing privacy and retention disclosures.
- [ ] Confirm scanner versions and provenance are recorded.
- [ ] Review known risks and approve any exceptions.

### Ongoing

- [ ] Monitor dependency and container advisories.
- [ ] Review privileged access and workspace membership.
- [ ] Monitor worker isolation and resource usage.
- [ ] Review failed authorization and abuse events.
- [ ] Rotate credentials according to policy and after suspected exposure.
- [ ] Test recovery procedures periodically.
- [ ] Review security exceptions and expiry dates.
- [ ] Reassess the threat model when new capabilities are introduced.

---

## 23. Implementation guidance

### 23.1 Suggested module boundaries

```text
apps/
  api/
    src/
      auth/
      authorization/
      workspaces/
      applications/
      artifacts/
      scans/
      findings/
      evidence/
      remediation/
      verification/
      reports/
      audit/
      security/
  scanner-worker/
    src/
      job-runner/
      artifact-validation/
      sandbox/
      mobsf/
      output-validation/
      normalization/
      cleanup/

packages/
  contracts/
  validation/
  security-taxonomy/
  config/
```

Keep authorization policy and security-sensitive validation in reusable server-side modules. Controllers should orchestrate operations, not independently implement tenant-security rules.

### 23.2 Recommended internal interfaces

Illustrative interfaces; adapt them to the final codebase:

```ts
interface ArtifactValidationResult {
  valid: boolean;
  sha256: string;
  sizeBytes: number;
  packageName?: string;
  versionName?: string;
  versionCode?: number;
  signingCertificateSha256?: string;
  errors: string[];
}

interface ScanExecutionContext {
  scanId: string;
  workspaceId: string;
  artifactId: string;
  artifactSha256: string;
  scannerVersion: string;
  configurationVersion: string;
}

interface WorkerExecutionLimits {
  timeoutMs: number;
  memoryBytes: number;
  cpuQuota: number;
  maxProcesses: number;
  maxTemporaryBytes: number;
  maxExtractedBytes: number;
  maxArchiveEntries: number;
}

type VerificationOutcome =
  | "FIXED"
  | "STILL_VULNERABLE"
  | "INCONCLUSIVE"
  | "NOT_RETESTED";
```

Do not treat these interfaces as a substitute for runtime enforcement. For example, a `WorkerExecutionLimits` object is only meaningful when the container runtime and orchestration layer enforce the values.

### 23.3 Implementation order

1. Centralize authentication and workspace authorization.
2. Establish private storage and scoped upload/download flows.
3. Implement APK validation and hash recording.
4. Build the worker boundary and enforce isolation before integrating MobSF.
5. Implement queue authentication, idempotency, quotas, and bounded retries.
6. Validate scanner output and preserve provenance.
7. Implement finding and evidence authorization.
8. Add immutable security history and verification controls.
9. Add secure report generation and download.
10. Implement monitoring, backups, incident response, and release gates.

Do not integrate a scanner first and postpone the worker isolation model. The isolation boundary is a prerequisite for safely processing untrusted APKs.

---

## 24. Open decisions before production

The following values and choices require explicit product or operations decisions:

| Decision | Required outcome |
|---|---|
| Maximum APK size | Documented global and workspace limits |
| Archive extraction limits | Entry, expanded-size, ratio, and nesting limits |
| Worker runtime | Selected isolation technology and deployment model |
| Worker egress | Explicit allowlist or deny-by-default policy |
| Scan concurrency | Per-workspace and global caps |
| Artifact retention | Published retention period |
| Raw output retention | Published retention period and access policy |
| Audit retention | Published retention period |
| Session duration | Idle and absolute expiration values |
| MFA policy | Required roles and rollout plan |
| RPO / RTO | Approved recovery objectives |
| Security contact | Internal owner and customer reporting channel |
| Incident notification | Contractual and legal notification procedure |
| Data residency | Hosting region and customer disclosure |
| External intelligence | Approved providers and data-sharing restrictions |

These values MUST NOT be guessed in production configuration. Use conservative defaults for development and staging, and obtain explicit approval for production values.

---

## 25. Definition of done

The AppGuard security implementation is complete for the MVP when:

- Every tenant-owned resource is protected by server-side workspace authorization.
- Authentication and sessions follow the documented security requirements.
- APKs are uploaded to private storage and validated before scanning.
- Artifact hashes and scan provenance are retained.
- APK analysis runs only in an isolated, resource-limited worker.
- Worker network access is denied by default.
- Scanner output is validated before persistence.
- Evidence, severity, exploitability, and validation status remain distinct.
- Finding, remediation, and verification changes are auditable.
- Retest logic cannot claim a fix from a missing alert alone.
- Reports and artifacts require authorization to access.
- Secrets are managed outside source control and browser bundles.
- Monitoring, backups, recovery, and incident procedures are documented.
- Mandatory security acceptance tests pass.
- Remaining risks and exceptions have owners, rationale, compensating controls, and review dates.

**Product assurance statement:** AppGuard provides evidence-backed mobile security analysis and remediation tracking. A completed scan is not proof that an application is secure, and a reported fix is not verified until the required retest evidence supports that conclusion.

---

## 26. Phase 2 repository baseline and deployment gates

The current backend baseline implements bcrypt password storage, short-lived signed bearer tokens backed by revocable database sessions, hashed one-time reset/invitation tokens with configured SMTP delivery, deny-by-default workspace role checks, non-disclosing tenant resource lookups, input DTO validation, request IDs, Helmet headers, bounded pagination, server-side file hashing, private local storage, ZIP path/symlink/size limits, persisted scan/report states, and transactional outbox records. Authentication is bearer-token based; browser cookies are not used, so browser CSRF protection is not applicable to these endpoints. Login/reset throttling is an in-process limiter and is not sufficient for a multi-instance production deployment.

Local setup is documented in `apps/api/README.md`. The local Compose PostgreSQL and Mailpit services bind to loopback. Production must provide private PostgreSQL, TLS at the ingress, an authenticated SMTP relay, an access-controlled persistent `UPLOAD_DIR`, a high-entropy `AUTH_SECRET`, and a separate high-entropy worker credential.

**This baseline is not production-ready for scanning or reporting.** It contains no scanner/report worker, queue publisher, sandbox/container policy, default-deny worker egress policy, malware scanner, APK signature verifier, complete APK metadata extractor, artifact retention/expiry worker, report renderer, shared distributed rate limiter, database RLS policies, backup/recovery runbook, or operational monitoring. Scan/report requests remain durably queued until the corresponding isolated worker is deployed; the API will not fabricate successful results. Do not expose internal worker callbacks outside a private authenticated service network. Before production launch, implement and test the omitted worker isolation, output validation, cleanup, rate-limit sharing, restore, retention, and monitoring controls.
