import { Wrench } from "lucide-react";

export default function SettingsPage() {
  return (
    <div className="page">
      <div className="page-header">
        <div><p className="eyebrow">Workspace</p><h1>Settings</h1><p>Review workspace configuration and data-handling settings.</p></div>
      </div>
      <section className="module-empty">
        <div className="module-empty-inner">
          <div className="module-empty-icon"><Wrench size={22} /></div>
          <h2>Settings unavailable</h2>
          <p>Workspace settings will appear after the workspace API is connected.</p>
        </div>
      </section>
    </div>
  );
}
