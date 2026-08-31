import { created, handleApiError } from "@/lib/api";
import { requireMembership } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/permissions";
import { commentCreateSchema } from "@/lib/validation";

export async function POST(request: Request, context: { params: Promise<{ ticketId: string }> }) {
  try {
    const { ticketId } = await context.params;
    const body = commentCreateSchema.parse(await request.json());
    const membership = await requireMembership(body.organizationId);
    requirePermission(membership.role, "ticket:comment");

    const ticket = await prisma.ticket.findFirstOrThrow({
      where: {
        id: ticketId,
        organizationId: body.organizationId
      }
    });

    const comment = await prisma.comment.create({
      data: {
        organizationId: body.organizationId,
        ticketId,
        authorId: membership.userId,
        body: body.body
      }
    });

    await writeAuditLog({
      organizationId: body.organizationId,
      actorId: membership.userId,
      action: "COMMENTED",
      entityType: "Ticket",
      entityId: ticketId,
      metadata: { commentId: comment.id }
    });

    if (ticket.assigneeId && ticket.assigneeId !== membership.userId) {
      const { notificationQueue } = await import("@/server/jobs/queues");
      await notificationQueue.add("ticket-commented", {
        organizationId: body.organizationId,
        userId: ticket.assigneeId,
        title: "New comment",
        body: ticket.title
      });
    }

    return created({ comment });
  } catch (error) {
    return handleApiError(error);
  }
}
