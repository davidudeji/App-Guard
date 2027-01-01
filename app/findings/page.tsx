import { SearchCheck } from "lucide-react";

export default function FindingsPage() {
  return (
    <div className="page">
      <div className="page-header">
        <div><p className="eyebrow">Security management</p><h1>Findings</h1><p>Review security issues, understand their evidence, and track remediation.</p></div>
      </div>
      <section className="module-empty">
        <div className="module-empty-inner">
          <div className="module-empty-icon"><SearchCheck size={22} /></div>
          <h2>No findings reported</h2>
          <p>No findings are available for the selected scope. This does not guarantee that an application is free of security issues.</p>
        </div>
      </section>
    </div>
  );
}
