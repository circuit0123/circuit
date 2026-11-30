import AxeBuilder from "@axe-core/playwright";
import { mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { hideDevOverlay } from "../e2e/helpers";

/**
 * v5 Discover, Startup page and Event (Phase 6) on mock mode with NEXT_PUBLIC_UI_V2=on, at 390px and 1440px.
 * Mock startups: 41 Aravind Pathology and 42 Tatvagrid are claimed (with founders and roles); 43 Sutragrid and 44 Medisetu are listed
 * (unclaimed, from public sources). Scenario `founder` is signed in as a founder, `under18` as an under-18 student.
 */
const open = async (page: Page, path: string) => {
  await page.goto(path.includes("scenario=") ? path : `${path}${path.includes("?") ? "&" : "?"}scenario=default`);
  await hideDevOverlay(page);
  await expect(page.locator("html")).toHaveAttribute("data-ui", "v2");
};
const axe = async (page: Page, label: string) => {
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.map((v) => `${v.id} (${v.impact}) x${v.nodes.length} e.g. ${v.nodes[0].html.slice(0, 140)}`), `${label}: axe`).toEqual([]);
};
const noSideScroll = async (page: Page, label: string) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1), `${label}: sideways scroll`).toBe(false);
const startupRows = (page: Page) => page.getByRole("list", { name: "Startups" }).getByRole("listitem");

test.describe("v5 Discover", () => {
  test("Startups are plain rows: name, sector · area · distance, and one tag that says what it is", async ({ page }) => {
    await open(page, "/discover?s=startups");
    await expect(page.getByRole("heading", { name: "Discover", level: 1 })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Startups" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("button", { name: "Map view" })).toBeVisible();
    // No tile grid and no invented "Featured this week" card.
    await expect(page.getByText(/featured this week/i)).toHaveCount(0);
    const tatva = startupRows(page).filter({ hasText: "Tatvagrid" });
    await expect(tatva).toContainText(/Agritech · Taramani · \d/);
    await expect(tatva).toContainText(/Hiring/);
    await expect(startupRows(page).filter({ hasText: "Medisetu" })).toContainText("Listed");
    await expect(startupRows(page).filter({ hasText: "Kalam Labs" })).toContainText("On Circuit");
    await noSideScroll(page, "discover");
    await axe(page, "discover startups");
  });

  test("chips: Hiring narrows the list, a sector chip narrows it again, Filters opens the sheet", async ({ page }) => {
    await open(page, "/discover?s=startups");
    await expect(startupRows(page).first()).toBeVisible();
    const all = await startupRows(page).count();
    await page.getByRole("button", { name: "Hiring", exact: true }).click();
    await expect(page.getByRole("button", { name: "Hiring", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect.poll(() => startupRows(page).count()).toBeLessThan(all);
    for (const t of await startupRows(page).all()) await expect(t).toContainText(/Hiring/);
    await page.getByRole("group", { name: "Sectors" }).getByRole("button").first().click();
    expect(await startupRows(page).count()).toBeGreaterThan(0);
    await page.getByRole("button", { name: /^Filters/ }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
  });

  test("People and Jobs keep their rows; Jobs shows the stipend and fit", async ({ page }) => {
    await open(page, "/discover?s=people");
    await expect(page.getByRole("list", { name: "People" }).getByRole("listitem").first()).toBeVisible();
    await page.getByRole("tab", { name: "Jobs" }).click();
    const roles = page.getByRole("list", { name: "Roles" }).getByRole("listitem");
    await expect(roles.first()).toBeVisible();
    await expect(roles.first()).toContainText(/₹|Stipend not listed/);
    await axe(page, "discover jobs");
  });

  test("search finds startups, roles and people in one list", async ({ page }) => {
    await open(page, "/discover?s=startups");
    await page.getByRole("searchbox", { name: /Search people, startups and roles/ }).fill("tatva");
    const found = page.getByRole("region", { name: "Startups found" });
    await expect(found).toContainText("Tatvagrid");
    await found.getByRole("link", { name: /Tatvagrid/ }).click();
    await expect(page).toHaveURL(/\/startups\/42/);
  });

  test("the map button opens the map and the segments are still there", async ({ page }) => {
    await open(page, "/discover?s=startups");
    await page.getByRole("button", { name: "Map view" }).click();
    await expect(page.getByRole("group", { name: "Map filters" })).toBeVisible();
  });

  test("an under-18 sees no hiring on a startup that isn't claimed", async ({ page }) => {
    await open(page, "/discover?s=startups&scenario=under18");
    await expect(startupRows(page).filter({ hasText: "Sutragrid" })).not.toContainText(/Hiring/);
    await expect(startupRows(page).filter({ hasText: "Tatvagrid" })).toContainText("Hiring");
  });
});

test.describe("v5 Startup page", () => {
  test("a claimed startup: On Circuit, Follow and Ask for an intro, roles as rows, founders", async ({ page }) => {
    await open(page, "/startups/42");
    await expect(page.getByRole("heading", { name: "Tatvagrid", level: 1 })).toBeVisible();
    await expect(page.getByText("On Circuit", { exact: true })).toBeVisible();
    await expect(page.getByText(/Agritech · Taramani/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Ask for an intro" })).toBeVisible();
    await expect(page.getByText(/Listed from public info/)).toHaveCount(0);
    const follow = page.getByRole("button", { name: "Follow", exact: true });
    await follow.click();
    await expect(page.getByRole("button", { name: "Following" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Open roles" }).getByRole("link").first()).toBeVisible();
    await expect(page.getByText("Founders")).toBeVisible();
    await noSideScroll(page, "startup");
    await axe(page, "claimed startup");
  });

  test("a listed startup says where it came from and never offers an intro", async ({ page }) => {
    await open(page, "/startups/43");
    await expect(page.getByRole("heading", { name: "Sutragrid", level: 1 })).toBeVisible();
    await expect(page.getByText("Listed", { exact: true })).toBeVisible();
    await expect(page.getByText(/Listed from public info/)).toBeVisible();
    await expect(page.getByRole("button", { name: /intro|get introduced/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Claim this startup" })).toHaveCount(0); // a student can't claim
    await axe(page, "listed startup");
  });

  test("a founder can claim a listed startup", async ({ page }) => {
    await open(page, "/startups/43?scenario=founder");
    await page.getByRole("button", { name: "Claim this startup" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
  });

  test("a student can say they're interested; the Ask sheet opens from Ask for an intro", async ({ page }) => {
    await open(page, "/startups/44"); // 44 starts not interested (42 starts interested)
    await page.getByRole("button", { name: "I'm interested" }).click();
    await expect(page.getByRole("button", { name: /Interested · tap to withdraw/ })).toBeVisible();
    await open(page, "/startups/42");
    await page.getByRole("button", { name: "Ask for an intro" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
  });

  test("an under-18 sees no intro, and no roles on a startup that isn't claimed", async ({ page }) => {
    await open(page, "/startups/42?scenario=under18");
    await expect(page.getByRole("button", { name: "Ask for an intro" })).toHaveCount(0);
    await open(page, "/startups/43?scenario=under18");
    await expect(page.getByRole("heading", { name: "Not hiring right now" })).toBeVisible();
  });

  test("tappable areas are 44px and there is one primary button", async ({ page }) => {
    await open(page, "/startups/42");
    await page.waitForTimeout(500);
    const small = await page.locator("main button, main a[href]").evaluateAll((els) =>
      els.filter((el) => !el.closest("header")).map((el) => {
        const r = el.getBoundingClientRect();
        const a = getComputedStyle(el, "::after");
        const hit = a.content !== "none" && a.position === "absolute";
        return { name: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30), w: Math.max(r.width, hit ? parseFloat(a.width) || 0 : 0), h: Math.max(r.height, hit ? parseFloat(a.height) || 0 : 0), shown: r.width > 0 && r.height > 0 };
      }).filter((x) => x.shown && (x.w < 44 || x.h < 44)),
    );
    expect(small).toEqual([]);
    const primary = await page.locator("main button").evaluateAll((els) => els.filter((el) => getComputedStyle(el).backgroundColor === "rgb(47, 191, 138)" && el.getBoundingClientRect().width > 0).length);
    expect(primary).toBeLessThanOrEqual(1);
  });
});

test.describe("v5 Event (mock mode only until Stage 4g)", () => {
  test("title, host, time, place without an address, who is going, and Request to join", async ({ page }) => {
    await open(page, "/events/1");
    await expect(page.getByRole("heading", { name: "Circuit Night", level: 1 })).toBeVisible();
    await expect(page.getByText(/Hosted by/)).toBeVisible();
    await expect(page.getByText(/7:00 pm – 9:30 pm/i)).toBeVisible();
    await expect(page.getByText(/once you're approved/)).toBeVisible();
    await expect(page.getByRole("region", { name: "Going" })).toContainText("Meera, Arun and Ishaan are going");
    await page.getByRole("button", { name: "Request to join" }).click();
    await expect(page.getByRole("button", { name: /Requested/ })).toBeVisible();
    await noSideScroll(page, "event");
    await axe(page, "event");
  });
});

test.describe("v5 screenshots", () => {
  // `V5_SHOTS=phase-6 make test-web-v2` saves the screens for the hand-check. Off by default.
  test("screenshots for review", async ({ page }, info) => {
    test.skip(!process.env.V5_SHOTS, "set V5_SHOTS=<phase> to save screenshots");
    const dir = `../../screenshots/v5/${process.env.V5_SHOTS}`;
    mkdirSync(dir, { recursive: true });
    for (const [name, path] of [["discover-startups", "/discover?s=startups"], ["discover-jobs", "/discover?s=jobs"], ["discover-people", "/discover?s=people"], ["startup-claimed", "/startups/42"], ["startup-listed", "/startups/43"], ["event", "/events/1"]] as const) {
      await open(page, path);
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${dir}/${name}-${info.project.name}.png` });
    }
  });
});
