import { Wrench } from "lucide-react";

export default function RemediationPage() {
  return (
    <div className="page">
      <div className="page-header">
        <div><p className="eyebrow">Security management</p><h1>Remediation</h1><p>Track owners, due dates, and work toward verification.</p></div>
      </div>
      <section className="module-empty">
        <div className="module-empty-inner">
          <div className="module-empty-icon"><Wrench size={22} /></div>
          <h2>No remediation tasks</h2>
          <p>Create a remediation task from a finding to track the work required to address it.</p>
        </div>
      </section>
    </div>
  );
}
