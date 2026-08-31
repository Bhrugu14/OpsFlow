import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { created, handleApiError } from "@/lib/api";
import { createSessionToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { signupSchema } from "@/lib/validation";

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// Two companies can share a name; append a numeric suffix until the slug is free.
async function uniqueSlug(base: string) {
  const candidate = base || "workspace";
  for (let attempt = 0; ; attempt += 1) {
    const slug = attempt === 0 ? candidate : `${candidate}-${attempt + 1}`;
    const existing = await prisma.organization.findUnique({ where: { slug }, select: { id: true } });
    if (!existing) return slug;
  }
}

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for") ?? "local";
    await rateLimit(`signup:${ip}`, Number(process.env.RATE_LIMIT_SIGNUP) || 10, 60);

    const body = signupSchema.parse(await request.json());
    const passwordHash = await bcrypt.hash(body.password, 12);
    const slug = await uniqueSlug(slugify(body.organizationName));

    const result = await prisma.$transaction(async (tx) => {
      const organization = await tx.organization.create({
        data: { name: body.organizationName, slug }
      });

      const user = await tx.user.create({
        data: {
          name: body.name,
          email: body.email.toLowerCase(),
          passwordHash
        }
      });

      const membership = await tx.membership.create({
        data: {
          organizationId: organization.id,
          userId: user.id,
          role: "ADMIN"
        }
      });

      await tx.auditLog.create({
        data: {
          organizationId: organization.id,
          actorId: user.id,
          action: "CREATED",
          entityType: "Organization",
          entityId: organization.id,
          metadata: { slug }
        }
      });

      return { organization, user, membership };
    });

    const token = await createSessionToken({
      userId: result.user.id,
      organizationId: result.organization.id,
      membershipId: result.membership.id,
      role: result.membership.role
    });

    (await cookies()).set("opsflow_session", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/"
    });

    return created({
      organization: result.organization,
      user: { id: result.user.id, name: result.user.name, email: result.user.email }
    });
  } catch (error) {
    return handleApiError(error);
  }
}
