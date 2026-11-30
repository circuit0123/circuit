import AxeBuilder from "@axe-core/playwright";
import { mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { hideDevOverlay } from "../e2e/helpers";

/**
 * v5 Home, Intros, Intro detail and the Ask sheet (Phase 4) on mock mode with NEXT_PUBLIC_UI_V2=on, at 390px and 1440px.
 * Mock people: Asha (2, strong, via Dr. Lakshmi), Kavya (5, no shared connection), Arjun (4, already connected, "isn't taking more intros").
 * Scenario `requests` adds two intros waiting for you (Sneha, and Asha asking to meet Kavya through you), a pending ask to Priya and an accepted one to Arjun.
 */
const open = async (page: Page, path: string) => {
  await page.goto(path.includes("?") ? path : `${path}?scenario=default`);
  await hideDevOverlay(page);
  await expect(page.locator("html")).toHaveAttribute("data-ui", "v2");
};
const phoneOnly = (info: { project: { name: string } }) => info.project.name === "phone";
const axe = async (page: Page, include: string, label: string) => {
  const r = await new AxeBuilder({ page }).include(include).analyze();
  expect(r.violations.map((v) => `${v.id} (${v.impact}) x${v.nodes.length} e.g. ${v.nodes[0].html.slice(0, 140)}`), `${label}: axe`).toEqual([]);
};
const today = (page: Page) => page.getByRole("region", { name: "Today's intros" });
const NEXT_BATCH = /next batch (today|tomorrow|\w+day) at \d{1,2}:\d{2} (AM|PM)/;

test.describe("v5 Home", () => {
  test("Today's intros: three cards, a voucher only where there is one, no Live wire", async ({ page }) => {
    await open(page, "/");
    const sec = today(page);
    await expect(sec.getByRole("heading", { name: "Today's intros" })).toBeVisible();
    await expect(sec.getByRole("link", { name: "See all" })).toHaveAttribute("href", "/intros");
    const cards = sec.getByRole("link").filter({ hasText: /New today|Requested|Waiting/ });
    await expect(cards).toHaveCount(3);
    await expect(sec.getByRole("link", { name: /Meet Asha/ })).toContainText("New today");
    await expect(sec.getByText(/vouches/)).toHaveCount(1);
    await expect(sec.getByRole("link", { name: /Meet Asha/ })).toContainText("Lakshmi vouches");
    await expect(sec.getByRole("link", { name: /Meet Kavya/ })).not.toContainText("vouches");
    // The kit's Home has no Live wire; it is left out of v5 until its place is decided.
    await expect(page.getByRole("region", { name: /Live wire/i })).toHaveCount(0);
    await expect(page.getByRole("list", { name: /Live wire/i })).toHaveCount(0);
    await axe(page, 'section[aria-label="Today\'s intros"]', "carousel");
  });

  test("Pulse: Helpful, Intro me and Let's talk with no counts", async ({ page }) => {
    await open(page, "/");
    const pulse = page.getByRole("region", { name: "Pulse" });
    await expect(pulse.getByRole("heading", { name: "Pulse" })).toBeVisible();
    const post = pulse.locator("article").first();
    await expect(post.getByRole("button", { name: "Helpful" })).toBeVisible();
    await expect(post.getByRole("button", { name: "Intro me" })).toBeVisible();
    await expect(post.getByRole("button", { name: "Let's talk" })).toBeVisible();
    for (const b of await post.getByRole("button", { name: /Helpful|Intro me|Let's talk/ }).all()) expect(await b.innerText()).not.toMatch(/\d/);
    const helpful = post.getByRole("button", { name: "Helpful" });
    await expect(helpful).toHaveAttribute("aria-pressed", "false");
    await helpful.click();
    await expect(helpful).toHaveAttribute("aria-pressed", "true");
  });

  test("a feature that is off is simply not there", async ({ page }) => {
    await open(page, "/?scenario=pulse_off");
    await expect(today(page)).toBeVisible();
    await expect(page.getByRole("region", { name: "Pulse" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "New build log" })).toHaveCount(0);
    await open(page, "/?scenario=drop_off");
    await expect(page.getByRole("region", { name: "Pulse" })).toBeVisible();
    await expect(today(page)).toHaveCount(0);
    for (const s of ["home_off", "features_off"]) {
      await open(page, `/?scenario=${s}`);
      await expect(page.getByText("Nothing on Home right now.")).toBeVisible();
      await expect(page.getByRole("button", { name: "Go to Discover" })).toBeVisible();
    }
  });

  test("under 18: no suggestions and no Intro me", async ({ page }) => {
    await open(page, "/?scenario=under18");
    await expect(page.getByRole("region", { name: "Pulse" })).toBeVisible();
    await expect(today(page)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Intro me" })).toHaveCount(0);
  });
});

test.describe("v5 Intros", () => {
  test("Today / Sent / Connected, with the next batch time", async ({ page }, info) => {
    await open(page, "/intros");
    await expect(page.getByRole("heading", { name: "Intros", level: 1 })).toBeVisible();
    await expect(page.getByText(/^3 new/)).toContainText("3 new");
    await expect(page.getByText(NEXT_BATCH)).toBeVisible();
    const tabs = page.getByRole("tablist", { name: "Intro status" });
    await expect(tabs.getByRole("tab")).toHaveText(["Today", "Sent", "Connected"]);
    const panel = page.getByRole("tabpanel", { name: "Today intros" });
    await expect(panel.getByRole("link")).toHaveCount(3);
    await expect(panel.getByText("New today")).toHaveCount(3);
    await expect(panel.getByRole("link", { name: /Meet Asha/ })).toContainText("Lakshmi vouches");
    await axe(page, "#intros-panel", "today");
    await tabs.getByRole("tab", { name: "Sent" }).click();
    await expect(page.getByText("Introductions you ask for show up here.")).toBeVisible();
    await tabs.getByRole("tab", { name: "Connected" }).click();
    await expect(page.getByText("People you meet through an intro show up here.")).toBeVisible();
    await axe(page, "#intros-panel", "connected");
    if (phoneOnly(info)) await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Intros, 3 new" })).toBeVisible();
  });

  test("intros waiting for you are in Today and open the Inbox; Sent and Connected hold the right ones", async ({ page }) => {
    await open(page, "/intros?scenario=requests");
    await expect(page.getByText(/^5 new/)).toBeVisible();
    const panel = page.locator("#intros-panel");
    await expect(panel.getByRole("link")).toHaveCount(5);
    await expect(panel.getByText("Waiting", { exact: true })).toHaveCount(2);
    await expect(panel.getByRole("link", { name: /Sneha would like to meet you/ })).toContainText("Waiting for your answer");
    await expect(panel.getByRole("link", { name: /Asha wants to meet Kavya/ })).toBeVisible();
    const tabs = page.getByRole("tablist", { name: "Intro status" });
    await tabs.getByRole("tab", { name: "Sent" }).click();
    await expect(panel.getByRole("link", { name: /Priya Nair/ })).toContainText("Waiting for Dr. Lakshmi Narayanan to pass it on");
    await expect(panel.getByRole("link", { name: /Arjun Mehta/ })).toHaveCount(0); // accepted, so it is under Connected
    await tabs.getByRole("tab", { name: "Connected" }).click();
    await expect(panel.getByRole("link", { name: /Arjun Mehta/ })).toContainText("Connected");
    await tabs.getByRole("tab", { name: "Today" }).click();
    await panel.getByRole("link", { name: /Sneha would like to meet you/ }).click();
    await expect(page).toHaveURL(/\/inbox/);
  });

  test("nothing to show, and under 18", async ({ page }) => {
    await open(page, "/intros?scenario=empty");
    await expect(page.getByText(/No new introductions today|No introductions waiting for you/)).toBeVisible();
    const seen: string[] = [];
    page.on("request", (r) => { if (r.url().includes("/api/intros")) seen.push(r.url()); });
    await open(page, "/intros?scenario=under18");
    await expect(page.getByText("Introductions aren't available on accounts under 18.")).toBeVisible();
    await expect(page.getByRole("tablist", { name: "Intro status" })).toHaveCount(0);
    expect(seen).toEqual([]);
  });
});

test.describe("v5 Intro detail", () => {
  test("Meet Asha: who introduces, why, and the one action", async ({ page }) => {
    await open(page, "/intros/2");
    await expect(page.getByRole("heading", { name: "Meet Asha Raman", level: 1 })).toBeVisible();
    await expect(page.getByText("Introduced by")).toBeVisible();
    await expect(page.getByText("Dr. Lakshmi Narayanan", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Why you two" })).toBeVisible();
    await expect(page.getByText("Lakshmi sees it first. Asha only hears if they say yes.")).toBeVisible();
    const ask = page.getByRole("button", { name: "Ask Lakshmi to intro" });
    await expect(ask).toBeEnabled();
    expect(await ask.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(47, 191, 138)");
    await axe(page, "main", "detail");
  });

  test("when the button is off it says why", async ({ page }) => {
    await open(page, "/intros/5"); // Kavya: no shared connection
    const noPath = page.getByRole("button", { name: "Send request to Kavya" });
    await expect(noPath).toBeDisabled();
    await expect(noPath).toHaveAccessibleDescription("You don't share a connection with Kavya yet.");
    await expect(page.getByText("You don't share a connection with Kavya yet.")).toBeVisible();
    await open(page, "/intros/2?scenario=intros_used");
    const used = page.getByRole("button", { name: "Ask Lakshmi to intro" });
    await expect(used).toBeDisabled();
    await expect(used).toHaveAccessibleDescription("You've used this week's intros. You can ask again next week.");
    await open(page, "/intros/4"); // Arjun: already connected
    await expect(page.getByRole("button", { name: "Send request to Arjun" })).toBeEnabled();
    await expect(page.getByText("Arjun can say yes or no.")).toBeVisible();
  });

  test("Back goes to Intros, and Not now removes the suggestion", async ({ page }) => {
    await open(page, "/intros");
    await page.getByRole("tabpanel", { name: "Today intros" }).getByRole("link", { name: /Meet Asha/ }).click();
    await expect(page).toHaveURL(/\/intros\/2/);
    await page.getByRole("link", { name: "Back to Intros" }).click();
    await expect(page).toHaveURL(/\/intros(\?|$)/);
    await page.getByRole("tabpanel", { name: "Today intros" }).getByRole("link", { name: /Meet Asha/ }).click();
    await page.getByRole("button", { name: "Not now" }).click();
    await expect(page).toHaveURL(/\/intros(\?|$)/);
    const panel = page.getByRole("tabpanel", { name: "Today intros" });
    await expect(panel.getByRole("link")).toHaveCount(2);
    await expect(panel.getByRole("link", { name: /Meet Asha/ })).toHaveCount(0);
  });
});

test.describe("v5 Ask sheet", () => {
  test("sends the note, says it went, and the card becomes Requested", async ({ page }) => {
    await open(page, "/intros"); // arrive the way a person does, so Back has somewhere to go
    await page.getByRole("tabpanel", { name: "Today intros" }).getByRole("link", { name: /Meet Asha/ }).click();
    await page.getByRole("button", { name: "Ask Lakshmi to intro" }).click();
    const dialog = page.getByRole("dialog", { name: "Ask Lakshmi" });
    await expect(dialog).toBeVisible();
    expect(await page.evaluate(() => !!document.activeElement?.closest("dialog"))).toBe(true);
    await expect(dialog.getByText("Lakshmi sees your note first. Asha only hears about it if Lakshmi says yes.")).toBeVisible();
    await expect(dialog.getByText("3 intros left this week.")).toBeVisible();
    const note = dialog.getByLabel("Your note to Lakshmi");
    await expect(note).toHaveValue("");
    await note.fill("Could you introduce me? I am choosing a frontend stack.");
    await axe(page, "dialog", "ask sheet");
    const sent = page.waitForRequest((r) => r.url().includes("/api/intros") && r.method() === "POST" && !r.url().includes("/path"));
    await dialog.getByRole("button", { name: "Send request" }).click();
    expect(JSON.parse((await sent).postData() ?? "{}")).toMatchObject({ target_id: 2, message: "Could you introduce me? I am choosing a frontend stack." });
    await expect(page.getByText("Intro requested. We'll tell you when they reply.")).toBeVisible();
    await expect(dialog).toBeHidden();
    const done = page.getByRole("button", { name: "Requested" });
    await expect(done).toBeDisabled();
    await expect(done).toHaveAccessibleDescription("We'll tell you when they reply.");
    await page.getByRole("link", { name: "Back to Intros" }).click(); // a reload would reset the mock, so go back inside the app
    await expect(page.getByRole("tabpanel", { name: "Today intros" }).getByRole("link", { name: /Meet Asha/ })).toContainText("Requested");
  });

  test("an empty note is sent as an empty message; Escape and Cancel close the sheet", async ({ page }) => {
    await open(page, "/intros/2");
    const opener = page.getByRole("button", { name: "Ask Lakshmi to intro" });
    await opener.click();
    const dialog = page.getByRole("dialog", { name: "Ask Lakshmi" });
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
    await opener.click();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    await opener.click();
    const sent = page.waitForRequest((r) => r.url().includes("/api/intros") && r.method() === "POST" && !r.url().includes("/path"));
    await dialog.getByRole("button", { name: "Send request" }).click();
    expect(JSON.parse((await sent).postData() ?? "{}").message).toBe("");
  });

  test("the same failures as the old sheet", async ({ page }) => {
    await open(page, "/intros/4"); // Arjun is full this week
    await page.getByRole("button", { name: "Send request to Arjun" }).click();
    const dialog = page.getByRole("dialog", { name: "Intro to Arjun" });
    await dialog.getByRole("button", { name: "Send request" }).click();
    await expect(dialog.getByRole("alert")).toHaveText("Arjun isn't taking more intros this week. Try again next week.");
    await open(page, "/"); // Kavya's build log, via Intro me: no shared connection
    const kavya = page.getByRole("region", { name: "Pulse" }).locator("article").filter({ hasText: "Kavya" });
    for (let i = 0; i < 10 && (await kavya.count()) === 0; i++) { await page.mouse.wheel(0, 700); await page.waitForTimeout(250); } // Pulse draws only what is near the screen
    await kavya.getByRole("button", { name: "Intro me" }).click();
    const noPath = page.getByRole("dialog", { name: "Intro to Kavya" });
    await expect(noPath.getByRole("alert")).toHaveText("You don't share a connection with Kavya yet.");
    await expect(noPath.getByRole("button", { name: "Send request" })).toHaveCount(0);
    await noPath.getByRole("button", { name: "Close" }).click();
    await expect(noPath).toBeHidden();
  });
});

test.describe("v5 screens: tappable areas and one primary button", () => {
  for (const [name, path, scope] of [["Home", "/", 'section[aria-label="Today\'s intros"]'], ["Intros", "/intros", "#intros-panel"], ["Detail", "/intros/2", "main"]] as const) {
    test(`${name}: every control has a 44px area, and there is at most one primary button`, async ({ page }) => {
      await open(page, path);
      await expect(page.locator(scope).first()).toBeVisible();
      await page.waitForTimeout(500);
      const small = await page.locator(`${scope} button, ${scope} a[href]`).evaluateAll((els) =>
        els
          .filter((el) => !el.closest("header") && !el.closest("article")) // the header is Phase 2's; posts are checked with Pulse
          .map((el) => {
            const r = el.getBoundingClientRect();
            const a = getComputedStyle(el, "::after");
            const hit = a.content !== "none" && a.position === "absolute";
            return { name: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30), w: Math.max(r.width, hit ? parseFloat(a.width) || 0 : 0), h: Math.max(r.height, hit ? parseFloat(a.height) || 0 : 0), shown: r.width > 0 && r.height > 0 };
          })
          .filter((x) => x.shown && (x.w < 44 || x.h < 44)),
      );
      expect(small).toEqual([]);
      const primary = await page.locator("main button").evaluateAll((els) => els.filter((el) => getComputedStyle(el).backgroundColor === "rgb(47, 191, 138)" && el.getBoundingClientRect().width > 0).length);
      expect(primary).toBeLessThanOrEqual(1);
    });
  }

  // `V5_SHOTS=phase-4 make test-web-v2` saves the screens for the hand-check. Off by default.
  test("screenshots for review", async ({ page }, info) => {
    test.skip(!process.env.V5_SHOTS, "set V5_SHOTS=<phase> to save screenshots");
    const dir = `../../screenshots/v5/${process.env.V5_SHOTS}`;
    mkdirSync(dir, { recursive: true });
    const shots: [string, string][] = [["home", "/?scenario=requests"], ["intros-today", "/intros?scenario=requests"], ["detail", "/intros/2"], ["detail-blocked", "/intros/5"]];
    for (const [name, path] of shots) {
      await open(page, path);
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${dir}/${name}-${info.project.name}.png` });
    }
    await open(page, "/intros?scenario=requests");
    await page.getByRole("tab", { name: "Connected" }).click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${dir}/intros-connected-${info.project.name}.png` });
    await open(page, "/intros/2");
    await page.getByRole("button", { name: "Ask Lakshmi to intro" }).click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${dir}/ask-sheet-${info.project.name}.png` });
  });
});
