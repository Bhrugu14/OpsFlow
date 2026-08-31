import { handleApiError, ok } from "@/lib/api";
import { requireMembership } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/permissions";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const organizationId = searchParams.get("organizationId") ?? "";
    const q = searchParams.get("q")?.trim() ?? "";
    const membership = await requireMembership(organizationId);
    requirePermission(membership.role, "ticket:read");

    if (q.length < 2) return ok({ results: [] });

    const [tickets, projects, customers] = await Promise.all([
      prisma.ticket.findMany({
        where: {
          organizationId,
          OR: [{ title: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }]
        },
        select: { id: true, title: true, status: true, updatedAt: true },
        take: 10
      }),
      prisma.project.findMany({
        where: {
          organizationId,
          OR: [{ name: { contains: q, mode: "insensitive" } }, { key: { contains: q, mode: "insensitive" } }]
        },
        select: { id: true, name: true, key: true, updatedAt: true },
        take: 10
      }),
      prisma.customer.findMany({
        where: { organizationId, name: { contains: q, mode: "insensitive" } },
        select: { id: true, name: true, updatedAt: true },
        take: 10
      })
    ]);

    return ok({ results: { tickets, projects, customers } });
  } catch (error) {
    return handleApiError(error);
  }
}
