import { created, handleApiError, ok } from "@/lib/api";
import { requireMembership } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/permissions";
import { projectCreateSchema } from "@/lib/validation";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const organizationId = searchParams.get("organizationId") ?? "";
    const membership = await requireMembership(organizationId);
    requirePermission(membership.role, "project:read");

    const projects = await prisma.project.findMany({
      where: { organizationId },
      include: {
        team: { select: { id: true, name: true } },
        customer: { select: { id: true, name: true } },
        _count: { select: { tickets: true } }
      },
      orderBy: { updatedAt: "desc" },
      take: 50
    });

    return ok({ projects });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = projectCreateSchema.parse(await request.json());
    const membership = await requireMembership(body.organizationId);
    requirePermission(membership.role, "project:write");

    const project = await prisma.project.create({
      data: {
        organizationId: body.organizationId,
        name: body.name,
        key: body.key,
        description: body.description
      }
    });

    await writeAuditLog({
      organizationId: body.organizationId,
      actorId: membership.userId,
      action: "CREATED",
      entityType: "Project",
      entityId: project.id,
      metadata: { key: project.key }
    });

    return created({ project });
  } catch (error) {
    return handleApiError(error);
  }
}
