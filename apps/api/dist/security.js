"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.canWrite = canWrite;
exports.canAdminister = canAdminister;
exports.canTransitionScan = canTransitionScan;
exports.canTransitionFinding = canTransitionFinding;
exports.canTransitionRemediation = canTransitionRemediation;
exports.sha256 = sha256;
exports.redactSensitiveText = redactSensitiveText;
exports.opaqueToken = opaqueToken;
exports.safeEqual = safeEqual;
exports.signAccessToken = signAccessToken;
exports.verifyAccessToken = verifyAccessToken;
exports.stableFingerprint = stableFingerprint;
const node_crypto_1 = require("node:crypto");
const writes = new Set(["OWNER", "ADMIN", "DEVELOPER"]);
const administrators = new Set(["OWNER", "ADMIN"]);
const scanTransitions = {
    QUEUED: ["UPLOAD_VALIDATING", "CANCELLED", "FAILED"],
    UPLOAD_VALIDATING: ["EXTRACTING_METADATA", "FAILED", "CANCELLED", "TIMED_OUT"],
    EXTRACTING_METADATA: ["RUNNING", "FAILED", "CANCELLED", "TIMED_OUT"],
    RUNNING: ["COMPLETED", "FAILED", "CANCELLED", "TIMED_OUT"],
    COMPLETED: [],
    FAILED: [],
    CANCELLED: [],
    TIMED_OUT: [],
};
const findingTransitions = {
    OPEN: ["ACCEPTED_RISK", "FALSE_POSITIVE", "INCONCLUSIVE", "ARCHIVED"],
    ACCEPTED_RISK: ["OPEN", "ARCHIVED"],
    FIXED: ["OPEN", "ARCHIVED"],
    FALSE_POSITIVE: ["OPEN", "ARCHIVED"],
    INCONCLUSIVE: ["OPEN", "ACCEPTED_RISK", "FALSE_POSITIVE", "ARCHIVED"],
    ARCHIVED: ["OPEN"],
};
const remediationTransitions = {
    OPEN: ["IN_PROGRESS", "BLOCKED", "CANCELLED"],
    IN_PROGRESS: ["OPEN", "BLOCKED", "READY_FOR_VERIFICATION", "CANCELLED"],
    BLOCKED: ["OPEN", "IN_PROGRESS", "CANCELLED"],
    READY_FOR_VERIFICATION: ["IN_PROGRESS", "COMPLETED", "CANCELLED"],
    COMPLETED: [],
    CANCELLED: ["OPEN"],
};
function canWrite(role) {
    return writes.has(role);
}
function canAdminister(role) {
    return administrators.has(role);
}
function canTransitionScan(from, to) {
    return scanTransitions[from]?.includes(to) ?? false;
}
function canTransitionFinding(from, to) {
    return findingTransitions[from]?.includes(to) ?? false;
}
function canTransitionRemediation(from, to) {
    return remediationTransitions[from]?.includes(to) ?? false;
}
function sha256(value) {
    return (0, node_crypto_1.createHash)("sha256").update(value).digest("hex");
}
function redactSensitiveText(value, max) {
    if (value.length > max)
        throw new Error("Sensitive text exceeds the allowed maximum.");
    return value
        .replace(/\b(password|secret|token|authorization|api[_-]?key)\s*[=:]\s*(?:"[^"]*"|'[^']*'|(?:Bearer\s+)?[^\s,;]+)/gi, "$1=[REDACTED]")
        .replace(/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g, "[REDACTED]")
        .replace(/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g, "[REDACTED]")
        .replace(/\b(?:[A-Za-z0-9_-]{24,}\.[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]{10,})\b/g, "[REDACTED]")
        .slice(0, max);
}
function opaqueToken(bytes = 32) {
    return (0, node_crypto_1.randomBytes)(bytes).toString("base64url");
}
function safeEqual(left, right) {
    const a = Buffer.from(left);
    const b = Buffer.from(right);
    return a.length === b.length && (0, node_crypto_1.timingSafeEqual)(a, b);
}
function signAccessToken(secret, userId, sessionId, expiresAt) {
    const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
    const payload = Buffer.from(JSON.stringify({ sub: userId, sid: sessionId, iss: "appguard-api", aud: "appguard-web", exp: expiresAt })).toString("base64url");
    const signingInput = `${header}.${payload}`;
    const signature = (0, node_crypto_1.createHmac)("sha256", secret).update(signingInput).digest("base64url");
    return `${signingInput}.${signature}`;
}
function verifyAccessToken(token, secret, now = Math.floor(Date.now() / 1000)) {
    const parts = token.split(".");
    if (parts.length !== 3)
        return null;
    const [header, payload, signature] = parts;
    const expected = (0, node_crypto_1.createHmac)("sha256", secret)
        .update(`${header}.${payload}`)
        .digest("base64url");
    if (!safeEqual(signature, expected))
        return null;
    try {
        const decodedHeader = JSON.parse(Buffer.from(header, "base64url").toString("utf8"));
        const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
        if (decodedHeader.alg !== "HS256" ||
            decodedHeader.typ !== "JWT" ||
            claims.iss !== "appguard-api" ||
            claims.aud !== "appguard-web" ||
            !claims.sub ||
            !claims.sid ||
            typeof claims.exp !== "number" ||
            claims.exp <= now) {
            return null;
        }
        return { userId: claims.sub, sessionId: claims.sid };
    }
    catch {
        return null;
    }
}
function stableFingerprint(value) {
    return sha256([
        "appguard-fingerprint-v1",
        value.packageName.trim().toLowerCase(),
        value.engine.trim().toLowerCase(),
        value.ruleId.trim(),
        value.component?.trim() ?? "",
        value.location?.trim() ?? "",
    ].join("\0"));
}
