import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { ApiError, ok, handleApiError } from "@/lib/api";
import { createSessionToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for") ?? "local";
    await rateLimit(`login:${ip}`, Number(process.env.RATE_LIMIT_LOGIN) || 20, 60);

    const body = loginSchema.parse(await request.json());
    const organization = await prisma.organization.findUnique({
      where: { slug: body.organizationSlug },
      select: { id: true, name: true, slug: true }
    });
    if (!organization) throw new ApiError(401, "Invalid credentials");

    const user = await prisma.user.findUnique({
      where: { email: body.email.toLowerCase() }
    });
    if (!user) throw new ApiError(401, "Invalid credentials");

    const validPassword = await bcrypt.compare(body.password, user.passwordHash);
    if (!validPassword) throw new ApiError(401, "Invalid credentials");

    const membership = await prisma.membership.findUnique({
      where: {
        organizationId_userId: {
          organizationId: organization.id,
          userId: user.id
        }
      }
    });
    if (!membership) throw new ApiError(403, "Workspace membership required");

    const token = await createSessionToken({
      userId: user.id,
      organizationId: organization.id,
      membershipId: membership.id,
      role: membership.role
    });

    (await cookies()).set("opsflow_session", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/"
    });

    return ok({
      organization,
      user: { id: user.id, name: user.name, email: user.email },
      role: membership.role
    });
  } catch (error) {
    return handleApiError(error);
  }
}
