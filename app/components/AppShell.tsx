"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AppWindow,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  FileText,
  LayoutDashboard,
  Menu,
  RefreshCcw,
  SearchCheck,
  ShieldCheck,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { useState } from "react";

const primaryNavigation = [
  { label: "Overview", href: "/", icon: LayoutDashboard },
  { label: "Applications", href: "/applications", icon: AppWindow },
];

const securityNavigation = [
  { label: "Scans", href: "/scans", icon: RefreshCcw },
  { label: "Findings", href: "/findings", icon: SearchCheck },
];

const workspaceNavigation = [
  { label: "Team", href: "/workspace/team", icon: Users },
  { label: "Settings", href: "/workspace/settings", icon: Wrench },
];

function NavigationLink({
  href,
  label,
  icon: Icon,
  pathname,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  pathname: string;
  onNavigate?: () => void;
}) {
  const active = pathname === href;

  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={`nav-link ${active ? "nav-link-active" : ""}`}
      aria-current={active ? "page" : undefined}
    >
      <Icon aria-hidden="true" size={18} strokeWidth={1.8} />
      <span>{label}</span>
    </Link>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [securityOpen, setSecurityOpen] = useState(true);
  const [workspaceOpen, setWorkspaceOpen] = useState(true);

  if (pathname === "/login") {
    return <>{children}</>;
  }

  const navigation = (
    <>
      <div className="brand">
        <div className="brand-mark" aria-hidden="true">
          <ShieldCheck size={20} strokeWidth={2} />
        </div>
        <span>AppGuard</span>
      </div>

      <div className="workspace-switcher">
        <div className="workspace-avatar">WS</div>
        <div className="workspace-copy">
          <span>Active workspace</span>
          <strong>Select in Applications</strong>
        </div>
        <ChevronDown aria-hidden="true" size={16} />
      </div>

      <nav className="sidebar-nav" aria-label="Primary navigation">
        <div className="nav-group">
          {primaryNavigation.map((item) => (
            <NavigationLink key={item.href} {...item} pathname={pathname} onNavigate={() => setDrawerOpen(false)} />
          ))}
        </div>

        <button
          className="nav-section-button"
          type="button"
          onClick={() => setSecurityOpen((open) => !open)}
          aria-expanded={securityOpen}
        >
          <span>Security</span>
          {securityOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
        </button>
        {securityOpen && (
          <div className="nav-group nav-group-nested">
            {securityNavigation.map((item) => (
              <NavigationLink key={item.href} {...item} pathname={pathname} onNavigate={() => setDrawerOpen(false)} />
            ))}
            <NavigationLink href="/remediation" label="Remediation" icon={Wrench} pathname={pathname} onNavigate={() => setDrawerOpen(false)} />
            <NavigationLink href="/verification" label="Verification" icon={ShieldCheck} pathname={pathname} onNavigate={() => setDrawerOpen(false)} />
            <NavigationLink href="/reports" label="Reports" icon={FileText} pathname={pathname} onNavigate={() => setDrawerOpen(false)} />
          </div>
        )}

        <button
          className="nav-section-button"
          type="button"
          onClick={() => setWorkspaceOpen((open) => !open)}
          aria-expanded={workspaceOpen}
        >
          <span>Workspace</span>
          {workspaceOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
        </button>
        {workspaceOpen && (
          <div className="nav-group nav-group-nested">
            {workspaceNavigation.map((item) => (
              <NavigationLink key={item.href} {...item} pathname={pathname} onNavigate={() => setDrawerOpen(false)} />
            ))}
          </div>
        )}
      </nav>

      <div className="sidebar-footer">
        <Link className="profile-button" href="/login" aria-label="Sign in to AppGuard">
          <div className="profile-avatar">U</div>
          <div>
            <strong>AppGuard account</strong>
            <span>Sign in or create account</span>
          </div>
        </Link>
      </div>
    </>
  );

  return (
    <div className="app-shell">
      <aside className="sidebar">{navigation}</aside>

      {drawerOpen && (
        <div className="drawer-backdrop" role="presentation" onMouseDown={() => setDrawerOpen(false)}>
          <aside
            className="sidebar sidebar-mobile"
            aria-label="Mobile navigation"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button className="drawer-close" type="button" onClick={() => setDrawerOpen(false)} aria-label="Close navigation">
              <X size={20} />
            </button>
            {navigation}
          </aside>
        </div>
      )}

      <div className="main-column">
        <header className="topbar">
          <button className="menu-button" type="button" onClick={() => setDrawerOpen(true)} aria-label="Open navigation">
            <Menu size={20} />
          </button>
          <div className="breadcrumb">
            <span>Workspace</span>
            <ChevronRight size={14} aria-hidden="true" />
            <strong>{pathname === "/" ? "Overview" : pathname.split("/").filter(Boolean).join(" / ")}</strong>
          </div>
          <a className="help-link" href="/workspace/settings">
            <CircleHelp size={17} />
            <span>Help</span>
          </a>
        </header>
        <main className="main-content">{children}</main>
      </div>
    </div>
  );
}
