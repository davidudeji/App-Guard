import { FileText } from "lucide-react";

export default function ReportsPage() {
  return (
    <div className="page">
      <div className="page-header">
        <div><p className="eyebrow">Evidence and export</p><h1>Reports</h1><p>Generate scoped security reports when a completed analysis is available.</p></div>
      </div>
      <section className="module-empty">
        <div className="module-empty-inner">
          <div className="module-empty-icon"><FileText size={22} /></div>
          <h2>No reports available</h2>
          <p>Reports will appear after the workspace API and report service are configured.</p>
        </div>
      </section>
    </div>
  );
}
