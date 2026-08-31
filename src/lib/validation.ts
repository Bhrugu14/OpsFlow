import { z } from "zod";

export const signupSchema = z.object({
  organizationName: z.string().min(2).max(80),
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(10)
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  organizationSlug: z.string().min(2)
});

export const projectCreateSchema = z.object({
  organizationId: z.string().min(1),
  name: z.string().min(2).max(120),
  key: z.string().min(2).max(12).regex(/^[A-Z0-9]+$/),
  description: z.string().max(1000).optional()
});

export const ticketCreateSchema = z.object({
  organizationId: z.string().min(1),
  projectId: z.string().min(1),
  customerId: z.string().optional(),
  assigneeId: z.string().optional(),
  title: z.string().min(3).max(180),
  description: z.string().max(5000).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM")
});

export const ticketMoveSchema = z.object({
  organizationId: z.string().min(1),
  ticketId: z.string().min(1),
  status: z.enum(["BACKLOG", "TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"]),
  position: z.number().int().min(0).default(0)
});

export const ticketListSchema = z.object({
  organizationId: z.string().min(1),
  projectId: z.string().optional(),
  status: z.enum(["BACKLOG", "TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"]).optional(),
  assigneeId: z.string().optional(),
  cursor: z.string().optional(),
  take: z.coerce.number().int().min(1).max(50).default(20),
  sort: z.enum(["updatedAt", "priority"]).default("updatedAt")
});

export const commentCreateSchema = z.object({
  organizationId: z.string().min(1),
  body: z.string().min(1).max(4000)
});
