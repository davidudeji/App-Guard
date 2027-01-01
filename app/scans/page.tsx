import { RefreshCcw } from "lucide-react";

export default function ScansPage() {
  return (
    <div className="page">
      <div className="page-header">
        <div><p className="eyebrow">Analysis activity</p><h1>Security scans</h1><p>Track persisted scan stages and engine results.</p></div>
      </div>
      <section className="module-empty">
        <div className="module-empty-inner">
          <div className="module-empty-icon"><RefreshCcw size={22} /></div>
          <h2>No scans yet</h2>
          <p>Upload a validated APK version and start your first security scan.</p>
        </div>
      </section>
    </div>
  );
}
