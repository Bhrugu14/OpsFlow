import Link from "next/link";
import { Activity, Bell, Building2, KanbanSquare, Search, ShieldCheck } from "lucide-react";

const capabilities = [
  { icon: Building2, label: "Tenant workspaces", value: "Organization-scoped data model" },
  { icon: ShieldCheck, label: "RBAC", value: "Admin, manager, and member permissions" },
  { icon: KanbanSquare, label: "Operations board", value: "Projects, tickets, comments, and status flow" },
  { icon: Bell, label: "Notifications", value: "Queued delivery through BullMQ" },
  { icon: Search, label: "Search", value: "Server-side search across work objects" },
  { icon: Activity, label: "Audit trail", value: "Business events captured for review" }
];

export default function Home() {
  return (
    <main className="shell">
      <section className="hero">
        <div>
          <p className="eyebrow">OpsFlow</p>
          <h1>Multi-tenant operations for teams that run complex work.</h1>
          <p className="heroCopy">
            A focused SaaS platform for companies managing teams, customers, projects, tickets, activity,
            notifications, reports, and workspace settings.
          </p>
          <div className="heroActions">
            <Link href="/dashboard" className="primaryAction">
              Open workspace
            </Link>
            <a href="/api/health" className="secondaryAction">
              API health
            </a>
          </div>
        </div>
        <div className="systemPanel" aria-label="OpsFlow system topology">
          <div className="companyList">
            <span>Acme Inc</span>
            <span>Northstar Labs</span>
            <span>Vertex Works</span>
          </div>
          <div className="apiNode">SaaS API</div>
          <div className="infraList">
            <span>PostgreSQL</span>
            <span>Redis</span>
            <span>Worker Queue</span>
            <span>WebSocket Server</span>
          </div>
        </div>
      </section>

      <section className="capabilityGrid">
        {capabilities.map((item) => (
          <article className="capability" key={item.label}>
            <item.icon size={20} aria-hidden="true" />
            <h2>{item.label}</h2>
            <p>{item.value}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
