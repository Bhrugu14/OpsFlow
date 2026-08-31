import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import { ApiError } from "./api";

export type SessionClaims = {
  userId: string;
  organizationId: string;
  membershipId: string;
  role: "ADMIN" | "MANAGER" | "MEMBER";
};

const encoder = new TextEncoder();

function jwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is required");
  return encoder.encode(secret);
}

export async function createSessionToken(claims: SessionClaims) {
  return new SignJWT(claims)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(jwtSecret());
}

export async function verifySessionToken(token: string): Promise<SessionClaims> {
  const { payload } = await jwtVerify(token, jwtSecret());
  return payload as SessionClaims;
}

export async function requireSession(): Promise<SessionClaims> {
  const token = (await cookies()).get("opsflow_session")?.value;
  if (!token) throw new ApiError(401, "Authentication required");

  try {
    return await verifySessionToken(token);
  } catch {
    throw new ApiError(401, "Invalid session");
  }
}

export async function requireMembership(organizationId: string) {
  const session = await requireSession();
  if (session.organizationId !== organizationId) {
    throw new ApiError(403, "Cross-organization access is not allowed");
  }

  const membership = await prisma.membership.findUnique({
    where: {
      organizationId_userId: {
        organizationId,
        userId: session.userId
      }
    },
    include: { user: { select: { id: true, name: true, email: true } } }
  });

  if (!membership) throw new ApiError(403, "Workspace membership required");
  return membership;
}
