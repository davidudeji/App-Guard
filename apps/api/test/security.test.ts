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
  assert.doesNotMatch(redacted, /correct-horse|hidden|Bearer xyz|authorization=/i);
  assert.match(redacted, /\[REDACTED\]/);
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
