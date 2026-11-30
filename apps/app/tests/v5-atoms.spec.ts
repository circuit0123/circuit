import AxeBuilder from "@axe-core/playwright";
import { mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { hideDevOverlay } from "../e2e/helpers";

/**
 * v5 atoms (Phase 3) on /design with NEXT_PUBLIC_UI_V2=on: roles and names, keyboard, the sheet's focus handling, 44px tappable areas, fields
 * and axe, at 390px and 1440px. Runs on playwright.v2.config.ts. The components are in packages/ui/src/v5; the demos in components/v5/Atoms.tsx.
 */
const open = async (page: Page) => {
  await page.goto("/design?scenario=default");
  await hideDevOverlay(page);
  await expect(page.locator("html")).toHaveAttribute("data-ui", "v2");
  await expect(page.locator('section[aria-label="v5 atoms"]')).toBeVisible();
};
const atoms = (page: Page) => page.locator('section[aria-label="v5 atoms"]');
const block = (page: Page, name: string) => atoms(page).locator(`section[aria-label="${name}"]`);
const css = (loc: ReturnType<typeof block>, prop: string) => loc.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);

test.describe("v5 atoms", () => {
  test("axe is clean on every atom, and the page does not scroll sideways", async ({ page }) => {
    await open(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "horizontal overflow").toBe(true);
    const axe = await new AxeBuilder({ page }).include('section[aria-label="v5 atoms"]').analyze();
    expect(axe.violations.map((v) => `${v.id} (${v.impact}) x${v.nodes.length} e.g. ${v.nodes[0].html.slice(0, 140)}`)).toEqual([]);
  });

  test("Button: sizes, colours, a reason when disabled, and the press", async ({ page }) => {
    await open(page);
    const b = block(page, "Button");
    const primary = b.getByRole("button", { name: "Default primary" });
    expect((await primary.boundingBox())!.height).toBe(52);
    expect((await b.getByRole("button", { name: "Small primary" }).boundingBox())!.height).toBe(36);
    expect(await css(primary, "background-color")).toBe("rgb(47, 191, 138)"); // accent
    expect(await css(primary, "color")).toBe("rgb(6, 20, 14)"); // on-accent
    const why = b.getByRole("button", { name: "Ask for an intro" });
    await expect(why).toBeDisabled();
    await expect(why).toHaveAccessibleDescription("Add a note first, so they know why you are asking.");
    await expect(b.getByText("Add a note first, so they know why you are asking.")).toBeVisible();
    // Press scales to .97 (the transition is off under reduced motion, so the end state is immediate).
    await primary.hover();
    await page.mouse.down();
    expect(await css(primary, "transform")).toBe("matrix(0.97, 0, 0, 0.97, 0, 0)");
    await page.mouse.up();
  });

  test("Chip: aria-pressed flips and a check shows when selected", async ({ page }) => {
    await open(page);
    const chip = block(page, "Chip and Tag").getByRole("button", { name: "Marketing" });
    await expect(chip).toHaveAttribute("aria-pressed", "false");
    await expect(chip.locator("svg")).toHaveCount(0);
    await chip.click();
    await expect(chip).toHaveAttribute("aria-pressed", "true");
    await expect(chip.locator("svg")).toHaveCount(1);
    expect(await css(chip, "font-weight")).toBe("500");
    expect((await chip.boundingBox())!.height).toBe(36);
  });

  test("Switch: a named switch that Space and Enter flip", async ({ page }) => {
    await open(page);
    const sw = block(page, "Switch");
    const off = sw.getByRole("switch", { name: "Switch off" });
    await expect(off).toHaveAttribute("aria-checked", "false");
    await off.click();
    await expect(off).toHaveAttribute("aria-checked", "true");
    await off.focus();
    await page.keyboard.press("Space");
    await expect(off).toHaveAttribute("aria-checked", "false");
    await page.keyboard.press("Enter");
    await expect(off).toHaveAttribute("aria-checked", "true");
    await expect(sw.getByRole("switch", { name: "Switch disabled" })).toBeDisabled();
    const box = (await off.boundingBox())!;
    expect([box.width, box.height]).toEqual([51, 31]);
  });

  test("Stepper: stops at the ends, says the new value, and works from the keyboard", async ({ page }) => {
    await open(page);
    const st = block(page, "Stepper");
    const min = st.getByRole("group", { name: "At the minimum" });
    await expect(min.getByRole("button", { name: "Fewer" })).toBeDisabled();
    await expect(min.getByRole("button", { name: "More" })).toBeEnabled();
    await min.getByRole("button", { name: "More" }).click();
    await expect(min.getByRole("status")).toHaveText("At the minimum: 1");
    await expect(min.getByRole("button", { name: "Fewer" })).toBeEnabled();
    const max = st.getByRole("group", { name: "At the maximum" });
    await expect(max.getByRole("button", { name: "More" })).toBeDisabled();
    const mid = st.getByRole("group", { name: "In the middle" });
    await mid.getByRole("button", { name: "Fewer" }).focus();
    await page.keyboard.press("Enter");
    await expect(mid.getByRole("status")).toHaveText("In the middle: 2");
  });

  test("Segmented control: arrow keys move the selection and the focus", async ({ page }) => {
    await open(page);
    const tabs = block(page, "Segmented control").getByRole("tablist", { name: "Intro status" });
    const today = tabs.getByRole("tab", { name: "Today" });
    await expect(today).toHaveAttribute("aria-selected", "true");
    await expect(tabs.getByRole("tab", { name: "Sent" })).toHaveAttribute("tabindex", "-1");
    await today.focus();
    await page.keyboard.press("ArrowRight");
    await expect(tabs.getByRole("tab", { name: "Sent" })).toHaveAttribute("aria-selected", "true");
    await expect(tabs.getByRole("tab", { name: "Sent" })).toBeFocused();
    await page.keyboard.press("End");
    await expect(tabs.getByRole("tab", { name: "Connected" })).toBeFocused();
    await page.keyboard.press("Home");
    await expect(today).toBeFocused();
  });

  test("Fields: labelled, an error that is announced, and the mono invite code", async ({ page }) => {
    await open(page);
    const f = block(page, "Fields");
    await f.getByLabel("Name").fill("Hello");
    await expect(f.getByLabel("Filled")).toHaveValue("Sample value");
    const bad = f.getByLabel("With an error");
    await expect(bad).toHaveAttribute("aria-invalid", "true");
    await expect(bad).toHaveAccessibleDescription("That does not look right.");
    await expect(f.getByLabel("Disabled")).toBeDisabled();
    await expect(f.getByLabel("Your note")).toHaveAccessibleDescription("Only they see this first.");
    const code = f.getByLabel("Invite code");
    expect(await css(code, "font-size")).toBe("22px");
    expect(await css(code, "letter-spacing")).toBe("2.64px");
    expect((await css(code, "font-family")).toLowerCase()).toContain("mono");
    expect((await f.getByLabel("Name").boundingBox())!.height).toBe(52);
  });

  test("Sheet: focus stays inside, Escape, Cancel and the dim all close it, and focus goes back", async ({ page }) => {
    await open(page);
    const opener = block(page, "Sheet and bottom bar").getByRole("button", { name: "Open sheet" });
    const dialog = page.getByRole("dialog", { name: "Ask for an intro" });
    await expect(dialog).toBeHidden();
    await opener.click();
    await expect(dialog).toBeVisible();
    const inside = () => page.evaluate(() => !!document.activeElement?.closest("dialog"));
    expect(await inside()).toBe(true);
    const fit = await dialog.evaluate((el) => { const b = el.getBoundingClientRect(); return [b.left >= 0, b.right <= window.innerWidth, b.bottom <= window.innerHeight]; });
    expect(fit, "the sheet sits inside the screen").toEqual([true, true, true]);
    for (let i = 0; i < 10; i++) { await page.keyboard.press("Tab"); expect(await inside()).toBe(true); }
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
    await opener.click();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    await opener.click();
    await expect(dialog).toBeVisible();
    await page.mouse.click(4, 4); // the dim, above the sheet
    await expect(dialog).toBeHidden();
    // Open again for axe: a dialog with a name, a dim and a single primary action.
    await opener.click();
    const axe = await new AxeBuilder({ page }).include("dialog").analyze();
    expect(axe.violations.map((v) => `${v.id} x${v.nodes.length}`)).toEqual([]);
    await expect(dialog.getByRole("button", { name: "Send" })).toBeVisible();
  });

  test("Every control has a 44px tappable area", async ({ page }) => {
    await open(page);
    const small = await atoms(page).locator("button, a[href], [role=switch]").evaluateAll((els) =>
      els
        .map((el) => {
          const r = el.getBoundingClientRect();
          const a = getComputedStyle(el, "::after");
          const hit = a.content !== "none" && a.position === "absolute";
          return { name: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30), w: Math.max(r.width, hit ? parseFloat(a.width) || 0 : 0), h: Math.max(r.height, hit ? parseFloat(a.height) || 0 : 0), shown: r.width > 0 && r.height > 0 };
        })
        .filter((x) => x.shown && (x.w < 44 || x.h < 44)),
    );
    expect(small).toEqual([]);
  });

  test("Rows, avatars, logos, invite cards and posts", async ({ page }) => {
    await open(page);
    const list = block(page, "Grouped list");
    expect((await list.getByRole("button", { name: /Opens something/ }).boundingBox())!.height).toBeGreaterThanOrEqual(64);
    expect((await list.getByText("A tag on the right").locator("xpath=ancestor::li").boundingBox())!.height).toBeGreaterThanOrEqual(52);
    await expect(list.getByRole("switch", { name: "Allow intro requests" })).toBeVisible();
    await expect(list.getByRole("group", { name: "Max requests per week" })).toBeVisible();
    // The stack always says who it is.
    await expect(block(page, "Avatar and stack").getByText("Sample One and Sample Two are going")).toBeVisible();
    // A logo that fails to load falls back to a lettermark.
    const logos = block(page, "Startup logo");
    await expect(logos.locator('img[src="/no-such-logo.png"]')).toHaveCount(0);
    await expect(logos.locator('[data-initial="B"]')).toHaveCount(1);
    // Invite cards: four states, the voucher line only where there is a voucher.
    const cards = block(page, "Invite card");
    for (const pill of ["New today", "Waiting", "Requested", "Connected"]) await expect(cards.getByText(pill, { exact: true })).toBeVisible();
    await expect(cards.getByText(/vouches/)).toHaveCount(3);
    expect((await cards.getByRole("link", { name: /Coffee with a mentor/ }).boundingBox())!.width).toBe(264);
    // Posts: the Bot tag, and reactions are a pressed-state button each.
    const post = block(page, "Post");
    await expect(post.getByText("Bot", { exact: true })).toBeVisible();
    const helpful = post.getByRole("button", { name: "Helpful" });
    await expect(helpful).toHaveAttribute("aria-pressed", "false");
    await helpful.click();
    await expect(helpful).toHaveAttribute("aria-pressed", "true");
    expect(await css(helpful, "color")).toBe("rgb(255, 138, 115)"); // highlight
  });

  // `V5_SHOTS=phase-3 make test-web-v2` saves the atoms section for the hand-check. Off by default.
  test("screenshots for review", async ({ page }, info) => {
    test.skip(!process.env.V5_SHOTS, "set V5_SHOTS=<phase> to save screenshots");
    const dir = `../../screenshots/v5/${process.env.V5_SHOTS}`;
    mkdirSync(dir, { recursive: true });
    await open(page);
    await page.waitForTimeout(500);
    await atoms(page).screenshot({ path: `${dir}/atoms-${info.project.name}.png` });
    await block(page, "Sheet and bottom bar").getByRole("button", { name: "Open sheet" }).click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${dir}/sheet-${info.project.name}.png` });
  });
});
