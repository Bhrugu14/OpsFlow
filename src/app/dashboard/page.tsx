import { redirect } from "next/navigation";
import { KanbanBoard, type TicketCard } from "@/components/kanban/KanbanBoard";
import { DashboardShell } from "@/components/DashboardShell";
import { requireSession } from "@/lib/auth";
import { getCachedOrganization } from "@/lib/cache";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function toCard(ticket: {
  id: string;
  title: string;
  status: TicketCard["status"];
  priority: TicketCard["priority"];
  project: { key: string };
  customer: { name: string } | null;
  assignee: { name: string } | null;
}): TicketCard {
  return {
    id: ticket.id,
    reference: `${ticket.project.key}-${ticket.id.slice(-4).toUpperCase()}`,
    title: ticket.title,
    status: ticket.status,
    priority: ticket.priority,
    customer: ticket.customer?.name ?? "No customer",
    assignee: ticket.assignee?.name ?? "Unassigned"
  };
}

export default async function DashboardPage() {
  let session;
  try {
    session = await requireSession();
  } catch {
    redirect("/login");
  }

  const [organization, tickets, openCount] = await Promise.all([
    getCachedOrganization(session.organizationId),
    prisma.ticket.findMany({
      where: { organizationId: session.organizationId },
      orderBy: [{ status: "asc" }, { position: "asc" }],
      take: 200,
      select: {
        id: true,
        title: true,
        status: true,
        priority: true,
        project: { select: { key: true } },
        customer: { select: { name: true } },
        assignee: { select: { name: true } }
      }
    }),
    prisma.ticket.count({
      where: { organizationId: session.organizationId, status: { not: "DONE" } }
    })
  ]);

  return (
    <DashboardShell orgName={organization?.name ?? "Workspace"} role={session.role}>
      <div className="dashboardHeader">
        <div>
          <p className="eyebrow">{organization?.name ?? "Workspace"}</p>
          <h1>Operations board</h1>
        </div>
        <div className="dashboardMetrics">
          <span>{openCount} open tickets</span>
          <span>{tickets.length} shown</span>
          <span>{session.role}</span>
        </div>
      </div>
      <KanbanBoard organizationId={session.organizationId} initialTickets={tickets.map(toCard)} />
    </DashboardShell>
  );
}
