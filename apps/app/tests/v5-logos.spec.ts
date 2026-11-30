import { mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { hideDevOverlay } from "../e2e/helpers";

/**
 * Phase 12: a listed startup's logo comes from Brandfetch (its website domain), v5 on mock mode at 390px and 1440px, client id
 * `test-client` (playwright.v2.config.ts). The CDN is stubbed on the context: Sutragrid (sutragrid.com) has a logo, Medisetu (medisetu.in)
 * is unknown to Brandfetch (404 → our lettermark). Tatvagrid is claimed: it never asks Brandfetch.
 */
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
const asked: string[] = [];
const stubCdn = async (page: Page, has: string[] = ["sutragrid.com"]) => {
  asked.length = 0;
  await page.context().route(/cdn\.brandfetch\.io/, (r) => {
    const url = r.request().url();
    asked.push(url);
    return has.some((d) => url.includes(`/domain/${d}/`)) ? r.fulfill({ status: 200, contentType: "image/png", body: PNG }) : r.fulfill({ status: 404 });
  });
  await page.context().route(/tiles\.openfreemap\.org/, (r) => {
    if (/\.pbf/.test(r.request().url())) return r.fulfill({ status: 204 });
    return r.fulfill({ json: { tilejson: "3.0.0", tiles: ["https://tiles.openfreemap.org/planet/{z}/{x}/{y}.pbf"], minzoom: 0, maxzoom: 14, attribution: "OpenFreeMap" } });
  });
};
const open = async (page: Page, path: string, has?: string[]) => {
  await stubCdn(page, has);
  await page.goto(`${path}${path.includes("?") ? "&" : "?"}scenario=default`);
  await hideDevOverlay(page);
  await expect(page.locator("html")).toHaveAttribute("data-ui", "v2");
};
const row = (page: Page, name: string) => page.getByRole("list", { name: "Startups" }).getByRole("listitem").filter({ hasText: name });
const SUTRA = "https://cdn.brandfetch.io/domain/sutragrid.com/w/128/h/128/fallback/404/icon?c=test-client";

test.describe("v5 startup logos (Brandfetch)", () => {
  test("a listed startup's row draws its Brandfetch logo, sent with the origin only", async ({ page }) => {
    await open(page, "/discover?s=startups");
    const img = row(page, "Sutragrid").locator("img");
    await expect(img).toHaveAttribute("src", SUTRA);
    await expect(img).toHaveAttribute("referrerpolicy", "strict-origin");
    await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
    mkdirSync("../../screenshots/v5/phase-12", { recursive: true });
    await page.screenshot({ path: `../../screenshots/v5/phase-12/discover-${test.info().project.name}.png` });
  });

  test("a logo Brandfetch doesn't have falls back to the lettermark", async ({ page }) => {
    await open(page, "/discover?s=startups");
    await expect.poll(() => asked.some((u) => u.includes("/domain/medisetu.in/"))).toBe(true);
    await expect(row(page, "Medisetu").locator("img")).toHaveCount(0);
    await expect(row(page, "Medisetu").locator("[data-initial='M']")).toBeVisible();
  });

  test("a claimed startup never asks Brandfetch", async ({ page }) => {
    await open(page, "/discover?s=startups");
    await expect(row(page, "Tatvagrid")).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(asked.filter((u) => /tatvagrid|kalamlabs|aravindpath|ledgerly/.test(u))).toEqual([]);
    expect(asked.every((u) => u.startsWith("https://cdn.brandfetch.io/domain/") && u.endsWith("?c=test-client"))).toBe(true);
  });

  test("the Startup page of a listed startup draws the logo", async ({ page }) => {
    await open(page, "/startups/43");
    await expect(page.locator(`img[src="${SUTRA}"]`)).toBeVisible();
  });

  test("on the map a listed pin stays a grey lettermark, its sheet shows the logo", async ({ page }) => {
    await open(page, "/discover?s=startups", ["medisetu.in"]); // Medisetu is the listed pin the map spec uses: Sutragrid can sit in a cluster on a phone
    await page.getByRole("button", { name: "Map view" }).click();
    const pin = page.getByRole("button", { name: /^Medisetu/ });
    await expect(pin).toHaveAttribute("data-kind", "listed");
    await expect(pin.locator("img")).toHaveCount(0);
    await pin.click();
    await expect(page.getByRole("region", { name: "Selected startup" }).locator('img[src^="https://cdn.brandfetch.io/domain/medisetu.in/"]')).toBeVisible();
  });
});
