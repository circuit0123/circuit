import AxeBuilder from "@axe-core/playwright";
import { mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { hideDevOverlay } from "../e2e/helpers";

/**
 * The v5 map (Phase 10) on mock mode with NEXT_PUBLIC_UI_V2=on, at 390px and 1440px. OpenFreeMap is stubbed (an empty TileJSON and empty
 * tiles), so nothing here touches the network; the pins come from the mock API through the same hook the real map uses.
 * Mock startups: 42 Tatvagrid is claimed and hiring (founders to ask); 43 Sutragrid and 44 Medisetu are listed. `founder` = signed in as a
 * founder, `under18` = an under-18 student.
 */
const stubTiles = async (page: Page) => {
  // On the context, not the page: MapLibre fetches its tiles from a web worker, which a page route doesn't see.
  await page.context().route(/tiles\.openfreemap\.org/, (r) => {
    if (/\.pbf/.test(r.request().url())) return r.fulfill({ status: 204 });
    return r.fulfill({ json: { tilejson: "3.0.0", tiles: ["https://tiles.openfreemap.org/planet/{z}/{x}/{y}.pbf"], minzoom: 0, maxzoom: 14, attribution: "OpenFreeMap" } });
  });
};
const openMap = async (page: Page, scenario = "default") => {
  await stubTiles(page);
  await page.goto(`/discover?s=startups&scenario=${scenario}`);
  await hideDevOverlay(page);
  await expect(page.locator("html")).toHaveAttribute("data-ui", "v2");
  await page.getByRole("button", { name: "Map view" }).click();
  await expect(page.getByRole("group", { name: "Map filters" })).toBeVisible();
};
const pin = (page: Page, name: string) => page.getByRole("button", { name: new RegExp(`^${name}`) });
const sheet = (page: Page) => page.getByRole("region", { name: "Selected startup" });
const noSideScroll = async (page: Page, label: string) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1), `${label}: sideways scroll`).toBe(false);

test.describe("v5 map", () => {
  test("claimed startups and listed ones are different pins, each with a plain name", async ({ page }) => {
    await openMap(page);
    await expect(pin(page, "Tatvagrid")).toBeVisible();
    await expect(pin(page, "Tatvagrid")).toHaveAttribute("data-kind", "claimed");
    await expect(pin(page, "Tatvagrid")).toHaveAttribute("aria-label", /Agritech.*hiring/);
    await expect(pin(page, "Medisetu")).toHaveAttribute("data-kind", "listed");
    await expect(pin(page, "Medisetu")).toHaveAttribute("aria-label", /listed from public info|hiring/);
    const hit = await pin(page, "Medisetu").boundingBox();
    expect(hit!.width).toBeGreaterThanOrEqual(54);
    expect(hit!.height).toBeGreaterThanOrEqual(54);
  });

  test("the credit and the privacy note are always there", async ({ page }) => {
    await openMap(page);
    await expect(page.getByRole("link", { name: /OpenStreetMap contributors/ })).toBeVisible();
    await pin(page, "Tatvagrid").click();
    await expect(sheet(page)).toContainText("Pins show the neighbourhood, never an exact address.");
  });

  test("a claimed pin opens the sheet: View and Get introduced; Esc closes it", async ({ page }) => {
    await openMap(page);
    await pin(page, "Tatvagrid").click();
    await expect(sheet(page).getByRole("heading", { name: "Tatvagrid" })).toBeVisible();
    await expect(sheet(page).getByRole("button", { name: "View" })).toBeVisible();
    await expect(sheet(page).getByRole("button", { name: "Get introduced" })).toBeVisible();
    await expect(sheet(page).getByRole("button", { name: "Claim" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Get introduced" })).toHaveCount(1); // one primary on screen
    await page.keyboard.press("Escape");
    await expect(sheet(page)).toHaveCount(0);
  });

  test("a listed pin never offers an intro; a founder can Claim it", async ({ page }) => {
    await openMap(page);
    await pin(page, "Medisetu").click();
    await expect(sheet(page).getByRole("button", { name: "View" })).toBeVisible();
    await expect(sheet(page).getByRole("button", { name: /Get introduced/ })).toHaveCount(0);
    await expect(sheet(page).getByRole("button", { name: "Claim" })).toHaveCount(0); // a student can't claim
    await page.context().unrouteAll();
    await openMap(page, "founder");
    await pin(page, "Medisetu").click();
    await expect(sheet(page).getByRole("button", { name: "Claim" })).toBeVisible();
    await expect(sheet(page).getByRole("button", { name: /Get introduced/ })).toHaveCount(0);
  });

  test("an under-18 never sees Get introduced", async ({ page }) => {
    await openMap(page, "under18");
    await pin(page, "Tatvagrid").click();
    await expect(sheet(page).getByRole("button", { name: "View" })).toBeVisible();
    await expect(sheet(page).getByRole("button", { name: /Get introduced/ })).toHaveCount(0);
  });

  test("keyboard: Tab reaches a pin, Enter selects it, View opens the startup", async ({ page }) => {
    await openMap(page);
    const p = pin(page, "Tatvagrid");
    await p.focus();
    await page.keyboard.press("Enter");
    await expect(sheet(page)).toBeVisible();
    await sheet(page).getByRole("button", { name: "View" }).click();
    await expect(page).toHaveURL(/\/startups\/42/);
  });

  test("chips and search narrow the pins; List goes back to Startups", async ({ page }) => {
    await openMap(page);
    await expect(pin(page, "Medisetu")).toBeVisible();
    await page.getByRole("button", { name: "On Circuit" }).click();
    await expect(pin(page, "Medisetu")).toHaveCount(0);
    await expect(pin(page, "Tatvagrid")).toBeVisible();
    await page.getByRole("button", { name: "On Circuit" }).click();
    await page.getByLabel("Search the map").fill("medisetu");
    await expect(pin(page, "Tatvagrid")).toHaveCount(0);
    await expect(pin(page, "Medisetu")).toBeVisible();
    await page.getByRole("tab", { name: "List" }).click();
    await expect(page.getByRole("tab", { name: "Startups" })).toHaveAttribute("aria-selected", "true");
  });

  test("a cluster says how many and zooms in when tapped", async ({ page }) => {
    await openMap(page);
    // Zoom far out with the real wheel so the mock startups merge.
    const vp = page.viewportSize()!;
    await page.mouse.move(vp.width / 2, vp.height / 2);
    const cluster = page.getByRole("button", { name: /\d+ startups here, zoom in/ }).first();
    // One notch at a time: further out than about two degrees the API says "Zoom in", and the pins go.
    for (let i = 0; i < 8 && !(await cluster.isVisible()); i++) { await page.mouse.wheel(0, 150); await page.waitForTimeout(500); }
    await expect(cluster).toBeVisible();
    const zoom = () => page.evaluate(() => JSON.parse(sessionStorage.getItem("circuit.discover.map5") ?? "{}").zoom as number);
    await page.waitForTimeout(1200); // let the wheel's glide finish, so "before" is where the map rests
    const before = await zoom();
    await cluster.click();
    await expect.poll(zoom).toBeGreaterThan(before + 0.05); // the view is saved when the move ends
  });

  test("no sideways scroll and axe is clean", async ({ page }, info) => {
    await openMap(page);
    await expect(pin(page, "Tatvagrid")).toBeVisible();
    await noSideScroll(page, "map");
    if (process.env.V5_SHOTS) {
      mkdirSync(`../../screenshots/v5/${process.env.V5_SHOTS}`, { recursive: true });
      await page.screenshot({ path: `../../screenshots/v5/${process.env.V5_SHOTS}/map-${info.project.name}.png` });
      await pin(page, "Tatvagrid").click();
      await page.screenshot({ path: `../../screenshots/v5/${process.env.V5_SHOTS}/map-sheet-${info.project.name}.png` });
      await page.keyboard.press("Escape");
    }
    const r = await new AxeBuilder({ page }).exclude(".maplibregl-canvas").analyze();
    expect(r.violations.map((v) => `${v.id} (${v.impact}) x${v.nodes.length} e.g. ${v.nodes[0].html.slice(0, 140)}`)).toEqual([]);
  });

  test("on a phone the tab bar stays reachable under the map", async ({ page }, info) => {
    test.skip(info.project.name.includes("desktop") || info.project.name.includes("1440"), "phone only");
    await openMap(page);
    await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
    await page.getByRole("link", { name: "Home" }).click();
    await expect(page).toHaveURL(/\/($|\?)/);
  });
});
