import assert from "node:assert/strict";
import test from "node:test";
import { HttpException } from "@nestjs/common";
import { validate } from "class-validator";
import { ApiController } from "../src/api.controller";
import { CommentDto, CreateApplicationDto } from "../src/dto";
import {
  canAdminister,
  canTransitionFinding,
  canTransitionRemediation,
  canTransitionScan,
  canWrite,
  redactSensitiveText,
  signAccessToken,
  stableFingerprint,
  verifyAccessToken,
} from "../src/security";
import type { DatabaseService } from "../src/database.service";
import { ensureDevelopmentAdmin } from "../src/database.service";

test("bearer sessions reject tampering, expiry, and wrong claims", () => {
  const secret = "test-only-secret-that-is-long-enough-for-hmac";
  const token = signAccessToken(secret, "user-1", "session-1", 2000);
  assert.deepEqual(verifyAccessToken(token, secret, 1000), { userId: "user-1", sessionId: "session-1" });
  assert.equal(verifyAccessToken(token, secret, 2000), null);
  assert.equal(verifyAccessToken(`${token.slice(0, -1)}x`, secret, 1000), null);
  assert.equal(verifyAccessToken(token, "different-secret-that-is-also-long-enough", 1000), null);
});

test("workspace role policy separates read, write, and administration", () => {
  assert.equal(canWrite("VIEWER"), false);
  assert.equal(canWrite("DEVELOPER"), true);
  assert.equal(canAdminister("DEVELOPER"), false);
  assert.equal(canAdminister("ADMIN"), true);
});

test("scan, finding, and remediation transitions reject terminal or skipped states", () => {
  assert.equal(canTransitionScan("QUEUED", "UPLOAD_VALIDATING"), true);
  assert.equal(canTransitionScan("QUEUED", "COMPLETED"), false);
  assert.equal(canTransitionScan("COMPLETED", "RUNNING"), false);
  assert.equal(canTransitionFinding("OPEN", "ACCEPTED_RISK"), true);
  assert.equal(canTransitionFinding("OPEN", "FIXED"), false);
  assert.equal(canTransitionRemediation("OPEN", "IN_PROGRESS"), true);
  assert.equal(canTransitionRemediation("COMPLETED", "IN_PROGRESS"), false);
});

test("finding fingerprints are stable and include scanner rule context", () => {
  const context = { packageName: "com.example.app", engine: "MOBSF", ruleId: "NET-01", location: "manifest.xml:4" };
  assert.equal(stableFingerprint(context), stableFingerprint({ ...context }));
  assert.notEqual(stableFingerprint(context), stableFingerprint({ ...context, ruleId: "NET-02" }));
});

test("sensitive evidence values are redacted before persistence", () => {
  const text = "password=correct-horse secret: hidden token: abcdefghijklmnopqrstuvwxyz Authorization=Bearer xyz";
  const redacted = redactSensitiveText(text, 1000);
  assert.doesNotMatch(redacted, /correct-horse|hidden|Bearer|xyz/i);
  assert.match(redacted, /\[REDACTED\]/);
  assert.throws(() => redactSensitiveText("oversized", 3), /exceeds the allowed maximum/);
});

test("worker claims are atomic and only claim a queued scan once", async () => {
  const originalToken = process.env.WORKER_TOKEN;
  const secret = "test-worker-token-that-is-long-enough-for-validation";
  process.env.WORKER_TOKEN = secret;
  const scan = {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    workspaceId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    applicationId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    versionId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
    scanProfile: "STANDARD",
    engines: ["MOBSF"],
    application: { id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", name: "Test", packageName: null },
    version: { id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd", versionName: "1.0", versionCode: 1 },
    artifact: { id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee", storageKey: "artifact.apk", sha256: "a".repeat(64), actualSize: 1n, status: "AVAILABLE" },
  };
  const updates: Record<string, unknown>[] = [];
  const transaction = {
    scan: {
      updateMany: async (input: Record<string, unknown>) => {
        updates.push(input);
        return { count: 1 };
      },
    },
    outboxEvent: { create: async () => undefined },
    auditLog: { create: async () => undefined },
  };
  const database = {
    scan: { findFirst: async () => scan },
    $transaction: async (callback: (tx: typeof transaction) => Promise<unknown>) => callback(transaction),
  };
  try {
    const controller = new ApiController(database as unknown as DatabaseService);
    const result = await controller.nextWorkerScan({
      headers: { authorization: `Bearer ${secret}` },
    } as unknown as Request);
    assert.equal((result as { scan: { id: string } }).scan.id, scan.id);
    assert.deepEqual(updates[0], {
      where: { id: scan.id, status: "QUEUED" },
      data: { status: "UPLOAD_VALIDATING", startedAt: updates[0].data && (updates[0].data as Record<string, unknown>).startedAt },
    });
    assert.ok((updates[0].data as Record<string, unknown>).startedAt instanceof Date);
  } finally {
    if (originalToken === undefined) delete process.env.WORKER_TOKEN;
    else process.env.WORKER_TOKEN = originalToken;
  }
});

test("workspace-scoped finding lookup does not return another tenant's resource", async () => {
  const queries: Record<string, unknown>[] = [];
  const database = {
    workspaceMember: {
      findFirst: async ({ where }: { where: Record<string, unknown> }) => {
        assert.equal(where.workspaceId, "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
        return { role: "DEVELOPER" };
      },
    },
    finding: {
      findFirst: async ({ where }: { where: Record<string, unknown> }) => {
        queries.push(where);
        return null;
      },
    },
  };
  const controller = new ApiController(database as unknown as DatabaseService);
  await assert.rejects(
    controller.getFinding(
      { id: "user-1", sessionId: "session-1", email: "a@example.test", name: "User" },
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    ),
    (error: unknown) => error instanceof HttpException && error.getStatus() === 404,
  );
  assert.deepEqual(queries[0], {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    workspaceId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  });
});

test("DTO validation rejects unsupported platforms and unexpected fields", async () => {
  const dto = Object.assign(new CreateApplicationDto(), {
    name: "Example",
    platform: "IOS",
    workspaceId: "attacker-controlled",
  });
  const errors = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });
  assert.ok(errors.some((error) => error.property === "platform"));
  assert.ok(errors.some((error) => error.property === "workspaceId"));
});

test("finding comments stay workspace-scoped and are created by the authenticated user", async () => {
  const calls: Record<string, unknown>[] = [];
  const database = {
    workspaceMember: {
      findFirst: async () => ({ role: "DEVELOPER" }),
    },
    finding: {
      findFirst: async ({ where }: { where: Record<string, unknown> }) => {
        calls.push(where);
        return { id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb" };
      },
    },
    findingComment: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        calls.push(data);
        return { id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", ...data };
      },
    },
    auditLog: {
      create: async () => ({ id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd" }),
    },
  };
  const controller = new ApiController(database as unknown as DatabaseService);
  const result = await controller.addFindingComment(
    { id: "user-1", sessionId: "session-1", email: "a@example.test", name: "User" },
    "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    Object.assign(new CommentDto(), { body: "Keep the implementation notes with the finding." }),
    { id: "req-1" } as never,
  );
  assert.equal(result.authorId, "user-1");
  assert.equal(result.body, "Keep the implementation notes with the finding.");
  assert.deepEqual(calls[0], {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    workspaceId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  });
});

test("duplicate terminal worker results are replay-safe", async () => {
  const database = {
    scan: {
      findUnique: async () => ({
        id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        status: "COMPLETED",
      }),
    },
    scanFinding: {
      count: async () => 3,
    },
  };
  process.env.WORKER_TOKEN = "test-only-worker-secret-that-is-long-enough";
  const controller = new ApiController(database as unknown as DatabaseService);
  const result = await controller.workerResults(
    "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    Object.assign(new (class {})(), { status: "COMPLETED", findings: [] }),
    { headers: { authorization: `Bearer ${process.env.WORKER_TOKEN}` } } as never,
  );
  assert.deepEqual(result, {
    scanId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    status: "COMPLETED",
    findingCount: 3,
  });
});

test("development admin seeding is disabled in production", async () => {
  const originalEnvironment = {
    NODE_ENV: process.env.NODE_ENV,
    ENABLE_DEV_ADMIN: process.env.ENABLE_DEV_ADMIN,
  };
  let calls = 0;
  try {
    process.env.NODE_ENV = "production";
    process.env.ENABLE_DEV_ADMIN = "true";
    await ensureDevelopmentAdmin({
      user: { upsert: async () => { calls += 1; return {}; } },
    } as never);
    assert.equal(calls, 0);
  } finally {
    if (originalEnvironment.NODE_ENV === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalEnvironment.NODE_ENV;
    if (originalEnvironment.ENABLE_DEV_ADMIN === undefined) delete process.env.ENABLE_DEV_ADMIN;
    else process.env.ENABLE_DEV_ADMIN = originalEnvironment.ENABLE_DEV_ADMIN;
  }
});

test("development admin seeding creates owner membership", async () => {
  const originalEnvironment = {
    NODE_ENV: process.env.NODE_ENV,
    ENABLE_DEV_ADMIN: process.env.ENABLE_DEV_ADMIN,
  };
  const calls: Record<string, unknown>[] = [];
  try {
    process.env.NODE_ENV = "development";
    process.env.ENABLE_DEV_ADMIN = "true";
    process.env.DEV_ADMIN_EMAIL = "admin@appguard.local";
    process.env.DEV_ADMIN_PASSWORD = "Dev-Admin-2027!";
    process.env.DEV_ADMIN_NAME = "Local Administrator";
    process.env.DEV_ADMIN_WORKSPACE_SLUG = "local-admin";
    await ensureDevelopmentAdmin({
      user: {
        upsert: async ({ where, create, update }: { where: unknown; create: unknown; update: unknown }) => {
          calls.push({ model: "user", where, create, update });
          return { id: "user-1", email: "admin@appguard.local" };
        },
      },
      workspace: {
        upsert: async ({ where, create, update }: { where: unknown; create: unknown; update: unknown }) => {
          calls.push({ model: "workspace", where, create, update });
          return { id: "workspace-1" };
        },
      },
      workspaceMember: {
        upsert: async ({ where, create, update }: { where: unknown; create: unknown; update: unknown }) => {
          calls.push({ model: "workspaceMember", where, create, update });
          return { id: "member-1" };
        },
      },
    } as never);
    assert.equal(calls.length, 3);
    assert.equal(calls[0].model, "user");
    assert.equal(calls[1].model, "workspace");
    assert.deepEqual((calls[2].create as Record<string, unknown>).role, "OWNER");
  } finally {
    if (originalEnvironment.NODE_ENV === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalEnvironment.NODE_ENV;
    if (originalEnvironment.ENABLE_DEV_ADMIN === undefined) delete process.env.ENABLE_DEV_ADMIN;
    else process.env.ENABLE_DEV_ADMIN = originalEnvironment.ENABLE_DEV_ADMIN;
  }
});
