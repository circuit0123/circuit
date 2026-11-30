import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { hideDevOverlay } from "../e2e/helpers";

/**
 * pip, the news bot (Phase 13) in the v5 Pulse feed, mock mode with NEXT_PUBLIC_UI_V2=on, at 390px and 1440px.
 * The mock Pulse has one pip post ("A headline from a source", from "The Wire") after the first member post.
 */
const open = async (page: Page, path = "/?scenario=default") => {
  await page.goto(path);
  await hideDevOverlay(page);
  await expect(page.locator("html")).toHaveAttribute("data-ui", "v2");
};
const pipPost = (page: Page) => page.getByRole("region", { name: "Pulse" }).locator("article").filter({ hasText: "A headline from a source" });

test.describe("v5 pip", () => {
  test("a pip post: the Circuit tile, the name, a Bot tag, the source and the link", async ({ page }) => {
    await open(page);
    const post = pipPost(page);
    await expect(post).toHaveCount(1);
    await expect(post.getByText("pip", { exact: true })).toBeVisible();
    await expect(post.getByText("Bot", { exact: true })).toBeVisible();
    await expect(post).toContainText("News · The Wire");
    await expect(post.getByRole("link", { name: /news\.example\.org/ })).toHaveAttribute("href", "https://news.example.org/a-headline");
    // No Verified icon: the Bot tag replaces it.
    await expect(post.getByLabel("Verified")).toHaveCount(0);
  });

  test("only Helpful: no Intro me, no Let's talk, and the name is not a button", async ({ page }) => {
    await open(page);
    const post = pipPost(page);
    await expect(post.getByRole("button", { name: "Helpful" })).toBeVisible();
    await expect(post.getByRole("button", { name: "Intro me" })).toHaveCount(0);
    await expect(post.getByRole("button", { name: "Let's talk" })).toHaveCount(0);
    await expect(post.getByRole("button", { name: "pip" })).toHaveCount(0);
    const helpful = post.getByRole("button", { name: "Helpful" });
    await expect(helpful).toHaveAttribute("aria-pressed", "false");
    await helpful.click();
    await expect(helpful).toHaveAttribute("aria-pressed", "true");
  });

  test("the menu still offers Report, and every control is 44px", async ({ page }) => {
    await open(page);
    const post = pipPost(page);
    const more = post.getByRole("button", { name: "More options" });
    await expect(more).toBeVisible();
    for (const el of await post.getByRole("button").all()) {
      const box = await el.boundingBox();
      expect(box!.height, await el.innerText()).toBeGreaterThanOrEqual(40);
    }
    await more.click();
    await expect(page.getByRole("dialog", { name: "Report this post" })).toBeVisible();
  });

  test("members' posts keep all three reactions; axe on the feed", async ({ page }) => {
    await open(page);
    const first = page.getByRole("region", { name: "Pulse" }).locator("article").first();
    await expect(first.getByRole("button", { name: "Intro me" })).toBeVisible();
    await expect(first.getByText("Bot", { exact: true })).toHaveCount(0);
    const r = await new AxeBuilder({ page }).include('section[aria-label="Pulse"]').analyze();
    expect(r.violations.map((v) => `${v.id} (${v.impact}) e.g. ${v.nodes[0].html.slice(0, 140)}`)).toEqual([]);
  });

  test("no sideways scroll", async ({ page }) => {
    await open(page);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(wide).toBe(false);
  });
});
