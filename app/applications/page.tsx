import { AppWindow, Plus } from "lucide-react";

export default function ApplicationsPage() {
  return (
    <div className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow">Application inventory</p>
          <h1>Applications</h1>
          <p>Manage Android applications and their analyzed versions.</p>
        </div>
        <button className="button button-primary" type="button" disabled>
          <Plus size={16} style={{ marginRight: 7 }} />
          Add application
        </button>
      </div>
      <section className="module-empty">
        <div className="module-empty-inner">
          <div className="module-empty-icon"><AppWindow size={22} /></div>
          <h2>No applications yet</h2>
          <p>Add an Android application to begin reviewing its security posture. Application actions become available when the workspace API is connected.</p>
          <button className="button button-secondary" type="button" disabled>API connection required</button>
        </div>
      </section>
    </div>
  );
}
