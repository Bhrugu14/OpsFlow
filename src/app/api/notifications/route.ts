import { handleApiError, ok } from "@/lib/api";
import { requireMembership } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/permissions";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const organizationId = searchParams.get("organizationId") ?? "";
    const membership = await requireMembership(organizationId);
    requirePermission(membership.role, "notification:read");

    const notifications = await prisma.notification.findMany({
      where: {
        organizationId,
        userId: membership.userId
      },
      orderBy: { createdAt: "desc" },
      take: 30
    });

    return ok({ notifications });
  } catch (error) {
    return handleApiError(error);
  }
}
