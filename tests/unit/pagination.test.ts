import { describe, expect, it } from "vitest";
import { toCursorPage } from "@/lib/pagination";

describe("toCursorPage", () => {
  it("returns a next cursor when one extra record is fetched", () => {
    const page = toCursorPage([{ id: "one" }, { id: "two" }, { id: "three" }], 2);
    expect(page.items).toEqual([{ id: "one" }, { id: "two" }]);
    expect(page.nextCursor).toBe("two");
  });

  it("omits the cursor on the final page", () => {
    const page = toCursorPage([{ id: "one" }], 2);
    expect(page.nextCursor).toBeNull();
  });
});
