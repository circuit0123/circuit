import AxeBuilder from "@axe-core/playwright";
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
  test("Today: header, big headline, v2 bar on the phone", async ({ page }, info) => {
    await open(page, "/");
    await expect(page.getByRole("heading", { name: /Today/, level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: "Settings" })).toBeVisible();
    await expect(page.getByRole("img", { name: "Circuit" }).first()).toBeVisible();
    if (phoneOnly(info)) {
      const bar = page.getByRole("navigation", { name: "Main" });
      await expect(bar).toBeVisible();
      await expect(bar.getByRole("button", { name: "New build log" })).toBeVisible();
      await expect(bar.getByRole("link", { name: /^Home/ })).toHaveAttribute("aria-current", "page");
    }
    await checkPage(page, "today");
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
    await expect(v5.locator("li svg")).toHaveCount(27);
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

  test("Profile: own and someone else's", async ({ page }, info) => {
    await open(page, "/profile");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    if (phoneOnly(info)) {
      // Circuits has no tab in the v2 phone bar, so Profile links to it.
      await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: /Circuits/ })).toHaveCount(0);
      await page.getByRole("link", { name: "Circuits" }).click();
      await expect(page).toHaveURL(/\/circuits/);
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

  test("No sample content is on screen", async ({ page }) => {
    await open(page, "/");
    const text = await page.locator("body").innerText();
    for (const bad of ["Tatvagrid", "[COMPANY", "No cold messages"]) expect(text).not.toContain(bad);
  });
});
