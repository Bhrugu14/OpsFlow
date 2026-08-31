import type { Role } from "@prisma/client";
import { ApiError } from "./api";

export type Permission =
  | "workspace:manage"
  | "project:read"
  | "project:write"
  | "ticket:read"
  | "ticket:write"
  | "ticket:comment"
  | "notification:read"
  | "audit:read";

const rolePermissions: Record<Role, Permission[]> = {
  ADMIN: [
    "workspace:manage",
    "project:read",
    "project:write",
    "ticket:read",
    "ticket:write",
    "ticket:comment",
    "notification:read",
    "audit:read"
  ],
  MANAGER: [
    "project:read",
    "project:write",
    "ticket:read",
    "ticket:write",
    "ticket:comment",
    "notification:read",
    "audit:read"
  ],
  MEMBER: ["project:read", "ticket:read", "ticket:comment", "notification:read"]
};

export function can(role: Role, permission: Permission) {
  return rolePermissions[role].includes(permission);
}

export function requirePermission(role: Role, permission: Permission) {
  if (!can(role, permission)) {
    throw new ApiError(403, "You do not have permission to perform this action");
  }
}
