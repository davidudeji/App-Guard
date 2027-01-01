import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export type WorkspaceRole = "OWNER" | "ADMIN" | "DEVELOPER" | "VIEWER";
export type ScanStatus =
  | "QUEUED"
  | "UPLOAD_VALIDATING"
  | "EXTRACTING_METADATA"
  | "RUNNING"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED"
  | "TIMED_OUT";
export type FindingStatus =
  | "OPEN"
  | "ACCEPTED_RISK"
  | "FIXED"
  | "FALSE_POSITIVE"
  | "INCONCLUSIVE"
  | "ARCHIVED";
export type RemediationStatus =
  | "OPEN"
  | "IN_PROGRESS"
  | "BLOCKED"
  | "READY_FOR_VERIFICATION"
  | "COMPLETED"
  | "CANCELLED";

const writes = new Set<WorkspaceRole>(["OWNER", "ADMIN", "DEVELOPER"]);
const administrators = new Set<WorkspaceRole>(["OWNER", "ADMIN"]);
const scanTransitions: Record<ScanStatus, readonly ScanStatus[]> = {
  QUEUED: ["UPLOAD_VALIDATING", "CANCELLED", "FAILED"],
  UPLOAD_VALIDATING: ["EXTRACTING_METADATA", "FAILED", "CANCELLED", "TIMED_OUT"],
  EXTRACTING_METADATA: ["RUNNING", "FAILED", "CANCELLED", "TIMED_OUT"],
  RUNNING: ["COMPLETED", "FAILED", "CANCELLED", "TIMED_OUT"],
  COMPLETED: [],
  FAILED: [],
  CANCELLED: [],
  TIMED_OUT: [],
};
const findingTransitions: Record<FindingStatus, readonly FindingStatus[]> = {
  OPEN: ["ACCEPTED_RISK", "FALSE_POSITIVE", "INCONCLUSIVE", "ARCHIVED"],
  ACCEPTED_RISK: ["OPEN", "ARCHIVED"],
  FIXED: ["OPEN", "ARCHIVED"],
  FALSE_POSITIVE: ["OPEN", "ARCHIVED"],
  INCONCLUSIVE: ["OPEN", "ACCEPTED_RISK", "FALSE_POSITIVE", "ARCHIVED"],
  ARCHIVED: ["OPEN"],
};
const remediationTransitions: Record<RemediationStatus, readonly RemediationStatus[]> = {
  OPEN: ["IN_PROGRESS", "BLOCKED", "CANCELLED"],
  IN_PROGRESS: ["OPEN", "BLOCKED", "READY_FOR_VERIFICATION", "CANCELLED"],
  BLOCKED: ["OPEN", "IN_PROGRESS", "CANCELLED"],
  READY_FOR_VERIFICATION: ["IN_PROGRESS", "COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: ["OPEN"],
};

export function canWrite(role: WorkspaceRole): boolean {
  return writes.has(role);
}

export function canAdminister(role: WorkspaceRole): boolean {
  return administrators.has(role);
}

export function canTransitionScan(from: ScanStatus, to: ScanStatus): boolean {
  return scanTransitions[from]?.includes(to) ?? false;
}

export function canTransitionFinding(from: FindingStatus, to: FindingStatus): boolean {
  return findingTransitions[from]?.includes(to) ?? false;
}

export function canTransitionRemediation(
  from: RemediationStatus,
  to: RemediationStatus,
): boolean {
  return remediationTransitions[from]?.includes(to) ?? false;
}

export function sha256(value: string | Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}

export function redactSensitiveText(value: string, max: number): string {
  if (value.length > max) throw new Error("Sensitive text exceeds the allowed maximum.");
  return value
    .replace(
      /\b(password|secret|token|authorization|api[_-]?key)\s*[=:]\s*(?:"[^"]*"|'[^']*'|(?:Bearer\s+)?[^\s,;]+)/gi,
      "$1=[REDACTED]",
    )
    .replace(/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g, "[REDACTED]")
    .replace(/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g, "[REDACTED]")
    .replace(/\b(?:[A-Za-z0-9_-]{24,}\.[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]{10,})\b/g, "[REDACTED]")
    .slice(0, max);
}

export function opaqueToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

export function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function signAccessToken(
  secret: string,
  userId: string,
  sessionId: string,
  expiresAt: number,
): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({ sub: userId, sid: sessionId, iss: "appguard-api", aud: "appguard-web", exp: expiresAt }),
  ).toString("base64url");
  const signingInput = `${header}.${payload}`;
  const signature = createHmac("sha256", secret).update(signingInput).digest("base64url");
  return `${signingInput}.${signature}`;
}

export function verifyAccessToken(
  token: string,
  secret: string,
  now = Math.floor(Date.now() / 1000),
): { userId: string; sessionId: string } | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;
  const expected = createHmac("sha256", secret)
    .update(`${header}.${payload}`)
    .digest("base64url");
  if (!safeEqual(signature, expected)) return null;
  try {
    const decodedHeader = JSON.parse(Buffer.from(header, "base64url").toString("utf8")) as {
      alg?: string;
      typ?: string;
    };
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      sub?: string;
      sid?: string;
      iss?: string;
      aud?: string;
      exp?: number;
    };
    if (
      decodedHeader.alg !== "HS256" ||
      decodedHeader.typ !== "JWT" ||
      claims.iss !== "appguard-api" ||
      claims.aud !== "appguard-web" ||
      !claims.sub ||
      !claims.sid ||
      typeof claims.exp !== "number" ||
      claims.exp <= now
    ) {
      return null;
    }
    return { userId: claims.sub, sessionId: claims.sid };
  } catch {
    return null;
  }
}

export function stableFingerprint(value: {
  packageName: string;
  engine: string;
  ruleId: string;
  component?: string;
  location?: string;
}): string {
  return sha256(
    [
      "appguard-fingerprint-v1",
      value.packageName.trim().toLowerCase(),
      value.engine.trim().toLowerCase(),
      value.ruleId.trim(),
      value.component?.trim() ?? "",
      value.location?.trim() ?? "",
    ].join("\0"),
  );
}
