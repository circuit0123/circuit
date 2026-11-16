import AxeBuilder from "@axe-core/playwright";
import { mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { checkPage as axeCheck } from "../e2e/helpers";

/**
 * ui_v2 (docs/ui-v2-plan.md §6) on mock mode with NEXT_PUBLIC_UI_V2=on: each rebuilt screen renders at 390px and 1440px, with axe.
 * Runs on playwright.v2.config.ts. The flag-off run (playwright.mock.config.ts) ignores this file and is the proof the old UI is unchanged.
 */
const checkPage = (page: Page, label: string) => axeCheck(page, label, { exclude: ["nav.material", "header.material", "div.material"] });

const open = async (page: Page, path: string) => {
  await page.goto(path.includes("?") ? path : `${path}?scenario=default`);
  await expect(page.locator("html")).toHaveAttribute("data-ui", "v2");
};
const checkAxeIn = async (page: Page, include: string) => {
  const axe = await new AxeBuilder({ page }).include(include).analyze();
  expect(axe.violations.map((v) => `${v.id} (${v.impact}) x${v.nodes.length}`), `${include}: axe`).toEqual([]);
};
const phoneOnly = (info: { project: { name: string } }) => info.project.name === "phone";

test.describe("ui_v2", () => {
  test("Home: v5 header, and on the phone the four-tab bar", async ({ page }, info) => {
    await open(page, "/");
    await expect(page.getByRole("heading", { name: "Today", level: 1 })).toBeAttached();
    await expect(page.getByRole("img", { name: "Circuit" }).first()).toBeVisible();
    const header = page.locator("main header:visible").first();
    await expect(header.getByRole("link", { name: "New build log" })).toBeVisible();
    await expect(header.getByRole("link", { name: /^Profile/ })).toBeVisible();
    await expect(page.getByRole("link", { name: "Settings" })).toHaveCount(0); // Settings is on Profile now
    if (phoneOnly(info)) {
      const bar = page.getByRole("navigation", { name: "Main" });
      await expect(bar).toBeVisible();
      await expect(bar.getByRole("link")).toHaveCount(4);
      for (const name of [/^Home/, /^Intros/, /^Discover/, /^Inbox/]) await expect(bar.getByRole("link", { name })).toBeVisible();
      await expect(bar.getByRole("link", { name: /Profile|Circuits/ })).toHaveCount(0);
      await expect(bar.getByRole("link", { name: /^Home/ })).toHaveAttribute("aria-current", "page");
      await expect(bar.getByRole("button", { name: "New build log" })).toHaveCount(0); // the + moved to the header
      // Every target is at least 44px, in the bar and the header.
      for (const el of [...(await bar.getByRole("link").all()), ...(await header.getByRole("link").all())]) {
        const box = await el.boundingBox();
        expect(box!.width, await el.innerText()).toBeGreaterThanOrEqual(44);
        expect(box!.height, await el.innerText()).toBeGreaterThanOrEqual(44);
      }
    }
    await checkPage(page, "home");
  });

  test("Tabs: Home, Intros, Discover and Inbox, each with the current one marked", async ({ page }, info) => {
    test.skip(!phoneOnly(info), "the bar is for phones; the desktop rail is covered below");
    await open(page, "/");
    const bar = page.getByRole("navigation", { name: "Main" });
    for (const [name, url, heading] of [["Intros", /\/intros/, "Intros"], ["Discover", /\/discover/, /Startups|People|Jobs|Nearby/], ["Inbox", /\/inbox/, "Inbox"]] as const) {
      await bar.getByRole("link", { name: new RegExp(`^${name}`) }).click();
      await expect(page).toHaveURL(url);
      await expect(bar.getByRole("link", { name: new RegExp(`^${name}`) })).toHaveAttribute("aria-current", "page");
      await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
    }
    await bar.getByRole("link", { name: /^Home/ }).click();
    await expect(bar.getByRole("link", { name: /^Home/ })).toHaveAttribute("aria-current", "page");
  });

  test("Badges come from real data and say so in the name", async ({ page }, info) => {
    test.skip(!phoneOnly(info), "phone bar");
    await open(page, "/?scenario=requests"); // one intro asked of you and one passing through you
    const bar = page.getByRole("navigation", { name: "Main" });
    await expect(bar.getByRole("link", { name: "Intros, 2 new" })).toBeVisible();
    await open(page, "/?scenario=empty");
    await expect(bar.getByRole("link", { name: "Intros" })).toBeVisible(); // no badge, so the plain name
    await expect(bar.getByRole("link", { name: /new$/ })).toHaveCount(0);
  });

  test("Intros: an honest screen until Phase 4, and none for under-18s", async ({ page }) => {
    await open(page, "/intros?scenario=requests");
    await expect(page.getByRole("heading", { name: "Intros", level: 1 })).toBeVisible();
    await expect(page.getByText("2 introductions are waiting for your answer.")).toBeVisible();
    await checkPage(page, "intros");
    await open(page, "/intros?scenario=under18");
    await expect(page.getByText("Introductions aren't available on accounts under 18.")).toBeVisible();
  });

  test("The + is only there while Pulse is on", async ({ page }) => {
    await open(page, "/?scenario=pulse_off");
    await expect(page.locator("main header:visible").first().getByRole("link", { name: /^Profile/ })).toBeVisible();
    await expect(page.getByRole("link", { name: "New build log" })).toHaveCount(0);
  });

  test("Focus is visible on the bar", async ({ page }, info) => {
    test.skip(!phoneOnly(info), "phone bar");
    await open(page, "/");
    const link = page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: /^Intros/ });
    await link.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab"); // a key press, so :focus-visible applies
    const ring = await link.evaluate((el) => { const c = getComputedStyle(el); return [c.outlineStyle, c.outlineWidth, c.outlineColor]; });
    expect(ring).toEqual(["solid", "2px", "rgb(47, 191, 138)"]);
  });

  test("Profile is a pushed screen: Back, Notifications and Settings, no tab bar", async ({ page }, info) => {
    await open(page, "/");
    await page.locator("main header:visible").first().getByRole("link", { name: /^Profile/ }).click();
    await expect(page).toHaveURL(/\/profile/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const header = page.locator("main header:visible").first();
    await expect(header.getByRole("link", { name: "Settings" })).toBeVisible();
    await expect(header.getByRole("link", { name: /^Notifications/ })).toBeVisible();
    if (phoneOnly(info)) {
      await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(0);
    } else {
      await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Profile" })).toHaveAttribute("aria-current", "page");
    }
    await header.getByRole("link", { name: "Back to Home" }).click();
    await expect(page).toHaveURL(/:\d+\/(\?.*)?$/);
  });

  test("the page stays dark whatever the system theme says", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await open(page, "/");
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(11, 13, 12)"); // kit ink-950
  });

  test("v5 foundations: kit colours, type, radius, motion, icons and logo on /design", async ({ page }) => {
    await open(page, "/design");
    const v5 = page.locator('section[aria-label="v5 foundations"]');
    await expect(v5).toBeVisible();
    const css = (sel: string, prop: string) => v5.locator(sel).first().evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);
    // Colour: semantic tokens resolve to the kit palette.
    expect(await css("span.bg-accent", "background-color")).toBe("rgb(47, 191, 138)");
    expect(await css("span.bg-surface", "background-color")).toBe("rgb(23, 26, 25)");
    expect(await css("span.bg-highlight", "background-color")).toBe("rgb(255, 138, 115)");
    // Type scale: size / line height / weight / tracking.
    expect([await css("p.text-display", "font-size"), await css("p.text-display", "line-height"), await css("p.text-display", "font-weight")]).toEqual(["28px", "34px", "600"]);
    expect(await css("p.text-display", "letter-spacing")).toBe("-0.7px");
    expect([await css("p.text-headline", "font-size"), await css("p.text-headline", "line-height")]).toEqual(["17px", "22px"]);
    expect([await css("p.text-caption", "font-size"), await css("p.text-caption", "line-height")]).toEqual(["12px", "16px"]);
    // Radius scale replaces Tailwind's under v5.
    expect(await css("span.rounded-sm", "border-radius")).toBe("8px");
    expect(await css("span.rounded-lg", "border-radius")).toBe("20px");
    expect(await css("span.rounded-xl", "border-radius")).toBe("28px");
    // 27 icons and the three logo forms.
    await expect(v5.getByRole("list", { name: "Icons" }).locator("li svg")).toHaveCount(27);
    await expect(v5.getByRole("img", { name: "Circuit" })).toHaveCount(3);
    await checkAxeIn(page, 'section[aria-label="v5 foundations"]');
  });

  test("v5 motion: 175ms press with the kit easing, and nothing moves under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await open(page, "/design");
    const press = page.locator('section[aria-label="v5 foundations"]').getByRole("button", { name: "Press me" });
    expect(await press.evaluate((el) => getComputedStyle(el).transitionDuration)).toContain("0.175s");
    expect(await press.evaluate((el) => getComputedStyle(el).transitionTimingFunction)).toContain("cubic-bezier(0.25, 1, 0.5, 1)");
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await press.evaluate((el) => getComputedStyle(el).transitionDuration)).toBe("0s");
  });

  test("Settings: no Appearance row, because v5 is dark only", async ({ page }) => {
    await open(page, "/settings");
    await expect(page.getByRole("heading", { name: "Settings", level: 1 })).toBeVisible();
    await expect(page.getByText("Appearance", { exact: true })).toHaveCount(0);
  });

  test("Composer: Post stays off until there is text", async ({ page }) => {
    await open(page, "/compose");
    await expect(page.getByRole("heading", { name: /Ship/, level: 1 })).toBeVisible();
    await expect(page.getByRole("button", { name: "Post" })).toBeDisabled();
    await page.getByRole("textbox", { name: /What did you build/i }).fill("Shipped a thing.");
    await expect(page.getByRole("button", { name: "Post" })).toBeEnabled();
    await checkPage(page, "composer");
  });

  test("Profile: own, with Circuits a row on it, and someone else's", async ({ page }, info) => {
    await open(page, "/profile");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    if (phoneOnly(info)) {
      // Circuits has no tab in v5, so Profile links to it, and it opens as a pushed screen.
      await page.getByRole("link", { name: "Circuits" }).click();
      await expect(page).toHaveURL(/\/circuits/);
      await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(0);
      await open(page, "/profile");
    }
    await checkPage(page, "profile");
    await open(page, "/members/2");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("button", { name: /Connect|Request sent|Connected|Answer request/ })).toBeVisible();
    await page.waitForTimeout(600); // the pushed screen fades in; axe must not read mid-fade colours
    await checkPage(page, "person");
  });

  test("Inbox: Chats and Requests tabs, then a conversation", async ({ page }) => {
    await open(page, "/inbox");
    await expect(page.getByRole("heading", { name: "Inbox", level: 1 })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Chats" })).toHaveAttribute("aria-selected", "true");
    await page.getByRole("tab", { name: "Requests" }).click();
    await expect(page.getByRole("tab", { name: "Requests" })).toHaveAttribute("aria-selected", "true");
    await checkPage(page, "inbox");
    await open(page, "/inbox/501");
    await expect(page.getByRole("log", { name: "Messages" })).toBeVisible();
    await page.getByRole("textbox", { name: "Message" }).fill("Hello from v2");
    await page.getByRole("button", { name: "Send", exact: true }).click();
    await expect(page.locator("[data-bubble]", { hasText: "Hello from v2" })).toBeVisible();
    await checkPage(page, "chat");
  });

  test("Directory: Startups and Jobs tabs", async ({ page }) => {
    await open(page, "/discover?s=startups&scenario=default");
    await expect(page.getByRole("heading", { name: /Startups/, level: 1 })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Startups" })).toHaveAttribute("aria-selected", "true");
    await checkPage(page, "startups");
    await page.getByRole("tab", { name: "Jobs" }).click();
    await expect(page.getByRole("heading", { name: /Jobs/, level: 1 })).toBeVisible();
    await checkPage(page, "jobs");
  });

  test("Map: header and filters render", async ({ page }) => {
    await open(page, "/discover?s=map&scenario=default");
    await expect(page.getByRole("heading", { name: /Nearby/, level: 1 })).toBeVisible();
    await expect(page.getByRole("group", { name: "Map filters" }).getByRole("button", { name: "Hiring" })).toBeVisible();
  });

  // `V5_SHOTS=phase-2 make test-web-v2` saves a picture of each shell screen to screenshots/v5/<phase>/ for the hand-check. Off by default.
  test("screenshots for review", async ({ page }, info) => {
    test.skip(!process.env.V5_SHOTS, "set V5_SHOTS=<phase> to save screenshots");
    const dir = `../../screenshots/v5/${process.env.V5_SHOTS}`;
    mkdirSync(dir, { recursive: true });
    for (const [name, path] of [["home", "/?scenario=requests"], ["intros", "/intros?scenario=requests"], ["discover", "/discover?scenario=default"], ["inbox", "/inbox?scenario=default"], ["profile", "/profile?scenario=default"]] as const) {
      await open(page, path);
      await page.waitForTimeout(700); // the entering animation and fonts settle
      await page.screenshot({ path: `${dir}/${name}-${info.project.name}.png` });
    }
  });

  test("No sample content is on screen", async ({ page }) => {
    await open(page, "/");
    const text = await page.locator("body").innerText();
    for (const bad of ["Tatvagrid", "[COMPANY", "No cold messages"]) expect(text).not.toContain(bad);
  });
});
