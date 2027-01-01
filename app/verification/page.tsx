import { ShieldCheck } from "lucide-react";

export default function VerificationPage() {
  return (
    <div className="page">
      <div className="page-header">
        <div><p className="eyebrow">Retest and validate</p><h1>Verification</h1><p>Record evidence for fixes, unresolved findings, or inconclusive retests.</p></div>
      </div>
      <section className="module-empty">
        <div className="module-empty-inner">
          <div className="module-empty-icon"><ShieldCheck size={22} /></div>
          <h2>No verification attempts</h2>
          <p>Start a verification from a remediation task after an updated application version has been scanned.</p>
        </div>
      </section>
    </div>
  );
}
