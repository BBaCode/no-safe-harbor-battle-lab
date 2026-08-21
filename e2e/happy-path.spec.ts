import { expect, test } from "@playwright/test";
import { encode } from "next-auth/jwt";
import { e2eAuth } from "./auth-fixture";

test("authors a card, battles, records notes, and reloads the snapshot", async ({ context, page }) => {
  const sessionToken = await encode({
    secret: e2eAuth.secret,
    token: { githubId: e2eAuth.githubId },
    maxAge: 60 * 60,
  });
  await context.addCookies([
    {
      name: "next-auth.session-token",
      value: sessionToken,
      url: e2eAuth.baseUrl,
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);

  await page.goto("/");
  await page.getByRole("button", { name: "Studio" }).click();
  const attack = page.locator("article").filter({ hasText: "Basic Attack" }).first();
  await attack.getByRole("button", { name: "Clone" }).click();
  await expect(page.getByLabel("Read-only definition JSON")).toHaveAttribute("readonly", "");
  await page.getByLabel("Name").fill("Test Broadside");
  await page.getByLabel("Energy cost").fill("2");
  await expect(page.getByLabel("Read-only definition JSON")).toHaveValue(/"cost": 2/);
  await page.getByRole("button", { name: "Validate & save" }).click();
  await expect(page.getByText("Test Broadside").first()).toBeVisible();

  await page.getByRole("button", { name: "Setup" }).click();
  const broadside = page.locator(".manifest-row").filter({ hasText: "Test Broadside" });
  await broadside.getByRole("button", { name: "+" }).click();
  await page.getByRole("button", { name: /Tar Slinger/ }).click();
  await page.getByRole("button", { name: "Save snapshot" }).click();
  await page.getByRole("button", { name: /Start encounter/ }).click();

  await page.getByRole("button", { name: "Pitch Bomb" }).click();
  await page.getByRole("button", { name: /Developer drawer/ }).click();
  const developer = page.locator(".developer");
  await developer.getByLabel("Add to hand").selectOption("fire-cannons");
  await developer.getByRole("button", { name: "Add" }).click();
  await page.locator("button.playing-card").filter({ hasText: "Fire Cannons" }).first().click();
  await expect(page.getByText("Victory", { exact: false }).first()).toBeVisible();
  await page.getByPlaceholder("What happened? What should change?").fill("The cannon loop landed clearly and the log explained every modifier.");
  await page.locator(".rating").getByRole("button", { name: "4" }).click();
  await page.getByRole("button", { name: /Save playtest record/ }).click();

  await page.getByRole("button", { name: "Experiments" }).click();
  const saved = page.locator(".saved-card").filter({ hasText: "Cannon calibration" }).first();
  await expect(saved.getByText("victory")).toBeVisible();
  await saved.getByRole("button", { name: "Load", exact: true }).click();
  await expect(page.getByLabel("Name")).toHaveValue("Cannon calibration");
});
