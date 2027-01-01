import { createWriteStream } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import { mkdtemp, mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { runMobSfScan } from "./mobsf.js";

type WorkerScan = {
  id: string;
  workspaceId: string;
  applicationId: string;
  versionId: string;
  scanProfile: string;
  engines: string[];
  artifact: { id: string; sha256: string; size: string | null };
  application: { packageName: string | null };
  version: { versionName: string; versionCode: number };
};

const apiBase = (process.env.APPGUARD_API_URL ?? "http://127.0.0.1:4000/api/v1").replace(/\/$/, "");
const workerToken = process.env.WORKER_TOKEN;
const configuredPollMs = Number(process.env.WORKER_POLL_MS ?? "5000");
const pollMs =
  Number.isFinite(configuredPollMs) && configuredPollMs >= 1000
    ? Math.min(configuredPollMs, 60_000)
    : 5000;

function authHeaders(extra: Record<string, string> = {}): Record<string, string> {
  return { Authorization: `Bearer ${workerToken ?? ""}`, ...extra };
}

async function* responseChunks(
  stream: ReadableStream<Uint8Array>,
): AsyncGenerator<Uint8Array> {
  const reader = stream.getReader();
  let complete = false;
  try {
    while (true) {
      const result = await reader.read();
      if (result.done) {
        complete = true;
        return;
      }
      yield result.value;
    }
  } finally {
    if (!complete) await reader.cancel();
    reader.releaseLock();
  }
}

async function postJson(path: string, body: object): Promise<Response> {
  return fetch(`${apiBase}/${path}`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(body),
  });
}

async function stage(scanId: string, status: string): Promise<void> {
  const response = await postJson(`internal/v1/scans/${scanId}/stage`, { status });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Unable to move scan to ${status}: ${text.slice(0, 300)}`);
  }
}

async function downloadArtifact(scan: WorkerScan, destination: string): Promise<void> {
  const response = await fetch(`${apiBase}/internal/v1/scans/${scan.id}/artifact`, {
    headers: authHeaders(),
  });
  if (!response.ok || !response.body) {
    throw new Error("Unable to download the private APK artifact.");
  }
  if (response.headers.get("x-artifact-sha256") !== scan.artifact.sha256) {
    throw new Error("The artifact hash did not match the scan record.");
  }

  const hash = createHash("sha256");
  let received = 0;
  const verifier = new Transform({
    transform(chunk: Uint8Array, _encoding, callback) {
      received += chunk.byteLength;
      hash.update(chunk);
      callback(null, chunk);
    },
  });
  try {
    await pipeline(
      Readable.from(responseChunks(response.body)),
      verifier,
      createWriteStream(destination, { flags: "wx", mode: 0o600 }),
    );
    if (
      (scan.artifact.size !== null && received !== Number(scan.artifact.size)) ||
      hash.digest("hex") !== scan.artifact.sha256
    ) {
      throw new Error("The downloaded APK failed size or SHA-256 verification.");
    }
  } catch (error) {
    await rm(destination, { force: true });
    throw error;
  }
}

async function submitResult(scanId: string, body: object): Promise<void> {
  const response = await postJson(`internal/v1/scans/${scanId}/results`, body);
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Unable to submit worker results: ${text.slice(0, 300)}`);
  }
}

async function processScan(scan: WorkerScan): Promise<void> {
  if (!workerToken || workerToken.length < 32) {
    throw new Error("WORKER_TOKEN must contain at least 32 characters.");
  }
  const workDir = await mkdtemp(join(tmpdir(), "appguard-worker-"));
  const apkPath = join(workDir, `${randomUUID()}.apk`);
  try {
    await downloadArtifact(scan, apkPath);
    await stage(scan.id, "EXTRACTING_METADATA");
    await stage(scan.id, "RUNNING");
    if (scan.engines.length !== 1 || scan.engines[0] !== "MOBSF" || !process.env.MOBSF_API_URL || !process.env.MOBSF_API_KEY) {
      await submitResult(scan.id, {
        status: "FAILED",
        warnings: ["MobSF integration is not configured for this worker."],
        engineRuns: (scan.engines as string[]).map((engineName) => ({
          engineName,
          engineVersion: process.env.SCANNER_WORKER_VERSION ?? "0.1.0",
          status: "FAILED",
          warnings: ["No scanner backend was configured."],
        })),
      });
      return;
    }
    const result = await runMobSfScan(
      apkPath,
      `${scan.applicationId}.apk`,
      scan.application.packageName ?? "",
      process.env.MOBSF_API_URL,
      process.env.MOBSF_API_KEY,
    );
    await submitResult(scan.id, {
      status: "COMPLETED",
      packageName: result.packageName,
      versionName: result.versionName,
      versionCode: result.versionCode,
      findings: result.findings,
      warnings: [],
      engineRuns: [{
        engineName: "MOBSF",
        engineVersion: process.env.MOBSF_VERSION ?? "unknown",
        status: "COMPLETED",
      }],
    });
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }
}

async function poll(): Promise<void> {
  if (!workerToken || workerToken.length < 32) {
    throw new Error("WORKER_TOKEN must contain at least 32 characters.");
  }
  const response = await fetch(`${apiBase}/internal/v1/scans/next`, {
    headers: authHeaders(),
  });
  if (!response.ok) {
    throw new Error(`Unable to poll for scans: ${response.status}`);
  }
  const payload = await response.json() as { data?: { scan?: WorkerScan | null } };
  const scan = payload.data?.scan ?? null;
  if (!scan) return;
  try {
    await processScan(scan);
  } catch (error) {
    try {
      await submitResult(scan.id, {
        status: "FAILED",
        warnings: [error instanceof Error ? error.message.slice(0, 500) : "Scanner worker failed."],
        engineRuns: (scan.engines as string[]).map((engineName) => ({
          engineName,
          engineVersion: process.env.SCANNER_WORKER_VERSION ?? "0.1.0",
          status: "FAILED",
          warnings: ["Scanner worker execution failed."],
        })),
      });
    } catch (reportError) {
      console.error(
        `Failed to persist worker failure for scan ${scan.id}:`,
        reportError instanceof Error ? reportError.message : "unknown error",
      );
      throw reportError;
    }
  }
}

async function main(): Promise<void> {
  await mkdir(tmpdir(), { recursive: true, mode: 0o700 });
  for (;;) {
    try {
      await poll();
    } catch (error) {
      console.error(error instanceof Error ? error.message : "Scanner worker poll failed.");
    }
    await new Promise((resolve) => setTimeout(resolve, Math.max(1000, pollMs)));
  }
}

void main();
