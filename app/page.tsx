import { ArrowUpRight, CheckCircle2, CircleAlert, Clock3, Plus } from "lucide-react";

const severity = [
  { label: "Critical", count: 3, className: "critical" },
  { label: "High", count: 8, className: "high" },
  { label: "Medium", count: 14, className: "medium" },
  { label: "Low", count: 21, className: "low" },
  { label: "Info", count: 6, className: "info" },
];

const attention = [
  { title: "Cleartext traffic allowed", app: "Banking App", version: "4.2.0", severity: "High", evidence: "E1", status: "Unreviewed", owner: "AK" },
  { title: "Sensitive data in exported activity", app: "Field Service", version: "2.8.1", severity: "Critical", evidence: "E2", status: "Observed", owner: "RM" },
  { title: "Weak certificate validation", app: "Banking App", version: "4.2.0", severity: "High", evidence: "E1", status: "Potential", owner: "JL" },
];

const scans = [
  { app: "Banking App", version: "4.2.0", state: "Completed", findings: 18, date: "Today, 09:42" },
  { app: "Field Service", version: "2.8.1", state: "Completed", findings: 12, date: "Yesterday, 16:18" },
  { app: "Retail Companion", version: "1.9.4", state: "Analyzing", findings: "—", date: "Started 8 min ago" },
];

export default function Home() {
  return (
    <div className="page dashboard-page">
      <div className="page-header">
        <div>
          <p className="eyebrow">Northwind Security</p>
          <h1>Security overview</h1>
          <p>Evidence, remediation and verification across your Android portfolio.</p>
        </div>
        <div className="page-actions">
          <a className="button button-secondary" href="/findings">Review findings</a>
          <a className="button button-primary" href="/applications"><Plus size={16} />Add application</a>
        </div>
      </div>

      <section className="metric-grid" aria-label="Security metrics">
        <article className="metric-card">
          <div className="metric-top"><span className="metric-icon metric-icon-blue">4</span><span className="metric-trend">+1 this month</span></div>
          <strong className="metric-value">Applications</strong>
          <span className="metric-detail">Across 3 active versions</span>
        </article>
        <article className="metric-card">
          <div className="metric-top"><span className="metric-icon metric-icon-red"><CircleAlert size={16} /></span><span className="metric-trend trend-down">5 overdue</span></div>
          <strong className="metric-value">52 open findings</strong>
          <span className="metric-detail">11 critical or high severity</span>
        </article>
        <article className="metric-card">
          <div className="metric-top"><span className="metric-icon metric-icon-amber"><Clock3 size={16} /></span><span className="metric-trend">18 awaiting review</span></div>
          <strong className="metric-value">Evidence review</strong>
          <span className="metric-detail">Not all findings are confirmed</span>
        </article>
        <article className="metric-card">
          <div className="metric-top"><span className="metric-icon metric-icon-green"><CheckCircle2 size={16} /></span><span className="metric-trend trend-up">+6 this month</span></div>
          <strong className="metric-value">17 verified fixes</strong>
          <span className="metric-detail">Across 9 application versions</span>
        </article>
      </section>

      <section className="dashboard-grid">
        <article className="panel severity-panel">
          <div className="panel-header">
            <div><h2>Open findings by severity</h2><p>Current unresolved findings</p></div>
            <a href="/findings">View findings <ArrowUpRight size={14} /></a>
          </div>
          <div className="severity-chart" aria-label="Severity distribution">
            {severity.map((item) => (
              <div className="severity-row" key={item.label}>
                <span className="severity-name">{item.label}</span>
                <div className="severity-track"><span className={`severity-bar ${item.className}`} style={{ width: `${(item.count / 21) * 100}%` }} /></div>
                <strong>{item.count}</strong>
              </div>
            ))}
          </div>
        </article>

        <article className="panel attention-panel-main">
          <div className="panel-header">
            <div><h2>Requires attention</h2><p>Prioritized by risk and workflow state</p></div>
            <a href="/findings">View all <ArrowUpRight size={14} /></a>
          </div>
          <div className="attention-list">
            {attention.map((item) => (
              <a className="attention-row" href="/findings" key={item.title}>
                <span className={`severity-dot dot-${item.severity.toLowerCase()}`} />
                <div className="attention-copy"><strong>{item.title}</strong><span>{item.app} · v{item.version}</span></div>
                <div className="finding-tags"><span className={`severity-label severity-${item.severity.toLowerCase()}`}>{item.severity}</span><span className="evidence-tag">{item.evidence}</span></div>
                <div className="owner-avatar">{item.owner}</div>
              </a>
            ))}
          </div>
        </article>

        <article className="panel evidence-panel">
          <div className="panel-header">
            <div><h2>Evidence distribution</h2><p>Supporting evidence, independent of severity</p></div>
          </div>
          <div className="evidence-list">
            {[
              ["E0", "General assertion", 6, "e0"],
              ["E1", "Static indicator", 28, "e1"],
              ["E2", "Observed behaviour", 15, "e2"],
              ["E3", "Demonstrated violation", 3, "e3"],
            ].map(([grade, label, count, className]) => (
              <div className="evidence-row" key={String(grade)}>
                <strong>{grade}</strong><span>{label}</span>
                <div className="mini-track"><span className={String(className)} style={{ width: `${(Number(count) / 28) * 100}%` }} /></div>
                <em>{count}</em>
              </div>
            ))}
          </div>
        </article>

        <article className="panel remediation-panel">
          <div className="panel-header">
            <div><h2>Remediation progress</h2><p>Canonical task lifecycle</p></div>
            <a href="/remediation">View all <ArrowUpRight size={14} /></a>
          </div>
          <div className="remediation-summary">
            <div className="remediation-ring"><span>64%</span></div>
            <div className="remediation-state-list">
              {[
                ["Open", "8", "open"],
                ["In progress", "12", "progress"],
                ["Ready to verify", "5", "ready"],
                ["Verified", "17", "verified"],
              ].map(([label, count, className]) => (
                <div className="remediation-state-row" key={label}><span className={`state-dot ${className}`} /><span>{label}</span><strong>{count}</strong></div>
              ))}
            </div>
          </div>
        </article>

        <article className="panel scans-panel">
          <div className="panel-header">
            <div><h2>Recent scans</h2><p>Latest analysis activity</p></div>
            <a href="/scans">View history <ArrowUpRight size={14} /></a>
          </div>
          <div className="scan-table" role="table" aria-label="Recent scans">
            {scans.map((scan) => (
              <div className="scan-row" role="row" key={`${scan.app}-${scan.version}`}>
                <div className="scan-app"><span className="app-mark">{scan.app.slice(0, 1)}</span><div><strong>{scan.app}</strong><span>v{scan.version}</span></div></div>
                <span className={`scan-state ${scan.state.toLowerCase() === "completed" ? "completed" : "analyzing"}`}>{scan.state}</span>
                <span className="scan-findings">{scan.findings} findings</span>
                <span className="scan-date">{scan.date}</span>
              </div>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}
