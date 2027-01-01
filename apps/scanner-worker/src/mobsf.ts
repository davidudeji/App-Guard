import { readFile } from "node:fs/promises";

export type MobSfFinding = {
  engineName: "MOBSF";
  ruleId: string;
  title: string;
  description: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "INFO";
  exploitability: "CONFIRMED" | "CONDITIONAL" | "UNKNOWN";
  validationStatus: "UNREVIEWED" | "POTENTIAL" | "OBSERVED" | "CONFIRMED" | "INCONCLUSIVE";
  location?: string;
  primaryCode?: string;
  confidence?: number;
  evidence: {
    grade: "E0" | "E1" | "E2" | "E3";
    polarity: "SUPPORTS";
    summary: string;
  };
};

function safeSeverity(value: unknown): MobSfFinding["severity"] {
  const normalized = String(value ?? "").toUpperCase();
  return ["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"].includes(normalized)
    ? normalized as MobSfFinding["severity"]
    : "INFO";
}

function cleanText(value: unknown, max: number): string {
  const text = String(value ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, " ").trim();
  return text.slice(0, max) || "MobSF reported an unclassified indicator.";
}

export async function runMobSfScan(
  apkPath: string,
  fileName: string,
  packageName: string,
  baseUrl: string,
  apiKey: string,
): Promise<{ packageName: string; findings: MobSfFinding[] }> {
  if (!baseUrl || !apiKey) throw new Error("MobSF integration requires MOBSF_API_URL and MOBSF_API_KEY.");
  const bytes = await readFile(apkPath);
  const form = new FormData();
  form.set("file", new Blob([bytes], { type: "application/vnd.android.package-archive" }), fileName);
  let upload = await fetch(`${baseUrl.replace(/\/$/, "")}/api/v1/upload`, {
    method: "POST",
    headers: { Authorization: `Token ${apiKey}` },
    body: form,
  });
  if (!upload.ok) {
    upload = await fetch(`${baseUrl.replace(/\/$/, "")}/api/v1/upload`, {
      method: "POST",
      headers: { Authorization: apiKey },
      body: form,
    });
  }
  if (!upload.ok) throw new Error(`MobSF upload failed with status ${upload.status}.`);
  const uploadPayload = await upload.json() as { hash?: string; file_name?: string };
  if (!uploadPayload.hash) throw new Error("MobSF upload did not return an APK hash.");

  const scan = await fetch(`${baseUrl.replace(/\/$/, "")}/api/v1/scan`, {
    method: "POST",
    headers: { Authorization: `Token ${apiKey}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      hash: uploadPayload.hash,
      scan_type: "apk",
      file_name: uploadPayload.file_name ?? fileName,
    }),
  });
  if (!scan.ok) throw new Error(`MobSF scan failed with status ${scan.status}.`);

  const report = await fetch(`${baseUrl.replace(/\/$/, "")}/api/v1/report_json?hash=${encodeURIComponent(uploadPayload.hash)}`, {
    headers: { Authorization: `Token ${apiKey}` },
  });
  if (!report.ok) throw new Error(`MobSF report failed with status ${report.status}.`);
  const reportPayload = await report.json() as Record<string, unknown>;
  const findings: MobSfFinding[] = [];

  for (const sectionName of ["manifest_analysis", "network_security", "code_analysis", "binary_analysis", "file_analysis"]) {
    if (findings.length >= 1000) break;
    const section = reportPayload[sectionName];
    if (!Array.isArray(section)) continue;
    for (const raw of section) {
      if (!raw || typeof raw !== "object") continue;
      const item = raw as Record<string, unknown>;
      const title = cleanText(item.title ?? item.rule ?? item.name ?? sectionName, 255);
      const description = cleanText(item.description ?? item.desc ?? item.details ?? item.metadata ?? title, 4000);
      const ruleId = cleanText(item.rule_id ?? item.rule ?? item.title ?? `${sectionName}-indicator`, 120);
      const code = typeof item.masvs === "string"
        ? item.masvs
        : Array.isArray(item.masvs)
          ? item.masvs.find((value) => typeof value === "string")
          : undefined;
      findings.push({
        engineName: "MOBSF",
        ruleId,
        title,
        description,
        severity: safeSeverity(item.severity),
        exploitability: "UNKNOWN",
        validationStatus: "POTENTIAL",
        location: typeof item.file === "string" ? cleanText(item.file, 500) : undefined,
        primaryCode: typeof code === "string" ? cleanText(code, 40).toUpperCase() : undefined,
        evidence: {
          grade: "E1",
          polarity: "SUPPORTS",
          summary: description,
        },
      });
      if (findings.length >= 1000) break;
    }
  }

  const reportedPackage = typeof reportPayload.package_name === "string"
    ? reportPayload.package_name
    : packageName;
  return { packageName: reportedPackage, findings };
}
