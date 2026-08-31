import { expect, test } from "@playwright/test";

test("renders the operations board", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Operations board" })).toBeVisible();
  await expect(page.getByText("Investigate delayed SLA notification fan-out")).toBeVisible();
  await expect(page.getByLabel("Global search")).toBeVisible();
});
