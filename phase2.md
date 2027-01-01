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