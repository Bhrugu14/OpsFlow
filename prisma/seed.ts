import { PrismaClient, type Role, type TicketStatus, type TicketPriority } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEMO_PASSWORD = "password123!";

type SeedUser = { name: string; email: string; role: Role };

const workspaces: Array<{
  name: string;
  slug: string;
  users: SeedUser[];
  customers: string[];
  team: string;
  projects: Array<{ name: string; key: string }>;
}> = [
  {
    name: "Acme Inc",
    slug: "acme-inc",
    team: "Platform",
    users: [
      { name: "Priya Shah", email: "priya@acme.test", role: "ADMIN" },
      { name: "Mateo Ruiz", email: "mateo@acme.test", role: "MANAGER" },
      { name: "Ava Chen", email: "ava@acme.test", role: "MEMBER" }
    ],
    customers: ["Northstar Labs", "Vertex Works", "Halcyon Retail"],
    projects: [
      { name: "Onboarding", key: "ONB" },
      { name: "Reliability", key: "REL" }
    ]
  },
  {
    name: "Globex",
    slug: "globex",
    team: "Operations",
    users: [
      { name: "Dana Iyer", email: "dana@globex.test", role: "ADMIN" },
      { name: "Sam Okoro", email: "sam@globex.test", role: "MEMBER" }
    ],
    customers: ["Initech", "Umbrella Co"],
    projects: [{ name: "Support Desk", key: "SUP" }]
  }
];

const statuses: TicketStatus[] = ["BACKLOG", "TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"];
const priorities: TicketPriority[] = ["LOW", "MEDIUM", "HIGH", "URGENT"];

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  for (const ws of workspaces) {
    const organization = await prisma.organization.upsert({
      where: { slug: ws.slug },
      update: { name: ws.name },
      create: { name: ws.name, slug: ws.slug }
    });

    const memberships = [];
    for (const u of ws.users) {
      const user = await prisma.user.upsert({
        where: { email: u.email },
        update: { name: u.name },
        create: { name: u.name, email: u.email, passwordHash }
      });
      const membership = await prisma.membership.upsert({
        where: { organizationId_userId: { organizationId: organization.id, userId: user.id } },
        update: { role: u.role },
        create: { organizationId: organization.id, userId: user.id, role: u.role }
      });
      memberships.push({ ...membership, user });
    }

    const team = await prisma.team.create({
      data: { organizationId: organization.id, name: ws.team }
    });

    const customers = await Promise.all(
      ws.customers.map((name) =>
        prisma.customer.create({ data: { organizationId: organization.id, name } })
      )
    );

    for (const p of ws.projects) {
      const project = await prisma.project.upsert({
        where: { organizationId_key: { organizationId: organization.id, key: p.key } },
        update: { name: p.name },
        create: {
          organizationId: organization.id,
          teamId: team.id,
          customerId: customers[0]?.id,
          name: p.name,
          key: p.key,
          description: `${p.name} work for ${ws.name}`
        }
      });

      for (let i = 0; i < 12; i += 1) {
        const reporter = memberships[i % memberships.length];
        const assignee = memberships[(i + 1) % memberships.length];
        const status = statuses[i % statuses.length];
        await prisma.ticket.create({
          data: {
            organizationId: organization.id,
            projectId: project.id,
            customerId: customers[i % customers.length]?.id,
            reporterId: reporter.userId,
            assigneeId: i % 4 === 0 ? null : assignee.userId,
            title: `${p.key}: ${sampleTitles[i % sampleTitles.length]}`,
            description: "Seeded ticket for local development and demos.",
            status,
            priority: priorities[i % priorities.length],
            position: i
          }
        });
      }
    }

    // A handful of comments, notifications, and audit entries so the feeds are non-empty.
    const someTickets = await prisma.ticket.findMany({
      where: { organizationId: organization.id },
      take: 5
    });
    for (const ticket of someTickets) {
      await prisma.comment.create({
        data: {
          organizationId: organization.id,
          ticketId: ticket.id,
          authorId: memberships[0].userId,
          body: "Kicking this off — will report back after triage."
        }
      });
      await prisma.auditLog.create({
        data: {
          organizationId: organization.id,
          actorId: memberships[0].userId,
          action: "CREATED",
          entityType: "Ticket",
          entityId: ticket.id,
          metadata: { title: ticket.title }
        }
      });
      if (ticket.assigneeId) {
        await prisma.notification.create({
          data: {
            organizationId: organization.id,
            userId: ticket.assigneeId,
            title: "Ticket assigned",
            body: ticket.title
          }
        });
      }
    }
  }

  console.log("Seed complete. Login with any seeded email and password:", DEMO_PASSWORD);
  console.log("e.g. workspace slug 'acme-inc', email 'priya@acme.test' (ADMIN)");
}

const sampleTitles = [
  "Provision enterprise onboarding workspace",
  "Investigate delayed SLA notification fan-out",
  "Add audit event for customer data export",
  "Review cursor pagination query plan",
  "Ship Redis-backed organization cache",
  "Tighten rate limits on auth endpoints",
  "Backfill missing project keys",
  "Wire real-time board updates",
  "Document tenant isolation guarantees",
  "Add integration test for cross-org access",
  "Reduce cold-start on worker queue",
  "Triage flapping health check"
];

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
