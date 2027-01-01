"use client";

import Link from "next/link";
import {
  ArrowRight,
  AppWindow,
  ChevronRight,
  CircleAlert,
  LoaderCircle,
  RefreshCcw,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { useEffect, useState } from "react";
import { apiRequest } from "./lib/api";

type Workspace = { id: string; name: string };
type Application = { id: string; name: string; status: string; _count?: { versions: number; findings: number } };

export default function Home() {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(true);
  const [workspaceName, setWorkspaceName] = useState("");
  const [applications, setApplications] = useState<Application[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest<Workspace[]>("workspaces?page=1&pageSize=100")
      .then(async (workspaces) => {
        if (!active) return;
        if (!workspaces[0]) {
          setWorkspaceName("No workspace");
          setApplications([]);
          return;
        }
        setWorkspaceName(workspaces[0].name);
        const result = await apiRequest<Application[]>(
          `workspaces/${workspaces[0].id}/applications?page=1&pageSize=100`,
        );
        if (active) setApplications(result);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        const message = cause instanceof Error ? cause.message : "The dashboard could not be loaded.";
        setError(message);
        setAuthenticated(!/sign in|authentication_required/i.test(message));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const findingCount = applications.reduce((total, app) => total + (app._count?.findings ?? 0), 0);

  if (!authenticated) {
    return (
      <div className="page">
        <section className="module-empty">
          <div className="module-empty-inner">
            <div className="module-empty-icon"><ShieldCheck size={22} /></div>
            <h2>Sign in to view your security overview</h2>
            <p>Your applications and findings are private to your workspace.</p>
            <Link className="button button-primary" href="/login">Sign in</Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="page dashboard-page">
      <div className="page-header">
        <div>
          <p className="eyebrow">Security overview</p>
          <h1>{workspaceName || "Security overview"}</h1>
          <p>Monitor application security, review evidence, and track verified fixes.</p>
        </div>
        <div className="page-actions">
          <Link className="button button-secondary" href="/findings">View findings</Link>
          <Link className="button button-primary" href="/applications">
            <AppWindow size={16} /> Add application
          </Link>
        </div>
      </div>

      {error && <p className="form-message form-message-error" role="alert">{error}</p>}

      <section className="metric-grid" aria-label="Security metrics">
        <article className="metric-card">
          <div className="metric-top">
            <span className="metric-label">Applications monitored</span>
            <span className="metric-icon metric-icon-blue"><AppWindow size={15} /></span>
          </div>
          <strong className="metric-value">{loading ? "—" : applications.length}</strong>
          <span className="metric-detail">Active workspace applications</span>
        </article>
        <article className="metric-card">
          <div className="metric-top">
            <span className="metric-label">Open findings</span>
            <span className="metric-icon metric-icon-red"><CircleAlert size={15} /></span>
          </div>
          <strong className="metric-value">{loading ? "—" : applications.length ? findingCount : 0}</strong>
          <span className="metric-detail">Persistent findings requiring action</span>
        </article>
        <article className="metric-card">
          <div className="metric-top">
            <span className="metric-label">Critical and high</span>
            <span className="metric-icon metric-icon-amber"><ShieldCheck size={15} /></span>
          </div>
          <strong className="metric-value">—</strong>
          <span className="metric-detail">Requires severity data</span>
        </article>
        <article className="metric-card">
          <div className="metric-top">
            <span className="metric-label">Verified fixes</span>
            <span className="metric-icon metric-icon-green"><ShieldCheck size={15} /></span>
          </div>
          <strong className="metric-value">—</strong>
          <span className="metric-detail">Available after verification data is connected</span>
        </article>
      </section>

      {loading ? (
        <div className="loading-state" role="status"><LoaderCircle size={20} className="spin" /> Loading overview...</div>
      ) : (
        <>
          <div className="dashboard-grid">
            <section className="panel severity-panel">
              <div className="panel-header">
                <div><h2>Findings by severity</h2><p>Current open findings</p></div>
                <Link href="/findings">View findings <ArrowRight size={13} /></Link>
              </div>
              <div className="empty-panel">
                <div className="empty-icon">—</div>
                <strong>Severity breakdown unavailable</strong>
                <p>Connect finding detail data to show severity counts.</p>
              </div>
            </section>

            <section className="panel">
              <div className="panel-header">
                <div><h2>Evidence distribution</h2><p>E0–E3 describes evidence strength, not severity.</p></div>
                <Link href="/findings">Filter <ArrowRight size={13} /></Link>
              </div>
              <div className="empty-panel compact">
                <div className="empty-icon">E</div>
                <strong>Evidence grades unavailable</strong>
                <p>Evidence counts appear after findings are returned.</p>
              </div>
            </section>

            <section className="panel attention-panel-main">
              <div className="panel-header">
                <div><h2>Recent scans</h2><p>Latest persisted scan activity</p></div>
                <Link href="/scans">View all <ArrowRight size={13} /></Link>
              </div>
              <div className="empty-panel compact">
                <div className="empty-icon"><RefreshCcw size={16} /></div>
                <strong>No recent scans</strong>
                <p>Completed and queued scan stages will appear here.</p>
              </div>
            </section>

            <section className="panel">
              <div className="panel-header">
                <div><h2>Remediation progress</h2><p>Canonical task states</p></div>
                <Link href="/remediation">View tasks <ArrowRight size={13} /></Link>
              </div>
              <div className="remediation-state">
                <div><span>Open</span><strong>—</strong></div>
                <div><span>In progress</span><strong>—</strong></div>
                <div><span>Ready to verify</span><strong>—</strong></div>
                <div><span>Verified</span><strong>—</strong></div>
              </div>
            </section>

            <section className="panel attention-panel">
              <div className="panel-header">
                <div><h2>Items requiring attention</h2><p>Prioritized by risk and missing action</p></div>
                <Link href="/findings">View all <ArrowRight size={13} /></Link>
              </div>
              {applications.length === 0 ? (
                <div className="empty-panel compact">
                  <div className="empty-icon"><Wrench size={16} /></div>
                  <strong>No applications yet</strong>
                  <p>Add an application and upload an authorized APK to begin the review workflow.</p>
                </div>
              ) : (
                <div className="attention-list">
                  {applications.slice(0, 5).map((application) => (
                    <div className="attention-row" key={application.id}>
                      <span className="severity-dot dot-high" />
                      <div className="attention-copy">
                        <strong>{application.name}</strong>
                        <span>{application._count?.findings ?? 0} persistent findings reported</span>
                      </div>
                      <span className="attention-status">{application.status.toLowerCase()}</span>
                      <ChevronRight size={15} aria-hidden="true" />
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
