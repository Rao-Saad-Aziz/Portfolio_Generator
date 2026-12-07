import { test, expect } from "@playwright/test";
test("public pages fit the viewport and expose keyboard navigation", async ({
  page,
}) => {
  for (const path of ["/", "/about", "/contact"]) {
    await page.goto(path);
    await expect(page.locator("h1")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
    await page.keyboard.press("Tab");
    await expect(page.getByText("Skip to content")).toBeFocused();
  }
});
test("unauthenticated admin redirects to sign in", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login/);
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
});
