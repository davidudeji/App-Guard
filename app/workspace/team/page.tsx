import { Users } from "lucide-react";

export default function TeamPage() {
  return (
    <div className="page">
      <div className="page-header">
        <div><p className="eyebrow">Workspace</p><h1>Team</h1><p>Manage workspace members, roles, and invitations.</p></div>
      </div>
      <section className="module-empty">
        <div className="module-empty-inner">
          <div className="module-empty-icon"><Users size={22} /></div>
          <h2>Workspace not connected</h2>
          <p>Team management is unavailable until authentication and workspace membership APIs are configured.</p>
        </div>
      </section>
    </div>
  );
}
