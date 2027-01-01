export default function Home() {
  return (
    <div className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow">Workspace not connected</p>
          <h1>Security overview</h1>
          <p>Monitor application security, review evidence, and track verified fixes.</p>
        </div>
        <div className="page-actions">
          <a className="button button-secondary" href="/findings">
            View findings
          </a>
          <a className="button button-primary" href="/applications">
            Add application
          </a>
        </div>
      </div>

      <section className="metric-grid" aria-label="Security metrics">
        {[
          ["Applications monitored", "Unavailable", "Requires workspace API"],
          ["Open findings", "Unavailable", "Requires scan data"],
          ["Critical + high", "Unavailable", "Requires finding data"],
          ["Verified fixes", "Unavailable", "Requires verification data"],
        ].map(([label, value, detail]) => (
          <article className="metric-card" key={label}>
            <span className="metric-label">{label}</span>
            <strong className="metric-value">{value}</strong>
            <span className="metric-detail">{detail}</span>
          </article>
        ))}
      </section>

      <section className="dashboard-grid">
        <article className="panel">
          <div className="panel-header">
            <div>
              <h2>Findings by severity</h2>
              <p>Current open findings</p>
            </div>
          </div>
          <div className="empty-panel">
            <span className="empty-icon">S</span>
            <strong>No severity data</strong>
            <p>Connect the API and add an application to see severity distribution.</p>
          </div>
        </article>

        <article className="panel">
          <div className="panel-header">
            <div>
              <h2>Evidence distribution</h2>
              <p>Evidence grade describes supporting evidence, not severity.</p>
            </div>
          </div>
          <div className="evidence-scale" aria-label="Evidence grades E0 through E3">
            {[
              ["E0", "General assertion"],
              ["E1", "Static indicator"],
              ["E2", "Observed behaviour"],
              ["E3", "Demonstrated violation"],
            ].map(([grade, label]) => (
              <div className="evidence-row" key={grade}>
                <strong>{grade}</strong>
                <span>{label}</span>
                <em>Unavailable</em>
              </div>
            ))}
          </div>
        </article>

        <article className="panel">
          <div className="panel-header">
            <div>
              <h2>Recent scans</h2>
              <p>Latest analysis activity</p>
            </div>
            <a href="/scans">View all</a>
          </div>
          <div className="empty-panel compact">
            <strong>No scans yet</strong>
            <p>Upload a validated APK version to start the first analysis.</p>
          </div>
        </article>

        <article className="panel">
          <div className="panel-header">
            <div>
              <h2>Remediation progress</h2>
              <p>Canonical task lifecycle</p>
            </div>
            <a href="/remediation">View all</a>
          </div>
          <div className="remediation-state">
            {["Open", "In progress", "Ready for verification", "Verified"].map((status) => (
              <div key={status}>
                <span>{status}</span>
                <strong>—</strong>
              </div>
            ))}
          </div>
        </article>

        <article className="panel attention-panel">
          <div className="panel-header">
            <div>
              <h2>Items requiring attention</h2>
              <p>Prioritized by risk and workflow state</p>
            </div>
            <a href="/findings">View all</a>
          </div>
          <div className="empty-panel compact">
            <strong>Nothing available to review</strong>
            <p>Attention items will appear after workspace data is connected.</p>
          </div>
        </article>
      </section>
    </div>
  );
}
