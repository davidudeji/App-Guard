# AppGuard API Specification

**Document:** `API.md`  
**Product:** AppGuard — Mobile Application Security Assurance  
**Version:** 1.0  
**Status:** Proposed — Implementation Baseline  
**API style:** REST  
**Base path:** `/api/v1`  
**Primary format:** JSON  
**Authentication:** Authenticated user session or short-lived bearer token, according to the selected auth implementation

---

## 1. Purpose

This document defines the public and internal API contracts for AppGuard's MVP. It is the implementation baseline for the Next.js frontend, NestJS backend, scanner worker, QA automation, and API documentation.

The API supports the complete product workflow:

**Create application → Register version → Upload APK → Validate artifact → Start scan → Review findings and evidence → Remediate → Retest → Generate report**

The API must preserve the security and data-integrity principles in:

- `PRD.md` — product requirements and scope.
- `ARCHITECTURE.md` — system architecture and service boundaries.
- `DATABASE.md` — authoritative entity and lifecycle design.
- `SECURITY.md` — threat model and security requirements.

If an endpoint contract conflicts with a database lifecycle or security requirement, the database and security invariants take precedence. Update this document and the implementation together when an architecture decision changes.

## 2. API Design Principles

1. Use REST resources and predictable HTTP methods.
2. Version public endpoints under `/api/v1`.
3. Use JSON for request and response bodies except binary upload/download operations.
4. Use UUIDs for public resource identifiers.
5. Use DTOs and runtime validation for every external input.
6. Never expose Prisma models directly as API responses.
7. Enforce authentication, workspace authorization, and permission checks server-side.
8. Scope every tenant-owned operation to an authorized workspace.
9. Use asynchronous jobs for scans and report generation.
10. Keep PostgreSQL as the source of truth; Redis/BullMQ is a job coordination layer.
11. Preserve scanner provenance and artifact hashes.
12. Use idempotency for expensive or retryable mutations.
13. Return consistent error responses.
14. Use cursor or bounded page pagination for collections.
15. Document all public endpoints through generated OpenAPI.

---

## 3. Environments and Base URLs

The deployment-specific hostnames are not defined by this document.

| Environment | Base URL |
|---|---|
| Local | `http://localhost:<api-port>/api/v1` |
| Staging | Configured staging API origin + `/api/v1` |
| Production | Configured production API origin + `/api/v1` |

Production traffic MUST use HTTPS. CORS must allow only explicitly configured web application origins.

### 3.1 API versioning

- The initial public version is `/api/v1`.
- Additive, backward-compatible fields may be introduced within v1.
- Do not rename or change the meaning of existing fields in a backward-incompatible way.
- Breaking changes require a new API version or an explicitly approved migration plan.
- Deprecations must be documented with a removal timeline.

### 3.2 Content types

- JSON requests: `Content-Type: application/json`.
- Binary APK uploads: `Content-Type: application/vnd.android.package-archive` or `application/octet-stream`, as supported by the storage upload mechanism.
- JSON responses: `Content-Type: application/json`.
- Report downloads: use the actual generated media type, such as `application/pdf`, `text/csv`, or the appropriate XLSX media type.

The API must not trust a client-supplied content type as proof of file type.

---

## 4. Authentication and Request Context

### 4.1 Authentication

All endpoints are authenticated by default, except explicitly documented authentication and health endpoints.

The final authentication provider is a deployment/product decision. The API must expose a stable application-level identity regardless of provider.

For cookie-based sessions:
- Use `HttpOnly`, `Secure`, and appropriate `SameSite` cookies.
- Apply CSRF protections to state-changing requests.
- Never expose session secrets to browser JavaScript.

For bearer-token authentication:
- Validate issuer, audience, signature, expiry, and token purpose.
- Use short-lived access tokens.
- Do not accept tokens issued for another service.

### 4.2 User context

After authentication, the API resolves the current user from the verified session/token. The client must not be allowed to impersonate a user by submitting a `userId`.

### 4.3 Workspace context

Every workspace-owned endpoint uses a `workspaceId` path parameter:

```text
/api/v1/workspaces/{workspaceId}/...
```

The API must:
1. Resolve the authenticated user.
2. Confirm active membership in the requested workspace.
3. Resolve the user's permissions.
4. Query or mutate records within that workspace context.
5. Validate parent-child workspace consistency.

A workspace ID is a resource selector, not proof of authorization.

### 4.4 Request headers

| Header | Required | Purpose |
|---|---:|---|
| `Authorization` | When using bearer auth | Access token |
| Session cookie | When using cookie auth | Authenticated session |
| `Content-Type` | For request bodies | Body media type |
| `Accept` | Recommended | Expected response type |
| `Idempotency-Key` | For supported expensive mutations | Safe request retry |
| `X-Request-Id` | Optional from client | Request correlation; server validates or replaces |
| `If-Match` | Optional where concurrency control is supported | Optimistic concurrency |

The server must generate a request/correlation ID if the client does not provide a valid one.

---

## 5. Naming, Types, and Serialization

### 5.1 Naming conventions

- JSON property names: `camelCase`.
- URL path segments: lowercase plural resource names.
- UUIDs: canonical string representation.
- Timestamps: ISO 8601 UTC strings.
- Enum values: uppercase strings, unless a specific external contract requires otherwise.
- Nullable fields: return `null` where the field is part of the response schema and has no value; omit fields only when they are genuinely optional or not applicable.

### 5.2 Timestamp format

Example:

```json
{
  "createdAt": "2026-12-31T12:00:00.000Z"
}
```

All API timestamps represent UTC instants. The frontend may localize them for display.

### 5.3 Pagination

Collection endpoints must use bounded pagination.

Recommended query parameters:

```text
?page=1&pageSize=20
```

Rules:
- Default `pageSize`: 20.
- Maximum `pageSize`: 100.
- `page` must be a positive integer.
- Stable ordering is required.
- Use cursor pagination for high-volume or frequently changing collections when offset pagination becomes inefficient.
- Do not accept unbounded page sizes.

Standard page response:

```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 0,
    "totalPages": 0
  }
}
```

If cursor pagination is used, return `nextCursor` and document the cursor's stability and expiry.

### 5.4 Filtering and sorting

- Each collection documents its supported filters and sort fields.
- Reject unsupported sort fields.
- Do not pass raw client sort expressions into database queries.
- Filter values must be validated against the relevant enum or format.
- Search must be workspace-scoped and bounded.

---

## 6. Standard Response Envelope

### 6.1 Successful single-resource response

```json
{
  "data": {
    "id": "uuid",
    "createdAt": "2026-12-31T12:00:00.000Z"
  },
  "meta": {
    "requestId": "req_..."
  }
}
```

### 6.2 Successful collection response

```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 0,
    "totalPages": 0
  },
  "meta": {
    "requestId": "req_..."
  }
}
```

### 6.3 Asynchronous operation response

For scan and report creation:

```json
{
  "data": {
    "id": "uuid",
    "status": "QUEUED",
    "statusUrl": "/api/v1/workspaces/{workspaceId}/scans/{scanId}"
  },
  "meta": {
    "requestId": "req_..."
  }
}
```

Return `202 Accepted` when the requested operation has been accepted for asynchronous processing.

### 6.4 Error response

All API errors use a consistent structure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request contains invalid fields.",
    "details": [
      {
        "field": "name",
        "issue": "Name is required."
      }
    ],
    "requestId": "req_..."
  }
}
```

Rules:
- `code` is a stable machine-readable identifier.
- `message` is safe for client display.
- `details` is optional and must not contain secrets or internal stack traces.
- Never return raw database errors, stack traces, SQL, filesystem paths, or scanner internals.
- Do not reveal whether another workspace's resource exists.

---

## 7. HTTP Status Codes

| Status | Meaning | Typical use |
|---:|---|---|
| 200 | OK | Successful read or update |
| 201 | Created | Resource created synchronously |
| 202 | Accepted | Scan or report queued |
| 204 | No Content | Successful operation with no response body |
| 400 | Bad Request | Invalid request structure or unsupported parameter |
| 401 | Unauthorized | Missing, invalid, or expired authentication |
| 403 | Forbidden | Authenticated but lacks permission |
| 404 | Not Found | Missing resource or intentionally concealed unauthorized resource |
| 409 | Conflict | Invalid state transition, duplicate or conflicting operation |
| 413 | Payload Too Large | Upload or request exceeds configured limit |
| 415 | Unsupported Media Type | Unsupported request media type |
| 422 | Unprocessable Entity | Valid syntax but domain validation failed |
| 429 | Too Many Requests | Rate limit or quota exceeded |
| 500 | Internal Server Error | Unexpected server error |
| 502 | Bad Gateway | Required upstream service failed |
| 503 | Service Unavailable | Temporarily unavailable dependency or maintenance |
| 504 | Gateway Timeout | Upstream operation timed out |

Use `404` for a resource outside the user's authorized tenant where revealing its existence would create an information leak. Use `403` for a known resource in the user's workspace when the user lacks a specific permission, according to a consistent policy.

---

## 8. API Resource Map

Canonical public routes:

```text
/api/v1
  /auth
  /users/me
  /workspaces
    /{workspaceId}
      /members
      /invitations
      /applications
        /{applicationId}
          /versions
            /{versionId}
              /upload
              /scans
          /history
      /versions
        /{versionId}
          /artifact
          /scans
      /scans
        /{scanId}
          /findings
      /findings
        /{findingId}
          /history
          /evidence
          /remediations
          /verifications
      /remediations
        /{remediationId}
          /comments
      /verifications
        /{verificationId}
      /reports
        /{reportId}
          /download
      /audit-logs
```

The route map is a logical grouping. Implement one canonical route per operation; do not create duplicate aliases unless there is a documented compatibility need.

### 8.1 Endpoint summary

| Domain | Method | Endpoint | Purpose |
|---|---|---|---|
| Auth | GET | `/users/me` | Current user profile |
| Workspaces | POST | `/workspaces` | Create workspace |
| Workspaces | GET | `/workspaces` | List user's workspaces |
| Workspaces | GET | `/workspaces/:workspaceId` | Workspace detail |
| Members | GET | `/workspaces/:workspaceId/members` | List members |
| Members | POST | `/workspaces/:workspaceId/invitations` | Invite member |
| Members | PATCH | `/workspaces/:workspaceId/members/:memberId` | Change member role |
| Members | DELETE | `/workspaces/:workspaceId/members/:memberId` | Remove member |
| Applications | POST | `/workspaces/:workspaceId/applications` | Create application |
| Applications | GET | `/workspaces/:workspaceId/applications` | List applications |
| Applications | GET | `/workspaces/:workspaceId/applications/:applicationId` | Application detail |
| Applications | PATCH | `/workspaces/:workspaceId/applications/:applicationId` | Update application |
| Applications | DELETE | `/workspaces/:workspaceId/applications/:applicationId` | Archive application |
| Versions | POST | `/workspaces/:workspaceId/applications/:applicationId/versions` | Create app version |
| Versions | GET | `/workspaces/:workspaceId/applications/:applicationId/versions` | List versions |
| Versions | GET | `/workspaces/:workspaceId/versions/:versionId` | Version detail |
| Upload | POST | `/workspaces/:workspaceId/versions/:versionId/upload` | Create upload intent |
| Upload | POST | `/workspaces/:workspaceId/versions/:versionId/upload/complete` | Confirm uploaded artifact |
| Artifact | GET | `/workspaces/:workspaceId/versions/:versionId/artifact` | Issue authorized download URL |
| Scans | POST | `/workspaces/:workspaceId/versions/:versionId/scans` | Queue scan |
| Scans | GET | `/workspaces/:workspaceId/scans` | List scans |
| Scans | GET | `/workspaces/:workspaceId/scans/:scanId` | Scan detail/status |
| Scans | POST | `/workspaces/:workspaceId/scans/:scanId/cancel` | Request cancellation |
| Scan findings | GET | `/workspaces/:workspaceId/scans/:scanId/findings` | Findings from one scan |
| Findings | GET | `/workspaces/:workspaceId/findings` | Search/list persistent findings |
| Findings | GET | `/workspaces/:workspaceId/findings/:findingId` | Finding detail |
| Findings | PATCH | `/workspaces/:workspaceId/findings/:findingId` | Update allowed finding fields |
| Findings | GET | `/workspaces/:workspaceId/findings/:findingId/history` | Finding history |
| Evidence | GET | `/workspaces/:workspaceId/findings/:findingId/evidence` | List evidence |
| Remediation | POST | `/workspaces/:workspaceId/findings/:findingId/remediations` | Create remediation |
| Remediation | PATCH | `/workspaces/:workspaceId/remediations/:remediationId` | Update remediation |
| Comments | POST | `/workspaces/:workspaceId/remediations/:remediationId/comments` | Add comment |
| Verification | POST | `/workspaces/:workspaceId/findings/:findingId/verifications` | Create verification attempt |
| Verification | GET | `/workspaces/:workspaceId/findings/:findingId/verifications` | List verification attempts |
| Reports | POST | `/workspaces/:workspaceId/reports` | Queue report |
| Reports | GET | `/workspaces/:workspaceId/reports` | List reports |
| Reports | GET | `/workspaces/:workspaceId/reports/:reportId` | Report status/detail |
| Reports | GET | `/workspaces/:workspaceId/reports/:reportId/download` | Issue download URL |
| Audit | GET | `/workspaces/:workspaceId/audit-logs` | List audit events |

---

## 9. Authentication and User Endpoints

Authentication provider-specific login, callback, refresh, logout, and password-reset endpoints depend on the selected provider. They must be documented in OpenAPI once that decision is made.

### 9.1 Get current user

`GET /api/v1/users/me`

**Permission:** Authenticated user.

Response `200`:

```json
{
  "data": {
    "id": "user-uuid",
    "email": "developer@example.com",
    "displayName": "Developer",
    "emailVerified": true,
    "createdAt": "2026-12-31T12:00:00.000Z"
  }
}
```

Do not return password hashes, provider secrets, session tokens, or internal authentication metadata.

---

## 10. Workspace and Membership Endpoints

### 10.1 Create workspace

`POST /api/v1/workspaces`

**Permission:** Authenticated user.

Request:

```json
{
  "name": "Acme Engineering",
  "slug": "acme-engineering"
}
```

Response: `201 Created`.

The creator becomes the workspace owner. The server must validate slug uniqueness according to the database design.

### 10.2 List workspaces

`GET /api/v1/workspaces?page=1&pageSize=20`

Returns only workspaces where the current user has active membership.

### 10.3 Get workspace

`GET /api/v1/workspaces/{workspaceId}`

**Permission:** Active workspace member.

### 10.4 List members

`GET /api/v1/workspaces/{workspaceId}/members`

**Permission:** Owner or admin, unless product policy explicitly allows all members to view membership.

### 10.5 Invite member

`POST /api/v1/workspaces/{workspaceId}/invitations`

**Permission:** Owner or admin.

Request:

```json
{
  "email": "teammate@example.com",
  "role": "DEVELOPER"
}
```

Response: `201 Created`.

Rules:
- Validate role against the supported workspace roles.
- Do not allow an invitation to grant owner privileges.
- Generate a cryptographically random, single-use invitation token.
- Store only a hash of the token.
- Expire invitations according to configured policy.
- Do not reveal whether an unrelated account exists.
- Record the invitation action in the audit log.

### 10.6 Change member role

`PATCH /api/v1/workspaces/{workspaceId}/members/{memberId}`

**Permission:** Owner or authorized admin.

Request:

```json
{
  "role": "ADMIN"
}
```

Rules:
- Only supported role transitions are allowed.
- Owner transfer uses a separate operation.
- Prevent accidental removal or demotion of the final owner.
- Record previous and new role in the audit log.

### 10.7 Remove member

`DELETE /api/v1/workspaces/{workspaceId}/members/{memberId}`

**Permission:** Owner or admin according to policy.

Response: `204 No Content`.

Membership removal must immediately prevent further access to workspace resources and revoke or invalidate relevant cached authorization state.

---

## 11. Application Endpoints

### 11.1 Create application

`POST /api/v1/workspaces/{workspaceId}/applications`

**Permission:** Workspace member with application-management permission.

Request:

```json
{
  "name": "Mobile Banking",
  "platform": "ANDROID",
  "description": "Android application security monitoring"
}
```

Response: `201 Created`.

The server generates the application ID. The MVP supports `ANDROID` only. Reject unsupported platforms rather than accepting them as placeholders.

### 11.2 List applications

`GET /api/v1/workspaces/{workspaceId}/applications?page=1&pageSize=20&search=banking`

Optional filters:
- `search`
- `status`
- `sortBy`
- `sortOrder`

Only documented sort fields may be accepted.

Response includes application summary, latest version, latest scan status, and finding counts only when those values can be computed consistently and efficiently.

### 11.3 Get application

`GET /api/v1/workspaces/{workspaceId}/applications/{applicationId}`

Return:
- Application metadata.
- Created/updated timestamps.
- Version count.
- Latest version summary.
- Latest scan summary where available.
- Aggregated finding counts with clear definitions.

Do not return APK bytes or private storage keys.

### 11.4 Update application

`PATCH /api/v1/workspaces/{workspaceId}/applications/{applicationId}`

Request example:

```json
{
  "name": "Mobile Banking Android",
  "description": "Production Android client"
}
```

Only explicitly mutable fields may be accepted. Do not allow clients to set `workspaceId`, owner IDs, or server-managed timestamps.

### 11.5 Archive application

`DELETE /api/v1/workspaces/{workspaceId}/applications/{applicationId}`

This operation archives or soft-deletes the application according to `DATABASE.md`; it must not cascade-delete scan history, findings, evidence, or audit records. If permanent deletion is later supported, it requires a separate retention-aware workflow.

---

## 12. Application Version Endpoints

### 12.1 Create version

`POST /api/v1/workspaces/{workspaceId}/applications/{applicationId}/versions`

**Permission:** Application upload permission.

Request:

```json
{
  "versionName": "2.4.0",
  "versionCode": 20400,
  "releaseLabel": "Production candidate"
}
```

Response: `201 Created`.

The API creates a version in `UPLOADING` state. A version cannot be scanned until its artifact has been uploaded and validated and the version reaches `READY`.

The API must not trust submitted package/version metadata as authoritative. Values extracted from the APK must be stored separately or used to confirm the declared metadata.

### 12.2 List versions

`GET /api/v1/workspaces/{workspaceId}/applications/{applicationId}/versions?page=1&pageSize=20`

Return newest versions first by default, with stable ordering.

### 12.3 Get version

`GET /api/v1/workspaces/{workspaceId}/versions/{versionId}`

Return:
- Version metadata.
- Artifact validation state.
- Artifact hash and size where the user is authorized to view them.
- Upload state.
- Scan history summary.

Never return internal object-storage credentials or raw object keys.

---

## 13. APK Upload API

The recommended flow uses a short-lived signed upload URL so large APK bytes do not pass through the NestJS API process.

### 13.1 Create upload intent

`POST /api/v1/workspaces/{workspaceId}/versions/{versionId}/upload`

**Permission:** Upload permission.

Request:

```json
{
  "fileName": "app-release.apk",
  "contentLength": 48219342,
  "contentType": "application/vnd.android.package-archive",
  "sha256": null
}
```

`sha256` may be supplied as an optional client-side hint, but the server must calculate and verify the authoritative hash after upload.

Response `201 Created`:

```json
{
  "data": {
    "uploadId": "upload-uuid",
    "method": "PUT",
    "uploadUrl": "https://storage-provider.example/short-lived-signed-url",
    "requiredHeaders": {
      "Content-Type": "application/vnd.android.package-archive"
    },
    "expiresAt": "2026-12-31T12:15:00.000Z",
    "maxBytes": 104857600
  }
}
```

The example maximum is illustrative only. Production limits must come from approved configuration.

Requirements:
- Validate membership and upload permission.
- Enforce file-size and workspace quotas before issuing the URL.
- Generate the object key server-side.
- Scope the URL to one object and one operation.
- Use a short expiry.
- Keep the bucket private.
- Do not allow arbitrary object-key selection by the client.

### 13.2 Upload bytes

The frontend uploads the APK bytes directly to the signed storage URL using the method and headers returned by the API.

The signed URL is a temporary bearer capability. Do not log it, persist it in analytics, or expose it to unrelated users.

### 13.3 Complete upload

`POST /api/v1/workspaces/{workspaceId}/versions/{versionId}/upload/complete`

Request:

```json
{
  "uploadId": "upload-uuid"
}
```

Response `202 Accepted`:

```json
{
  "data": {
    "versionId": "version-uuid",
    "status": "VALIDATING",
    "validationStatusUrl": "/api/v1/workspaces/{workspaceId}/versions/{versionId}"
  }
}
```

The server must:
1. Confirm the upload intent belongs to this workspace and version.
2. Confirm the object exists and is the expected object.
3. Check actual object size.
4. Retrieve or stream the object through a controlled validation path.
5. Calculate SHA-256 server-side.
6. Validate APK/ZIP structure and configured archive limits.
7. Extract package name, version metadata, and signing metadata where available.
8. Mark the version `READY`, `REJECTED`, or `FAILED` according to the version lifecycle.
9. Record an audit event.

A client must not be able to mark an upload as validated by submitting a success flag.

### 13.4 Get artifact download URL

`GET /api/v1/workspaces/{workspaceId}/versions/{versionId}/artifact`

**Permission:** Permission to view/download the artifact.

Response:

```json
{
  "data": {
    "downloadUrl": "https://storage-provider.example/short-lived-signed-url",
    "expiresAt": "2026-12-31T12:15:00.000Z"
  }
}
```

Issue a short-lived URL only after authorization. Do not expose permanent public URLs.

---

## 14. Scan API

### 14.1 Create scan

`POST /api/v1/workspaces/{workspaceId}/versions/{versionId}/scans`

**Permission:** Scan permission.

Headers:

```text
Idempotency-Key: <unique-client-generated-value>
```

Request:

```json
{
  "scanProfile": "STANDARD",
  "engines": ["MOBSF", "MANIFEST_ANALYSIS", "DEPENDENCY_ANALYSIS"]
}
```

The initial supported profile and engine identifiers must be defined in server configuration. Reject unsupported engines. The client must not provide arbitrary scanner commands, image names, executable paths, or worker configuration.

Response `202 Accepted`:

```json
{
  "data": {
    "id": "scan-uuid",
    "appVersionId": "version-uuid",
    "status": "QUEUED",
    "queuedAt": "2026-12-31T12:00:00.000Z",
    "statusUrl": "/api/v1/workspaces/{workspaceId}/scans/scan-uuid"
  }
}
```

Server workflow:
1. Authenticate user.
2. Authorize workspace and scan permission.
3. Confirm version belongs to the workspace and application.
4. Confirm version is `READY` and has a validated artifact.
5. Check workspace quota and global concurrency.
6. Check idempotency key.
7. Create the `Scan` record in PostgreSQL with `QUEUED`.
8. Persist an outbox event in the same database transaction.
9. Publish the event to BullMQ through the outbox dispatcher.
10. Return the persisted scan ID and state.

Do not rely on a Redis enqueue operation alone to establish scan creation. The database is authoritative.

### 14.2 Get scan

`GET /api/v1/workspaces/{workspaceId}/scans/{scanId}`

Response:

```json
{
  "data": {
    "id": "scan-uuid",
    "appVersionId": "version-uuid",
    "status": "ANALYZING",
    "progress": {
      "stage": "ANALYZING",
      "completedStages": ["VALIDATING"],
      "totalStages": 4
    },
    "queuedAt": "2026-12-31T12:00:00.000Z",
    "startedAt": "2026-12-31T12:00:05.000Z",
    "completedAt": null,
    "warningCount": 0,
    "failure": null
  }
}
```

`progress` is an optional presentation field. It must reflect persisted stage state and must not imply an exact percentage unless the worker can support that accuracy.

### 14.3 List scans

`GET /api/v1/workspaces/{workspaceId}/scans?page=1&pageSize=20&applicationId={uuid}&status=COMPLETED`

Supported filters:
- `applicationId`
- `appVersionId`
- `status`
- `createdAfter`
- `createdBefore`

### 14.4 Cancel scan

`POST /api/v1/workspaces/{workspaceId}/scans/{scanId}/cancel`

**Permission:** Scan-management permission.

Response `202 Accepted`:

```json
{
  "data": {
    "id": "scan-uuid",
    "status": "CANCELLED"
  }
}
```

Cancellation is cooperative. If execution has started, the worker supervisor must terminate the job safely. The API must not report cancellation as complete until the persisted scan state reflects the cancellation outcome.

A completed or terminal scan cannot be cancelled. Return `409 Conflict` for an invalid transition.

### 14.5 Scan lifecycle values

The API exposes the database-defined lifecycle:

```text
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
```

A scan is not evidence that the application is secure. If partial engine execution is supported, expose engine-run status and warnings explicitly. Do not hide failed required engines behind a successful overall status.

### 14.6 Scan engine runs

The scan detail response may include a summarized `engineRuns` array:

```json
{
  "engineRuns": [
    {
      "id": "engine-run-uuid",
      "engineName": "MOBSF",
      "engineVersion": "x.y.z",
      "status": "COMPLETED",
      "findingsCount": 12,
      "warningCount": 0,
      "durationMs": 18420
    }
  ]
}
```

Do not expose internal worker credentials, private hostnames, raw exception traces, or infrastructure paths.

---

## 15. Findings API

### 15.1 List persistent findings

`GET /api/v1/workspaces/{workspaceId}/findings`

Supported query parameters:

```text
?page=1
&pageSize=20
&applicationId={uuid}
&severity=HIGH
&lifecycleStatus=OPEN
&validationStatus=CONFIRMED
&primaryCode=W02
&search=cleartext
&sortBy=lastDetectedAt
&sortOrder=desc
```

Supported filters must be explicitly enumerated in OpenAPI. Reject unknown enum values and unsupported sort fields.

Response item:

```json
{
  "id": "finding-uuid",
  "applicationId": "application-uuid",
  "title": "Insecure network security configuration",
  "primaryCode": "W02",
  "severity": "HIGH",
  "exploitability": "CONDITIONAL",
  "validationStatus": "POTENTIAL",
  "lifecycleStatus": "OPEN",
  "firstDetectedAt": "2026-12-20T10:00:00.000Z",
  "lastDetectedAt": "2026-12-31T12:00:00.000Z",
  "assignedTo": {
    "id": "user-uuid",
    "displayName": "Developer"
  }
}
```

### 15.2 Get finding detail

`GET /api/v1/workspaces/{workspaceId}/findings/{findingId}`

Return:
- Persistent finding identity.
- Application and affected version context.
- Title and normalized description.
- Primary and secondary taxonomy codes.
- Severity.
- Exploitability.
- Validation status.
- Lifecycle status.
- First and last detected timestamps.
- Assignment.
- Latest scan occurrence summary.
- Evidence summary.
- Remediation summary.
- Verification summary.
- Created/updated timestamps.

Do not collapse severity, evidence grade, exploitability, validation status, and lifecycle status into one risk field.

### 15.3 Update finding

`PATCH /api/v1/workspaces/{workspaceId}/findings/{findingId}`

**Permission:** Finding-management permission.

Request example:

```json
{
  "assignedToId": "user-uuid",
  "severity": "HIGH",
  "validationStatus": "OBSERVED",
  "reason": "Reviewed the supplied evidence and confirmed the behaviour is observable."
}
```

Only approved mutable fields may be changed. The API must reject:
- Direct changes to `workspaceId`.
- Direct changes to fingerprint identity.
- Direct changes to first/last detection timestamps.
- Direct setting of `VERIFIED_FIXED` without a valid verification workflow.
- Unsupported state transitions.
- Assignment to a user who is not an active member of the workspace.

Every security-significant update must create a history and audit record in the same transaction as the change.

The `reason` field is a request DTO field for the transition/audit operation; it need not be persisted as a mutable property on the finding itself.

### 15.4 Scan-specific findings

`GET /api/v1/workspaces/{workspaceId}/scans/{scanId}/findings`

Returns `ScanFinding` occurrences for one scan, with references to persistent `Finding` records.

Do not return a persistent finding list and label it as the scan's exact occurrences. The distinction is important for version comparisons and verification.

### 15.5 Finding history

`GET /api/v1/workspaces/{workspaceId}/findings/{findingId}/history`

Returns append-only status and change history in chronological or reverse chronological order. Each event should include actor, timestamp, change type, safe previous/new values, and reason where present.

### 15.6 Evidence

`GET /api/v1/workspaces/{workspaceId}/findings/{findingId}/evidence`

Return evidence metadata, not unrestricted raw evidence bytes.

Example:

```json
{
  "data": [
    {
      "id": "evidence-uuid",
      "type": "STATIC_CONFIGURATION",
      "evidenceGrade": "E1",
      "sourceEngine": "MOBSF",
      "sourceRuleId": "rule-id",
      "artifactSha256": "sha256-value",
      "collectedAt": "2026-12-31T12:00:00.000Z",
      "validationStatus": "POTENTIAL",
      "summary": "Cleartext traffic is permitted by the inspected configuration."
    }
  ]
}
```

Evidence grades are:
- `E0`
- `E1`
- `E2`
- `E3`

Evidence grade is not severity. Preserve source provenance and testing conditions.

If evidence artifacts need downloading, expose a separate authorized endpoint that issues a short-lived signed URL after checking the evidence and artifact's workspace ownership.

---

## 16. Remediation API

### 16.1 Create remediation

`POST /api/v1/workspaces/{workspaceId}/findings/{findingId}/remediations`

**Permission:** Remediation-management permission.

Request:

```json
{
  "title": "Restrict cleartext traffic",
  "description": "Update the network security configuration to disallow cleartext traffic where it is not required.",
  "assignedToId": "user-uuid",
  "dueAt": "2027-01-15T00:00:00.000Z"
}
```

Response: `201 Created`.

The API must verify:
- Finding belongs to the workspace.
- Assignee is an active workspace member.
- Due date is valid.
- Remediation status is initialized by the server.

### 16.2 Update remediation

`PATCH /api/v1/workspaces/{workspaceId}/remediations/{remediationId}`

Request example:

```json
{
  "status": "IN_PROGRESS",
  "assignedToId": "user-uuid",
  "dueAt": "2027-01-20T00:00:00.000Z"
}
```

Supported lifecycle values must follow `DATABASE.md`:

```text
OPEN
IN_PROGRESS
READY_FOR_VERIFICATION
VERIFIED
DEFERRED
REJECTED
NOT_APPLICABLE
```

The API must enforce valid transitions. A remediation being marked `VERIFIED` must not independently mark the finding as `VERIFIED_FIXED`; the verification workflow controls the security outcome.

### 16.3 Add remediation comment

`POST /api/v1/workspaces/{workspaceId}/remediations/{remediationId}/comments`

Request:

```json
{
  "body": "Updated the Android network security configuration and prepared a new build for retesting."
}
```

Validate maximum length, encode on output, and prevent stored XSS. Comments are workspace-confidential.

---

## 17. Verification API

### 17.1 Create verification attempt

`POST /api/v1/workspaces/{workspaceId}/findings/{findingId}/verifications`

**Permission:** Verification permission.

Request:

```json
{
  "appVersionId": "new-version-uuid",
  "scanId": "completed-scan-uuid",
  "outcome": "FIXED",
  "conditions": {
    "scannerVersions": {
      "MOBSF": "x.y.z"
    },
    "configurationVersion": "standard-v1",
    "comparable": true,
    "comparisonMethod": "Compared the target APK manifest and network policy against the original finding.",
    "supportingEvidence": [
      {
        "source": "Manual manifest review",
        "summary": "The target manifest no longer permits the insecure cleartext configuration.",
        "artifactSha256": "sha256-of-the-retested-apk"
      }
    ]
  },
  "reviewerNotes": "The original insecure configuration is no longer present; I verified the target manifest and retest context."
}
```

Response: `201 Created`.

Supported outcomes:

```text
FIXED
STILL_VULNERABLE
INCONCLUSIVE
NOT_RETESTED
```

Rules:
- The target version and scan must belong to the same workspace and application as the finding.
- The scan must be in a state that permits verification.
- Record scanner versions, configuration, conditions, reviewer, timestamp, and supporting evidence.
- `FIXED` requires sufficient comparable retest evidence.
- In the current implementation, `FIXED` requires reviewer notes, `conditions.comparable`, a comparison method, and supporting evidence records containing a source, summary, and the target scan's authoritative artifact SHA-256. A completed scan that still contains the finding cannot be marked fixed.
- A missing scanner alert alone MUST NOT establish `FIXED`.
- If conditions are not sufficiently equivalent, use `INCONCLUSIVE`.
- Verification records are immutable attempts. Corrections should create a new attempt or an audited amendment mechanism, not silently overwrite history.

### 17.2 List verification attempts

`GET /api/v1/workspaces/{workspaceId}/findings/{findingId}/verifications`

Return attempts newest first by default, with their outcome, tested version, scan, reviewer, and timestamp.

### 17.3 Verification side effects

The service may update the finding lifecycle in the same database transaction when a valid verification outcome supports the transition:

- `FIXED` → eligible for `VERIFIED_FIXED`.
- `STILL_VULNERABLE` → `OPEN` or `REOPENED`, according to prior lifecycle.
- `INCONCLUSIVE` → preserve the prior verified state or move to an explicitly defined review state; do not claim fixed.
- `NOT_RETESTED` → does not establish a security outcome.

The exact transition must follow the finding lifecycle in `DATABASE.md`. Every side effect must be recorded in finding history and audit logs.

---

## 18. Report API

### 18.1 Create report

`POST /api/v1/workspaces/{workspaceId}/reports`

**Permission:** Report-generation permission.

Request:

```json
{
  "type": "APPLICATION_SECURITY",
  "format": "PDF",
  "applicationId": "application-uuid",
  "scanId": "scan-uuid",
  "includeEvidence": true,
  "includeRemediation": true
}
```

Supported MVP formats:
- `PDF`
- `CSV`
- `XLSX`

Supported report scopes must be explicitly defined. A request may target an application, scan, or workspace-level summary only if that report type is implemented.

Response `202 Accepted`:

```json
{
  "data": {
    "id": "report-uuid",
    "status": "QUEUED"
  }
}
```

Report generation is asynchronous. The API must validate all referenced resources and workspace relationships before queuing the job.

### 18.2 List reports

`GET /api/v1/workspaces/{workspaceId}/reports?page=1&pageSize=20`

### 18.3 Get report

`GET /api/v1/workspaces/{workspaceId}/reports/{reportId}`

Return report status, type, format, scope, creation time, completion time, and safe failure information.

### 18.4 Download report

`GET /api/v1/workspaces/{workspaceId}/reports/{reportId}/download`

The API must authorize access and issue a short-lived signed URL or stream the file through an authorized download handler.

Do not expose a permanent public report URL.

Reports must reflect the data snapshot and generation time. If the report is generated asynchronously, record which application/scan/finding state was used, or record an explicit snapshot/version strategy.

---

## 19. Audit Log API

`GET /api/v1/workspaces/{workspaceId}/audit-logs`

**Permission:** Owner/admin or explicitly granted audit-view permission.

Supported filters:
- `actorUserId`
- `action`
- `resourceType`
- `resourceId`
- `createdAfter`
- `createdBefore`

Return:
- Event ID.
- Actor identity or system actor.
- Workspace ID.
- Action.
- Resource type and ID.
- Timestamp.
- Sanitized metadata.

Audit logs are read-only through the public API. No public endpoint may edit or delete audit entries.

---

## 20. Internal Worker API

Worker endpoints are not public product endpoints. They must be exposed only through private service networking or another authenticated internal channel.

The worker identity must be authenticated independently from end users. Do not accept a user JWT as worker authentication.

### 20.1 Internal contract options

The architecture permits either:
1. A narrowly scoped worker persistence adapter with restricted database privileges; or
2. Authenticated internal API endpoints.

Choose one implementation and document it in the deployment architecture. Do not combine direct database writes and internal API writes for the same state transition without a clear ownership model.

### 20.2 Suggested internal operations

The following are logical operations, not necessarily public HTTP routes:

- Claim or validate a scan job.
- Retrieve one authorized artifact.
- Update scan stage.
- Create/update engine-run metadata.
- Submit validated scanner output.
- Submit normalized findings and occurrences.
- Record raw output artifact metadata.
- Complete or fail a scan.
- Report worker health and execution metrics.

### 20.3 Worker authorization requirements

- Worker identity is authenticated.
- Worker receives only the scan/job scope it needs.
- Workspace and artifact relationships are revalidated.
- Worker cannot list all customer artifacts.
- Worker cannot update user, billing, or workspace membership records.
- Worker cannot mark a finding `VERIFIED_FIXED`.
- Worker cannot bypass finding normalization and evidence validation.
- Worker operations are auditable.
- Worker communication uses TLS or a private authenticated channel.

### 20.4 Job payload

Keep queue payloads minimal:

```json
{
  "jobId": "stable-job-id",
  "scanId": "scan-uuid",
  "workspaceId": "workspace-uuid",
  "artifactId": "artifact-uuid",
  "artifactSha256": "sha256-value",
  "requestedAt": "2026-12-31T12:00:00.000Z"
}
```

Do not put APK bytes, credentials, signed URLs with long lifetimes, or raw scanner output in Redis job payloads.

The worker must verify the artifact hash after retrieval.

---

## 21. Idempotency and Concurrency

### 21.1 Idempotency-Key

Use `Idempotency-Key` for:
- Scan creation.
- Report creation.
- Other expensive operations where clients may retry after a timeout.

Recommended behaviour:
1. Client generates a high-entropy unique key for one logical operation.
2. Server scopes the key to authenticated user, workspace, and operation.
3. Server stores the key, request hash, resource ID, and result metadata.
4. Repeated requests with the same key and same request body return the original result.
5. Reuse with a different request body returns `409 Conflict`.
6. Expired keys may be removed according to documented retention.

### 21.2 Optimistic concurrency

For mutable resources, use `updatedAt` or an explicit version field to prevent lost updates where concurrent editing is possible.

If `If-Match`/ETag is implemented:
- Return an ETag on reads.
- Require the matching ETag for protected updates.
- Return `412 Precondition Failed` for stale versions.

Do not introduce partial concurrency checks that protect only some update paths without documenting the behaviour.

### 21.3 Duplicate scan prevention

Idempotency does not replace domain-level duplicate policy. The product may allow multiple scans of the same version, but must define whether an identical scan profile can be queued concurrently. Enforce the chosen policy transactionally.

---

## 22. Rate Limits and Quotas

Rate limits must be applied by IP, user, workspace, and operation as appropriate.

| Operation | Required control |
|---|---|
| Login and password reset | Strict abuse throttling |
| Workspace creation | Per-user quota |
| Invitations | Per-workspace and per-user limits |
| Application creation | Workspace plan quota |
| APK upload | Size, storage, and upload-rate limits |
| Scan creation | Per-workspace and global concurrency caps |
| Report generation | Per-workspace queue/concurrency limits |
| Search and list | Request rate and bounded pagination |
| Artifact/report download | Authorization and download-rate controls |

The actual numeric limits are deployment and pricing decisions. They must be configurable, observable, and documented. Do not hardcode plan limits in controllers.

Return `429 Too Many Requests` with a safe error code and, where appropriate, `Retry-After`.

---

## 23. Error Code Catalogue

Use stable application error codes.

| Code | Meaning | Typical HTTP |
|---|---|---:|
| `AUTHENTICATION_REQUIRED` | No valid authentication | 401 |
| `INVALID_CREDENTIALS` | Authentication failed | 401 |
| `SESSION_EXPIRED` | Session expired | 401 |
| `WORKSPACE_ACCESS_DENIED` | No workspace access | 403 or 404 |
| `PERMISSION_DENIED` | Role lacks permission | 403 |
| `RESOURCE_NOT_FOUND` | Resource unavailable or not found | 404 |
| `VALIDATION_ERROR` | Input validation failed | 400 or 422 |
| `UNSUPPORTED_PLATFORM` | Platform not supported | 422 |
| `UNSUPPORTED_SCAN_ENGINE` | Requested engine not enabled | 422 |
| `INVALID_RESOURCE_STATE` | Operation not allowed in current state | 409 |
| `IDEMPOTENCY_CONFLICT` | Same key used with different request | 409 |
| `QUOTA_EXCEEDED` | Workspace quota exceeded | 429 or 403 by policy |
| `RATE_LIMITED` | Request rate exceeded | 429 |
| `UPLOAD_TOO_LARGE` | Upload exceeds configured limit | 413 |
| `INVALID_APK` | APK validation failed | 422 |
| `ARTIFACT_NOT_READY` | Artifact not validated or available | 409 |
| `SCAN_NOT_CANCELLABLE` | Scan is terminal or cannot be cancelled | 409 |
| `SCAN_ENGINE_UNAVAILABLE` | Required scanner unavailable | 503 |
| `SCAN_TIMEOUT` | Scan exceeded execution time | 504 |
| `REPORT_NOT_READY` | Report generation incomplete | 409 |
| `VERIFICATION_EVIDENCE_INSUFFICIENT` | Evidence does not support requested outcome | 422 |
| `INTERNAL_ERROR` | Unexpected server failure | 500 |

The same code must retain the same meaning across endpoints. Do not expose internal exception names as public error codes.

---

## 24. DTO and Validation Rules

### 24.1 General validation

- Validate all path parameters as UUIDs where applicable.
- Validate enum values against server-defined enums.
- Enforce string length limits.
- Trim and normalize user-facing names where appropriate.
- Reject malformed timestamps.
- Reject unknown properties on sensitive mutation DTOs where practical.
- Enforce array length and nested object limits.
- Validate referenced IDs against the active workspace.
- Avoid coercing ambiguous values silently.

### 24.2 Server-managed fields

Clients must not submit or mutate these fields:

- `id`
- `workspaceId` on nested resources
- `createdAt`
- `updatedAt`
- `queuedAt`
- `startedAt`
- `completedAt`
- `failedAt`
- `artifactSha256` as authoritative value
- `sourceEngine` or engine version as authoritative scan provenance
- `firstDetectedAt`
- `lastDetectedAt`
- `verifiedFixedAt`
- `requestedById`
- Internal storage object keys
- Worker status and execution metadata

Some values may be accepted as hints or declarations, but the server must calculate or verify authoritative values.

### 24.3 Safe text fields

Validate and bound:
- Application names and descriptions.
- Finding comments and reviewer notes.
- Remediation descriptions.
- Report titles or labels.
- Search strings.

Render all user- and scanner-controlled text safely. Validation is not a substitute for output encoding.

---

## 25. OpenAPI and Swagger Requirements

NestJS must generate OpenAPI documentation from DTOs and endpoint metadata.

### 25.1 Documentation requirements

For every endpoint document:
- Summary and description.
- Authentication requirement.
- Required permission.
- Path and query parameters.
- Request DTO.
- Response DTO.
- Success status.
- Error responses.
- Pagination/filter semantics.
- Idempotency behaviour where applicable.
- Whether the operation is synchronous or asynchronous.

### 25.2 Schema rules

- Use explicit DTO classes or schema definitions.
- Define enums centrally and reuse them.
- Mark nullable and optional fields accurately.
- Provide examples that do not contain real customer data or secrets.
- Do not expose internal database-only fields.
- Document upload/download content types separately from JSON.
- Keep generated API documentation in sync with implementation.

### 25.3 Swagger exposure

- Development may expose Swagger UI openly.
- Production Swagger access must follow the product's operational policy; it should be authenticated or otherwise restricted if it exposes non-public operational details.
- Never expose internal worker routes in the public Swagger document.
- Do not include secrets or real signed URLs in examples.

---

## 26. NestJS Implementation Architecture

Suggested module boundaries:

```text
apps/api/src/
  auth/
  users/
  workspaces/
    workspaces.controller.ts
    workspaces.service.ts
    workspace-members.controller.ts
    workspace-members.service.ts
  applications/
  app-versions/
  artifacts/
  uploads/
  scans/
  scan-engines/
  findings/
  evidence/
  remediation/
  verification/
  reports/
  audit/
  common/
    decorators/
    guards/
    filters/
    interceptors/
    pipes/
    pagination/
    errors/
    idempotency/
  infrastructure/
    database/
    redis/
    object-storage/
    queue/
```

### 26.1 Controllers

Controllers must:
- Define routes.
- Apply authentication and permission guards.
- Parse and validate DTOs.
- Call application services.
- Return documented response DTOs.

Controllers must not:
- Contain complex domain workflows.
- Build raw Prisma queries.
- Trust client workspace identifiers.
- Directly enqueue a scan before its database transaction is safely persisted.
- Construct storage URLs without authorization.

### 26.2 Services

Services own business rules and transactions.

Examples:
- `WorkspaceAuthorizationService`
- `ApplicationService`
- `ArtifactUploadService`
- `ScanService`
- `FindingService`
- `VerificationService`
- `ReportService`

### 26.3 Repositories

Tenant-owned repository methods should require tenant context.

Illustrative pattern:

```ts
interface TenantContext {
  workspaceId: string;
  userId: string;
  permissions: string[];
}

interface FindingRepository {
  findById(
    context: TenantContext,
    findingId: string
  ): Promise<Finding | null>;
}
```

Avoid public repository methods such as `findById(id)` for tenant-owned entities. Internal unscoped methods, if needed, must be private to tightly controlled system workflows.

### 26.4 Guards and policies

Implement:
- Authentication guard.
- Workspace membership guard or resolver.
- Permission guard.
- Resource ownership checks in service/repository operations.
- Rate-limit and quota guards where appropriate.

A guard checking membership at the route level does not replace verifying that the requested finding/application/scan belongs to that workspace.

### 26.5 Transactions

Use database transactions for operations that must change together:

- Create scan + idempotency record + outbox event.
- Update finding + finding history + audit event.
- Create verification + update finding lifecycle + history + audit event.
- Change membership role + audit event.
- Complete upload validation + update artifact/version state + audit event.

Do not attempt to make PostgreSQL and Redis atomic in one ordinary transaction. Use a transactional outbox for reliable queue publication.

---

## 27. Frontend Integration Contract

### 27.1 API client

The Next.js application should use one typed API client layer.

Suggested structure:

```text
apps/web/src/
  lib/
    api/
      client.ts
      errors.ts
      auth.ts
      workspaces.ts
      applications.ts
      versions.ts
      uploads.ts
      scans.ts
      findings.ts
      remediation.ts
      verification.ts
      reports.ts
```

Requirements:
- Centralize base URL and authentication handling.
- Centralize error parsing.
- Use generated OpenAPI types or shared contracts where practical.
- Avoid duplicating backend enums manually.
- Do not call the database or storage provider directly from the browser.
- Do not store long-lived credentials in local storage.
- Clear cached workspace data on workspace switch or logout.

### 27.2 Asynchronous scan UX

The frontend must:
1. Submit scan creation with an idempotency key.
2. Receive a scan ID and `QUEUED` state.
3. Display queued/running/terminal state.
4. Poll the scan endpoint with sensible backoff, or use a future authenticated event channel.
5. Stop polling on terminal state.
6. Show safe failure messages and warnings.
7. Fetch scan-specific findings after completion.
8. Distinguish engine failure, partial analysis, validation failure, and successful completion.

Do not keep the initial HTTP request open while scanning.

### 27.3 Upload UX

The frontend must:
1. Create an application version.
2. Request an upload intent.
3. Upload bytes to the signed URL.
4. Call upload completion.
5. Display validation state.
6. Allow scan creation only when the version is `READY`.

The frontend must not treat a successful object-storage PUT as proof that the APK is valid.

---

## 28. Testing Requirements

### 28.1 Unit tests

Test:
- DTO validation.
- Permission policy.
- Lifecycle transition rules.
- Idempotency behaviour.
- Finding normalization contracts.
- Verification eligibility.
- Error mapping.
- Pagination validation.

### 28.2 Integration tests

Test:
- Workspace-scoped database queries.
- Parent-child tenant consistency.
- Upload intent ownership.
- Upload completion validation.
- Scan creation transaction and outbox publication.
- Queue retry and duplicate handling.
- Scanner output schema validation.
- Finding history and audit atomicity.
- Report authorization and download URL expiry.
- Worker authentication and narrow permissions.

### 28.3 End-to-end tests

Critical user journeys:
1. Register/login and create workspace.
2. Invite a developer and verify role enforcement.
3. Create an Android application.
4. Create a version and upload a valid APK.
5. Reject an invalid or oversized APK.
6. Start a scan and view its lifecycle.
7. Review findings and evidence.
8. Assign and update remediation.
9. Retest with a new version.
10. Record fixed, still-vulnerable, and inconclusive outcomes.
11. Generate and download a report.
12. Verify that a second workspace cannot access any first-workspace resource.

### 28.4 Security tests

At minimum:
- Broken object-level authorization.
- Cross-tenant access by changing UUIDs.
- Mass assignment.
- Stored/reflected XSS.
- CSRF where cookie sessions are used.
- Rate-limit bypass.
- Signed URL misuse and expiry.
- Replay of idempotent operations.
- Worker route exposure.
- Scanner output injection.
- Report access control.
- Audit-log tampering attempts.

---

## 29. API Acceptance Criteria

| ID | Requirement | Acceptance evidence |
|---|---|---|
| API-001 | All public endpoints are under `/api/v1` | Route inventory |
| API-002 | All protected endpoints require authentication | Automated auth tests |
| API-003 | All tenant resources are workspace-scoped | Cross-tenant integration tests |
| API-004 | Permission checks are enforced server-side | Role matrix tests |
| API-005 | DTO validation covers all external input | Validation tests |
| API-006 | Responses use documented DTOs | Contract tests |
| API-007 | Errors use stable codes and envelope | Error contract tests |
| API-008 | Collections have bounded pagination | Pagination tests |
| API-009 | Upload uses private, short-lived scoped URLs | Storage integration tests |
| API-010 | Server verifies APK hash and structure | Upload tests |
| API-011 | Only READY versions can be scanned | State-transition tests |
| API-012 | Scan creation is asynchronous and idempotent | Queue integration tests |
| API-013 | Database and queue publication use reliable outbox flow | Failure/recovery tests |
| API-014 | Scan lifecycle is persisted in PostgreSQL | State tests |
| API-015 | Scanner provenance is exposed safely | API response tests |
| API-016 | Persistent findings are distinct from scan occurrences | Contract and database tests |
| API-017 | Evidence grade is distinct from severity | Schema tests |
| API-018 | Finding updates create history and audit records | Transaction tests |
| API-019 | Verification cannot mark a finding fixed without adequate evidence | Domain tests |
| API-020 | Report downloads require authorization | Access-control tests |
| API-021 | Worker endpoints are not publicly exposed | Deployment and route tests |
| API-022 | OpenAPI documentation matches implementation | CI contract check |
| API-023 | No secrets or internal stack traces appear in responses | Security tests |
| API-024 | Critical user journeys pass end-to-end | E2E test suite |

---

## 30. Implementation Order

Implement in this order to reduce rework and keep security boundaries in place:

### Phase 1 — API foundation
- API bootstrap and `/api/v1`.
- Global validation pipe.
- Standard response/error handling.
- Authentication integration.
- Workspace context and authorization.
- OpenAPI setup.
- Request correlation and structured logging.

### Phase 2 — Workspace and application management
- Workspace endpoints.
- Membership and invitation endpoints.
- Application endpoints.
- Application version endpoints.
- Tenant-scoped repository patterns.

### Phase 3 — Artifact upload
- Private storage adapter.
- Upload intent and signed URL flow.
- Upload completion.
- APK validation and SHA-256 calculation.
- Version lifecycle transitions.
- Artifact access authorization.

### Phase 4 — Scan orchestration
- Scan creation.
- Idempotency.
- Transactional outbox.
- BullMQ dispatch.
- Worker authentication.
- Scan status and cancellation.
- Engine-run metadata.

### Phase 5 — Findings and evidence
- Finding list/detail.
- Scan occurrence endpoints.
- Evidence endpoints.
- Finding updates and history.
- Taxonomy code representation.

### Phase 6 — Remediation and verification
- Remediation lifecycle.
- Comments.
- Verification attempts.
- Evidence requirements.
- Finding lifecycle side effects.

### Phase 7 — Reports and operations
- Report generation jobs.
- Report status and download.
- Audit-log query.
- Rate limits and quotas.
- Contract, security, and end-to-end tests.

Do not implement scanner-specific endpoints before the worker trust boundary and internal communication model are established.

---

## 31. Open API Decisions

The following decisions must be finalized before production implementation:

| Decision | Required outcome |
|---|---|
| Authentication provider | Provider and exact public auth routes |
| Session strategy | Cookie session or bearer-token strategy |
| Workspace slug rules | Normalization and uniqueness policy |
| API hostname | Local, staging, and production origins |
| Upload provider | Signed upload method and provider constraints |
| Upload limits | Maximum APK and archive limits |
| Scan profiles | Supported profiles and exact engine sets |
| Scan concurrency | Per-workspace and global limits |
| Partial scan semantics | How optional/required engine failures affect overall status |
| Event updates | Polling first; later SSE/WebSocket if justified |
| Report scope | Exact supported application, scan, and workspace report types |
| Pagination | Offset or cursor for each high-volume collection |
| Idempotency retention | Key storage and expiry |
| API compatibility | Deprecation and version-support policy |

Do not invent provider-specific authentication routes, upload headers, or deployment URLs before the relevant provider is selected.

---

## 32. Definition of Done

The AppGuard API MVP is complete when:

- Public endpoints are versioned under `/api/v1`.
- Authentication and workspace authorization are consistently enforced.
- All request and response DTOs are validated and documented.
- Application and version management works.
- APK upload uses private storage and server-side validation.
- Only validated `READY` versions can be scanned.
- Scan creation is asynchronous, idempotent, and transactionally reliable.
- Worker communication is authenticated and restricted.
- Scan state and engine provenance are persisted.
- Findings and scan occurrences are represented separately.
- Evidence, severity, exploitability, validation, and lifecycle status remain distinct.
- Remediation and verification transitions follow domain rules.
- Reports are generated asynchronously and downloaded through authorized access.
- Audit events are created for security-significant mutations.
- Cross-tenant, permission, validation, and lifecycle tests pass.
- OpenAPI documentation matches the deployed API.

**API principle:** The API is the enforcement boundary for AppGuard's security and domain rules. The frontend may guide users, but it must never be trusted to enforce authorization, artifact validity, scan state, evidence quality, or verified remediation.

---

## 33. Phase 2 repository implementation baseline

The current runnable backend is under `apps/api` and `packages/database`. It uses PostgreSQL/Prisma and the canonical tenant-prefixed routes from section 8.1. `GET /api/v1/auth/me` and the compatibility alias `GET /api/v1/users/me` return the authenticated profile. API errors are sanitized and carry a request ID; collection routes cap `pageSize` at 100. Swagger is available at `/api/v1/docs` outside production and is disabled in production.

Authentication is local email/password with bcrypt password hashes, 15-minute HS256 bearer tokens, and server-side revocable sessions. Configure `AUTH_SECRET` to at least 32 random characters. Password reset and invitation tokens are single-use, stored as hashes, and sent through configured SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM`, optional paired credentials); their secrets are never returned by the API. Without SMTP configuration, these email-dependent operations return `503 EMAIL_DELIVERY_UNAVAILABLE`.

The current storage adapter accepts one direct `PUT` to the returned `/api/v1/uploads/:uploadId/content` URL. The `Authorization: Upload <capability>` header is one-use in practice because upload state moves from `PENDING` after successful receipt; it expires after 15 minutes. Artifacts are held in private local storage, streamed to disk with a hard byte limit, hashed server-side, and checked for ZIP traversal/symlink/resource-limit violations and an `AndroidManifest.xml` entry before the version becomes `READY`. The client-supplied MIME type and hash are not trusted. Downloads are streamed through the authenticated API after workspace authorization.

Scan and report acceptance is durable: the database row and outbox event commit together, and `202` means queued—not completed. A dedicated scanner/report worker, queue publisher, Android signing verification, APK package/version extraction, raw scanner output archival, report renderer, and expired-file cleanup are not included in this repository baseline. Until those isolated workers are deployed, scans/reports remain queued; the API does not claim analysis or report generation succeeded. The authenticated internal worker callbacks are under `/api/v1/internal/v1` and require a separate `WORKER_TOKEN`; production networking must also restrict them. A completed scan callback must supply extracted package/version metadata matching the registered version, normalized findings, evidence provenance, and a terminal result. Report download returns `409` until a worker has stored a completed report artifact.

`npm run api:build` and `npm run api:test` build and test the backend. See `apps/api/README.md` for local PostgreSQL, Mailpit, migration, and run instructions.
