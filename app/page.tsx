import Link from "next/link";
import { ArrowRight, FileCheck2, Fingerprint, ScanSearch, ShieldCheck } from "lucide-react";

const workflow = [
  {
    icon: ScanSearch,
    title: "Upload an Android APK",
    description: "Register an app version and submit a private APK for validation and analysis.",
  },
  {
    icon: Fingerprint,
    title: "Review evidence",
    description: "See what the scanner observed, its provenance, and what remains uncertain.",
  },
  {
    icon: FileCheck2,
    title: "Verify the change",
    description: "Track remediation and record a retest without treating a missing alert as proof.",
  },
];

export default function Home() {
  return (
    <div className="page dashboard-page">
      <div className="page-header">
        <div>
          <p className="eyebrow">Android security assurance</p>
          <h1>Start with evidence. Finish with verification.</h1>
          <p>
            AppGuard helps teams review APK scan results, track remediation,
            and record retest outcomes.
          </p>
        </div>
        <div className="page-actions">
          <Link className="button button-secondary" href="/login">Sign in</Link>
          <Link className="button button-primary" href="/applications">
            Open applications <ArrowRight size={16} />
          </Link>
        </div>
      </div>

      <section className="overview-callout">
        <div className="overview-callout-icon"><ShieldCheck size={20} /></div>
        <div>
          <h2>No scans have been loaded in this view</h2>
          <p>
            Add an application and upload an authorized APK to begin. A completed
            scan is not a guarantee that an app is secure.
          </p>
        </div>
        <Link href="/applications">Manage applications <ArrowRight size={15} /></Link>
      </section>

      <section className="workflow-section" aria-labelledby="workflow-heading">
        <div className="section-heading">
          <h2 id="workflow-heading">A review workflow you can explain</h2>
          <p>Scanner alerts are evidence to evaluate, not automatic proof of a vulnerability.</p>
        </div>
        <div className="workflow-steps">
          {workflow.map(({ icon: Icon, title, description }, index) => (
            <article className="workflow-step" key={title}>
              <div className="workflow-step-heading">
                <span>{index + 1}</span>
                <Icon size={19} aria-hidden="true" />
              </div>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
