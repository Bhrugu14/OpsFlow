import type { Prisma } from "@prisma/client";
import { created, handleApiError, ok } from "@/lib/api";
import { requireMembership } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { toCursorPage } from "@/lib/pagination";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/permissions";
import { ticketCreateSchema, ticketListSchema, ticketMoveSchema } from "@/lib/validation";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = ticketListSchema.parse(Object.fromEntries(searchParams.entries()));
    const membership = await requireMembership(query.organizationId);
    requirePermission(membership.role, "ticket:read");

    const where: Prisma.TicketWhereInput = {
      organizationId: query.organizationId,
      projectId: query.projectId,
      status: query.status,
      assigneeId: query.assigneeId
    };

    const tickets = await prisma.ticket.findMany({
      where,
      include: {
        project: { select: { id: true, key: true, name: true } },
        assignee: { select: { id: true, name: true, email: true } },
        customer: { select: { id: true, name: true } },
        _count: { select: { comments: true, attachments: true } }
      },
      cursor: query.cursor ? { id: query.cursor } : undefined,
      skip: query.cursor ? 1 : 0,
      take: query.take + 1,
      orderBy: query.sort === "priority" ? [{ priority: "desc" }, { updatedAt: "desc" }] : { updatedAt: "desc" }
    });

    return ok(toCursorPage(tickets, query.take));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = ticketCreateSchema.parse(await request.json());
    const membership = await requireMembership(body.organizationId);
    requirePermission(membership.role, "ticket:write");

    const ticket = await prisma.ticket.create({
      data: {
        organizationId: body.organizationId,
        projectId: body.projectId,
        customerId: body.customerId,
        assigneeId: body.assigneeId,
        reporterId: membership.userId,
        title: body.title,
        description: body.description,
        priority: body.priority
      }
    });

    await writeAuditLog({
      organizationId: body.organizationId,
      actorId: membership.userId,
      action: "CREATED",
      entityType: "Ticket",
      entityId: ticket.id,
      metadata: { title: ticket.title, priority: ticket.priority }
    });

    if (ticket.assigneeId) {
      const { notificationQueue } = await import("@/server/jobs/queues");
      await notificationQueue.add("ticket-assigned", {
        organizationId: body.organizationId,
        userId: ticket.assigneeId,
        title: "Ticket assigned",
        body: ticket.title
      });
    }

    return created({ ticket });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const body = ticketMoveSchema.parse(await request.json());
    const membership = await requireMembership(body.organizationId);
    requirePermission(membership.role, "ticket:write");

    const existing = await prisma.ticket.findFirstOrThrow({
      where: {
        id: body.ticketId,
        organizationId: body.organizationId
      }
    });

    const ticket = await prisma.ticket.update({
      where: { id: existing.id },
      data: {
        status: body.status,
        position: body.position
      }
    });

    await writeAuditLog({
      organizationId: body.organizationId,
      actorId: membership.userId,
      action: "STATUS_CHANGED",
      entityType: "Ticket",
      entityId: ticket.id,
      metadata: { status: ticket.status, position: ticket.position }
    });

    return ok({ ticket });
  } catch (error) {
    return handleApiError(error);
  }
}
