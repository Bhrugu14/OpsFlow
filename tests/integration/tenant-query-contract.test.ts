import { describe, expect, it } from "vitest";
import { ticketListSchema } from "@/lib/validation";

describe("ticket query contract", () => {
  it("requires an organization id for tenant-scoped list queries", () => {
    const result = ticketListSchema.safeParse({ status: "TODO" });
    expect(result.success).toBe(false);
  });

  it("normalizes cursor pagination defaults", () => {
    const result = ticketListSchema.parse({ organizationId: "org_1" });
    expect(result.take).toBe(20);
    expect(result.sort).toBe("updatedAt");
  });
});
