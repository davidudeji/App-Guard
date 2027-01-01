"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import { AppWindow, CircleAlert, LoaderCircle, Plus, Upload } from "lucide-react";
import { apiRequest, PageResult } from "../lib/api";

type Workspace = { id: string; name: string; slug: string };
type Application = {
  id: string;
  name: string;
  description: string | null;
  status: string;
  createdAt: string;
  _count?: { versions: number; findings: number };
};
type AppVersion = {
  id: string;
  versionName: string;
  versionCode: number;
  status: string;
  uploads?: Array<{ id: string; sha256: string; actualSize: string }>;
  scans?: Array<{ id: string; status: string; createdAt: string }>;
};
type UploadIntent = {
  uploadId: string;
  requiredHeaders: { Authorization: string };
};
type Scan = { id: string; status: string };

function apiErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "The request could not be completed.";
}

export default function ApplicationsPage() {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [workspaceId, setWorkspaceId] = useState("");
  const [applications, setApplications] = useState<Application[]>([]);
  const [versions, setVersions] = useState<Record<string, AppVersion[]>>({});
  const [expandedId, setExpandedId] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [applicationName, setApplicationName] = useState("");
  const [description, setDescription] = useState("");
  const [versionName, setVersionName] = useState("");
  const [versionCode, setVersionCode] = useState("");
  const [apk, setApk] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadedWorkspaceId, setLoadedWorkspaceId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const workspace = useMemo(
    () => workspaces.find((item) => item.id === workspaceId),
    [workspaces, workspaceId],
  );
  const applicationsLoading = Boolean(workspaceId && loadedWorkspaceId !== workspaceId);

  useEffect(() => {
    let active = true;
    apiRequest<PageResult<Workspace>>("workspaces?page=1&pageSize=100")
      .then((result) => {
        if (!active) return;
        setWorkspaces(result.data);
        if (result.data[0]) setWorkspaceId(result.data[0].id);
      })
      .catch((cause: unknown) => {
        if (active) setError(apiErrorMessage(cause));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!workspaceId) return;
    let active = true;
    apiRequest<PageResult<Application>>(
      `workspaces/${workspaceId}/applications?page=1&pageSize=100`,
    )
      .then((result) => {
        if (active) {
          setApplications(result.data);
          setLoadedWorkspaceId(workspaceId);
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(apiErrorMessage(cause));
          setLoadedWorkspaceId(workspaceId);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [workspaceId]);

  async function createWorkspace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const slug =
      workspaceName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 55) +
      "-" +
      crypto.randomUUID().slice(0, 6);
    try {
      const created = await apiRequest<Workspace>("workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: workspaceName, slug }),
      });
      setWorkspaces([created]);
      setWorkspaceId(created.id);
      setWorkspaceName("");
      setNotice("Workspace created.");
    } catch (cause) {
      setError(apiErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function createApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workspaceId) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const created = await apiRequest<Application>(
        `workspaces/${workspaceId}/applications`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: applicationName,
            description: description || undefined,
          }),
        },
      );
      setApplications((current) => [created, ...current]);
      setApplicationName("");
      setDescription("");
      setNotice("Application added.");
    } catch (cause) {
      setError(apiErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function loadVersions(applicationId: string) {
    if (expandedId === applicationId) {
      setExpandedId("");
      return;
    }
    setExpandedId(applicationId);
    setError("");
    try {
      const result = await apiRequest<PageResult<AppVersion>>(
        `workspaces/${workspaceId}/applications/${applicationId}/versions?page=1&pageSize=100`,
      );
      setVersions((current) => ({ ...current, [applicationId]: result.data }));
    } catch (cause) {
      setError(apiErrorMessage(cause));
    }
  }

  async function uploadAndScan(event: FormEvent<HTMLFormElement>, applicationId: string) {
    event.preventDefault();
    if (!workspaceId || !apk) return;
    const form = event.currentTarget;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const version = await apiRequest<AppVersion>(
        `workspaces/${workspaceId}/applications/${applicationId}/versions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            versionName,
            versionCode: Number(versionCode),
          }),
        },
      );
      const upload = await apiRequest<UploadIntent>(
        `workspaces/${workspaceId}/versions/${version.id}/upload`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": crypto.randomUUID(),
          },
          body: JSON.stringify({
            fileName: apk.name,
            contentLength: apk.size,
            contentType: "application/vnd.android.package-archive",
          }),
        },
      );
      await apiRequest(`uploads/${upload.uploadId}/content`, {
        method: "PUT",
        headers: {
          Authorization: upload.requiredHeaders.Authorization,
          "Content-Type": "application/vnd.android.package-archive",
        },
        body: apk,
      });
      await apiRequest(
        `workspaces/${workspaceId}/versions/${version.id}/upload/complete`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ uploadId: upload.uploadId }),
        },
      );
      const scan = await apiRequest<Scan>(
        `workspaces/${workspaceId}/versions/${version.id}/scans`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": crypto.randomUUID(),
          },
          body: JSON.stringify({ scanProfile: "STANDARD" }),
        },
      );
      setVersions((current) => ({
        ...current,
        [applicationId]: [version, ...(current[applicationId] ?? [])],
      }));
      setNotice(
        `APK accepted. Scan ${scan.id.slice(0, 8)} is ${scan.status.toLowerCase()}.`,
      );
      setVersionName("");
      setVersionCode("");
      setApk(null);
      form.reset();
    } catch (cause) {
      setError(apiErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  function chooseApk(event: ChangeEvent<HTMLInputElement>) {
    setApk(event.target.files?.[0] ?? null);
  }

  if (loading && workspaces.length === 0) {
    return (
      <div className="page">
        <div className="loading-state" role="status">
          <LoaderCircle size={20} className="spin" />
          <span>Loading workspace...</span>
        </div>
      </div>
    );
  }

  if (error.includes("Sign in") || error.includes("AUTHENTICATION_REQUIRED")) {
    return (
      <div className="page">
        <section className="module-empty">
          <div className="module-empty-inner">
            <div className="module-empty-icon"><AppWindow size={22} /></div>
            <h2>Sign in to manage applications</h2>
            <p>Your applications and APKs are private to your workspace.</p>
            <a className="button button-primary" href="/login">Sign in</a>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow">Application inventory</p>
          <h1>Applications</h1>
          <p>Register an Android app, upload an APK, and queue a security scan.</p>
        </div>
        {workspaces.length > 0 && (
          <label className="workspace-select">
            <span>Workspace</span>
            <select
              aria-label="Select workspace"
              onChange={(event) => {
                setApplications([]);
                setVersions({});
                setLoadedWorkspaceId("");
                setWorkspaceId(event.target.value);
              }}
              value={workspaceId}
            >
              {workspaces.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
          </label>
        )}
      </div>

      {error && <p className="form-message form-message-error" role="alert">{error}</p>}
      {notice && <p className="form-message form-message-success" role="status">{notice}</p>}

      {!workspace && (
        <section className="workflow-panel">
          <div>
            <h2>Create a workspace</h2>
            <p>Workspace membership controls access to applications, scans, and evidence.</p>
          </div>
          <form className="inline-form" onSubmit={createWorkspace}>
            <label className="form-field">
              <span>Workspace name</span>
              <input
                maxLength={120}
                minLength={2}
                onChange={(event) => setWorkspaceName(event.target.value)}
                required
                value={workspaceName}
              />
            </label>
            <button className="button button-primary" disabled={busy} type="submit">
              <Plus size={16} /> Create workspace
            </button>
          </form>
        </section>
      )}

      {workspace && (
        <section className="workflow-panel">
          <div className="panel-heading">
            <div>
              <h2>Add an application</h2>
              <p>Use an application name and optional internal description.</p>
            </div>
          </div>
          <form className="application-form" onSubmit={createApplication}>
            <label className="form-field">
              <span>Application name</span>
              <input
                maxLength={120}
                minLength={2}
                onChange={(event) => setApplicationName(event.target.value)}
                placeholder="e.g. Customer Portal"
                required
                value={applicationName}
              />
            </label>
            <label className="form-field">
              <span>Description <small>Optional</small></span>
              <input
                maxLength={2000}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="What does this app do?"
                value={description}
              />
            </label>
            <button className="button button-primary" disabled={busy} type="submit">
              <Plus size={16} /> Add application
            </button>
          </form>
        </section>
      )}

      <section className="application-list" aria-label="Workspace applications">
        {applicationsLoading && workspace && (
          <div className="loading-state" role="status">
            <LoaderCircle size={20} className="spin" />
            <span>Loading applications...</span>
          </div>
        )}
        {!loading && workspace && applications.length === 0 && (
          <section className="module-empty">
            <div className="module-empty-inner">
              <div className="module-empty-icon"><AppWindow size={22} /></div>
              <h2>No applications yet</h2>
              <p>Add your first Android application above. APK files remain private to this workspace.</p>
            </div>
          </section>
        )}
        {applications.map((application) => (
          <article className="application-card" key={application.id}>
            <div className="application-card-header">
              <div className="application-title">
                <span className="app-mark"><AppWindow size={16} /></span>
                <div>
                  <h2>{application.name}</h2>
                  <p>{application.description || "Android application"}</p>
                </div>
              </div>
              <button
                className="button button-secondary"
                onClick={() => void loadVersions(application.id)}
                type="button"
              >
                {expandedId === application.id ? "Hide versions" : "Manage versions"}
              </button>
            </div>
            <div className="application-meta">
              <span>{application._count?.versions ?? 0} versions</span>
              <span>{application._count?.findings ?? 0} findings</span>
              <span>{application.status.toLowerCase()}</span>
            </div>
            {expandedId === application.id && (
              <div className="version-area">
                <h3>Upload an APK and queue a scan</h3>
                <p className="workflow-note">
                  The API validates archive structure and queues scans. A separately isolated scanner worker is required to analyze queued jobs.
                </p>
                <form
                  className="version-form"
                  onSubmit={(event) => void uploadAndScan(event, application.id)}
                >
                  <label className="form-field">
                    <span>Version name</span>
                    <input
                      maxLength={100}
                      onChange={(event) => setVersionName(event.target.value)}
                      placeholder="1.0.0"
                      required
                      value={versionName}
                    />
                  </label>
                  <label className="form-field">
                    <span>Version code</span>
                    <input
                      max={2147483647}
                      min={0}
                      onChange={(event) => setVersionCode(event.target.value)}
                      required
                      type="number"
                      value={versionCode}
                    />
                  </label>
                  <label className="form-field file-field">
                    <span>APK file</span>
                    <input
                      accept=".apk,application/vnd.android.package-archive"
                      onChange={chooseApk}
                      required
                      type="file"
                    />
                  </label>
                  <button
                    className="button button-primary"
                    disabled={busy || !apk}
                    type="submit"
                  >
                    {busy ? <LoaderCircle className="spin" size={16} /> : <Upload size={16} />}
                    {busy ? "Uploading..." : "Upload and scan"}
                  </button>
                </form>
                {(versions[application.id] ?? []).length > 0 && (
                  <div className="version-list">
                    {(versions[application.id] ?? []).map((item) => (
                      <div className="version-row" key={item.id}>
                        <div>
                          <strong>v{item.versionName}</strong>
                          <span>Build {item.versionCode}</span>
                        </div>
                        <span className={`status-text status-${item.status.toLowerCase()}`}>
                          {item.status.toLowerCase().replaceAll("_", " ")}
                        </span>
                        {item.scans?.[0] && (
                          <span className="status-text">
                            Latest scan: {item.scans[0].status.toLowerCase()}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </article>
        ))}
      </section>
      {!workspace && !error && (
        <p className="privacy-note">
          <CircleAlert size={15} /> Each workspace is isolated; only members can access its app data.
        </p>
      )}
    </div>
  );
}
