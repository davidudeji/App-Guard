"use client";

import Link from "next/link";
import {
  ArrowRight,
  Check,
  ChevronRight,
  CircleAlert,
  ClipboardCheck,
  FileSearch,
  GitCompareArrows,
  LockKeyhole,
  Menu,
  ScanLine,
  ShieldCheck,
  X,
} from "lucide-react";
import { useState } from "react";

const workflow = [
  {
    number: "01",
    title: "Analyse the APK",
    text: "Upload an authorised Android application and start a static-analysis scan.",
  },
  {
    number: "02",
    title: "Review the evidence",
    text: "Inspect the observed artefact, confidence, provenance, and limitations.",
  },
  {
    number: "03",
    title: "Retest the change",
    text: "Compare the updated APK and record whether the finding was fixed or remains.",
  },
];

const evidenceRows = [
  { grade: "Confirmed", detail: "Supported by direct, relevant evidence", tone: "confirmed" },
  { grade: "Probable", detail: "Strong indicator with contextual uncertainty", tone: "probable" },
  { grade: "Potential", detail: "Possible weakness requiring review", tone: "potential" },
  { grade: "Unknown", detail: "Evidence is insufficient or inconclusive", tone: "unknown" },
];

export default function Home() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [demoTab, setDemoTab] = useState<"finding" | "evidence" | "retest">("finding");

  return (
    <div className="landing">
      <header className="landing-nav">
        <Link className="landing-brand" href="/" aria-label="AppGuard home">
          <span className="landing-brand-mark"><ShieldCheck size={19} strokeWidth={2.2} /></span>
          <span>AppGuard</span>
        </Link>
        <nav className="landing-links" aria-label="Primary navigation">
          <a href="#workflow">How it works</a>
          <a href="#evidence">Evidence</a>
          <a href="#teams">For teams</a>
          <a href="#method">Method</a>
        </nav>
        <div className="landing-nav-actions">
          <Link className="landing-sign-in" href="/login">Sign in</Link>
          <Link className="landing-start" href="/login">
            Start free <ArrowRight size={15} />
          </Link>
        </div>
        <button
          className="landing-menu"
          type="button"
          aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((open) => !open)}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        {mobileOpen && (
          <nav className="landing-mobile-menu" aria-label="Mobile navigation">
            <a href="#workflow" onClick={() => setMobileOpen(false)}>How it works</a>
            <a href="#evidence" onClick={() => setMobileOpen(false)}>Evidence</a>
            <a href="#teams" onClick={() => setMobileOpen(false)}>For teams</a>
            <a href="#method" onClick={() => setMobileOpen(false)}>Method</a>
            <Link href="/login" onClick={() => setMobileOpen(false)}>Sign in</Link>
            <Link className="landing-start" href="/login" onClick={() => setMobileOpen(false)}>Start free</Link>
          </nav>
        )}
      </header>

      <main>
        <section className="landing-hero" aria-labelledby="landing-title">
          <div className="hero-copy">
            <p className="hero-kicker">Android security assurance</p>
            <h1 id="landing-title">Verify the fix, not just the finding.</h1>
            <p className="hero-lead">
              Turn Android APK analysis into evidence-backed remediation and measurable improvement.
            </p>
            <div className="hero-actions">
              <Link className="hero-primary" href="/login">
                Analyse an authorised APK <ArrowRight size={17} />
              </Link>
              <a className="hero-secondary" href="#workflow">See the workflow</a>
            </div>
            <p className="hero-limit">Free access for evaluation. Analyse only APKs you are authorised to test.</p>
          </div>

          <div className="hero-product" aria-label="AppGuard finding review example">
            <div className="product-window-bar">
              <div className="window-dots" aria-hidden="true"><span /><span /><span /></div>
              <span>app-release.apk</span>
              <span className="example-label">Example</span>
            </div>
            <div className="product-layout">
              <aside className="product-sidebar" aria-label="Example scan sections">
                <div className="product-app"><ShieldCheck size={16} /> Shop app</div>
                <button className={demoTab === "finding" ? "active" : ""} type="button" onClick={() => setDemoTab("finding")}>
                  <CircleAlert size={15} /> Finding
                </button>
                <button className={demoTab === "evidence" ? "active" : ""} type="button" onClick={() => setDemoTab("evidence")}>
                  <FileSearch size={15} /> Evidence
                </button>
                <button className={demoTab === "retest" ? "active" : ""} type="button" onClick={() => setDemoTab("retest")}>
                  <GitCompareArrows size={15} /> Retest
                </button>
              </aside>
              <div className="product-content">
                {demoTab === "finding" && (
                  <>
                    <div className="finding-head">
                      <div>
                        <span className="finding-status">Potential weakness</span>
                        <h2>Network trust configuration</h2>
                      </div>
                      <span className="confidence-tag">High confidence</span>
                    </div>
                    <div className="finding-detail">
                      <div>
                        <span>Observed in</span>
                        <strong>network_security_config.xml</strong>
                      </div>
                      <div>
                        <span>Review state</span>
                        <strong>Needs context</strong>
                      </div>
                    </div>
                    <div className="code-line"><span>trust-anchors</span><b>certificates=&quot;user&quot;</b></div>
                  </>
                )}
                {demoTab === "evidence" && (
                  <>
                    <div className="finding-head">
                      <div>
                        <span className="finding-status">Evidence grade</span>
                        <h2>Probable</h2>
                      </div>
                      <span className="confidence-tag">Static analysis</span>
                    </div>
                    <div className="evidence-card">
                      <FileSearch size={18} />
                      <div>
                        <strong>Configuration found</strong>
                        <p>The application declares a user certificate trust anchor. Runtime use remains to be assessed.</p>
                      </div>
                    </div>
                  </>
                )}
                {demoTab === "retest" && (
                  <>
                    <div className="finding-head">
                      <div>
                        <span className="finding-status">Version comparison</span>
                        <h2>Retest pending</h2>
                      </div>
                      <span className="confidence-tag">v1.8 → v1.9</span>
                    </div>
                    <div className="retest-flow">
                      <div><span>Previous</span><strong>Observed</strong></div>
                      <ChevronRight size={16} />
                      <div><span>Updated</span><strong>Needs retest</strong></div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="landing-proof" id="workflow" aria-labelledby="workflow-heading">
          <div className="section-heading">
            <p>One repeatable workflow</p>
            <h2 id="workflow-heading">Finding to verified fix</h2>
          </div>
          <div className="workflow-grid">
            {workflow.map((item) => (
              <article className="workflow-card" key={item.number}>
                <span className="workflow-number">{item.number}</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="evidence-section" id="evidence" aria-labelledby="evidence-heading">
          <div className="evidence-copy">
            <p className="section-kicker">Evidence over noise</p>
            <h2 id="evidence-heading">A warning is not the conclusion.</h2>
            <p>
              Separate what a scanner observed from whether the issue is confirmed, the surrounding
              context, and the work required to resolve it.
            </p>
            <Link className="text-link" href="/login">Review a finding <ArrowRight size={15} /></Link>
          </div>
          <div className="evidence-board">
            {evidenceRows.map((row) => (
              <div className="evidence-row" key={row.grade}>
                <span className={`evidence-dot ${row.tone}`} />
                <strong>{row.grade}</strong>
                <p>{row.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="remediation-section" aria-labelledby="remediation-heading">
          <div className="remediation-window">
            <div className="remediation-title">
              <div>
                <span>Retest history</span>
                <h3>Certificate trust review</h3>
              </div>
              <span className="inconclusive">Inconclusive</span>
            </div>
            <div className="version-row">
              <div className="version">
                <span>Before</span>
                <strong>v1.8</strong>
              </div>
              <div className="version-track"><span /></div>
              <div className="version">
                <span>After</span>
                <strong>v1.9</strong>
              </div>
            </div>
            <div className="retest-result">
              <ClipboardCheck size={18} />
              <p><strong>Result not assumed.</strong> Equivalent testing conditions and remaining uncertainty are recorded with the update.</p>
            </div>
          </div>
          <div className="remediation-copy">
            <p className="section-kicker">Verified improvement</p>
            <h2 id="remediation-heading">Retest. Compare. Record.</h2>
            <p>
              AppGuard tracks remediated findings across application versions so a disappearing alert
              never stands in for proof.
            </p>
            <ul>
              <li><Check size={15} /> Fixed, unresolved, or inconclusive states</li>
              <li><Check size={15} /> Version-to-version comparison</li>
              <li><Check size={15} /> Testing conditions alongside results</li>
            </ul>
          </div>
        </section>

        <section className="teams-section" id="teams" aria-labelledby="teams-heading">
          <div className="section-heading teams-heading">
            <p>Built for the work around the scan</p>
            <h2 id="teams-heading">One review language for your team</h2>
          </div>
          <div className="audience-grid">
            <article>
              <span className="audience-number">01</span>
              <h3>Independent developers</h3>
              <p>Understand APK findings and prepare changes before release.</p>
              <Link href="/login">Start with an APK <ArrowRight size={14} /></Link>
            </article>
            <article>
              <span className="audience-number">02</span>
              <h3>Agencies</h3>
              <p>Standardise evidence, reporting, and remediation across client reviews.</p>
              <Link href="/login">Request a walkthrough <ArrowRight size={14} /></Link>
            </article>
            <article>
              <span className="audience-number">03</span>
              <h3>Engineering teams</h3>
              <p>Assign findings, track work, and compare application versions.</p>
              <Link href="/login">Start a team trial <ArrowRight size={14} /></Link>
            </article>
          </div>
        </section>

        <section className="method-section" id="method" aria-labelledby="method-heading">
          <div className="method-copy">
            <p className="section-kicker">Clear limits</p>
            <h2 id="method-heading">Show the evidence. Name the uncertainty.</h2>
          </div>
          <div className="method-grid">
            <article>
              <ScanLine size={21} />
              <h3>Static analysis</h3>
              <p>Reports what the analysis methods observed in the submitted APK and its artefacts.</p>
            </article>
            <article>
              <LockKeyhole size={21} />
              <h3>Testing scope</h3>
              <p>Record conditions and limitations instead of presenting every indicator as confirmed.</p>
            </article>
            <article>
              <GitCompareArrows size={21} />
              <h3>Retest outcomes</h3>
              <p>Distinguish fixed, unresolved, and inconclusive after a meaningful comparison.</p>
            </article>
          </div>
        </section>

        <section className="activation-section" aria-labelledby="activation-heading">
          <div>
            <p className="section-kicker">Start with a real review</p>
            <h2 id="activation-heading">From upload to evidence trail.</h2>
          </div>
          <ol>
            <li><span>1</span> Register an application</li>
            <li><span>2</span> Analyse an authorised APK</li>
            <li><span>3</span> Review and retest the change</li>
          </ol>
        </section>
      </main>

      <footer className="landing-footer">
        <Link className="landing-brand" href="/">
          <span className="landing-brand-mark"><ShieldCheck size={19} strokeWidth={2.2} /></span>
          <span>AppGuard</span>
        </Link>
        <p>Android application security assurance</p>
        <Link className="landing-start" href="/login">Start free <ArrowRight size={15} /></Link>
      </footer>
    </div>
  );
}
