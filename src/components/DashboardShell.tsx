import Link from "next/link";
import { Bell, Gauge, Search, Settings, UsersRound } from "lucide-react";
import { LogoutButton } from "@/components/LogoutButton";

const nav = ["Customers", "Projects", "Tickets", "Activity", "Reports"];

export function DashboardShell({
  children,
  orgName = "Workspace",
  role = "MEMBER"
}: {
  children: React.ReactNode;
  orgName?: string;
  role?: string;
}) {
  return (
    <div className="appFrame">
      <aside className="sidebar">
        <Link href="/" className="brand">
          <Gauge size={22} aria-hidden="true" />
          <span>OpsFlow</span>
        </Link>
        <nav>
          {nav.map((item) => (
            <a href="#" key={item} className={item === "Tickets" ? "active" : undefined}>
              {item}
            </a>
          ))}
        </nav>
        <div className="sidebarFooter">
          <button type="button" aria-label="Workspace users">
            <UsersRound size={18} />
          </button>
          <button type="button" aria-label="Notifications">
            <Bell size={18} />
          </button>
          <button type="button" aria-label="Settings">
            <Settings size={18} />
          </button>
        </div>
      </aside>
      <main className="workspace">
        <header className="topbar">
          <div className="searchBox">
            <Search size={17} aria-hidden="true" />
            <input aria-label="Global search" placeholder="Search tickets, projects, customers" />
          </div>
          <div className="profileActions">
            <span className="profileChip">
              {orgName} · {role}
            </span>
            <LogoutButton />
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}
