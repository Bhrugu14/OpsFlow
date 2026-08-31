import { describe, expect, it } from "vitest";
import { can } from "@/lib/permissions";

describe("permissions", () => {
  it("allows admins to manage the workspace", () => {
    expect(can("ADMIN", "workspace:manage")).toBe(true);
  });

  it("prevents members from mutating tickets", () => {
    expect(can("MEMBER", "ticket:write")).toBe(false);
  });

  it("allows members to comment on tickets", () => {
    expect(can("MEMBER", "ticket:comment")).toBe(true);
  });
});
