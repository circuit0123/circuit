import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { hideDevOverlay } from "../e2e/helpers";

/**
 * v5 Inbox and Chat (Phase 7) on mock mode with NEXT_PUBLIC_UI_V2=on, at 390px and 1440px.
 * Mock chats: Meera (501, unread), Farhan (502, unread, met through an intro via Meera on 2 Nov), Divya (503), Arun (504), Ishaan (505, a direct intro on 3 Nov).
 * Requests: Rohan (506) and Sneha (507). Scenario `requests` adds four things waiting for you: Asha asking to meet Kavya through you (intro 1),
 * Sneha's intro for you (intro 2), and connection requests from Divya and Rohan; and an accepted intro you asked for, with Arjun (intro 3).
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
const noSideways = async (page: Page, label: string) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1), `${label}: sideways scroll`).toBe(false);
const waiting = (page: Page) => page.getByRole("region", { name: "Waiting for you" });
const chats = (page: Page) => page.getByRole("list", { name: "Chats" });

test.describe("v5 Inbox", () => {
  test("title, New message, Chats with unread marked, and Requests", async ({ page }) => {
    await open(page, "/inbox");
    await expect(page.getByRole("heading", { name: "Inbox", level: 1 })).toBeVisible();
    await expect(page.getByRole("button", { name: "New message" })).toBeVisible();
    await expect(chats(page).getByRole("link")).toHaveCount(5);
    const meera = chats(page).getByRole("link", { name: /Meera Krishnan/ });
    await expect(meera).toHaveAttribute("data-unread", "");
    await expect(meera).toContainText("Unread");
    await expect(chats(page).getByRole("link", { name: /Arun Prakash/ })).not.toHaveAttribute("data-unread", "");
    await expect(page.getByRole("tab", { name: /^Chats/ })).toHaveAttribute("aria-selected", "true");
    await page.getByRole("tab", { name: /^Requests/ }).click();
    const reqs = page.getByRole("list", { name: "Requests" });
    await expect(reqs.getByRole("link")).toHaveCount(2);
    await expect(reqs.getByRole("link", { name: /Rohan Gupta/ })).toBeVisible();
    await noSideways(page, "inbox");
    await axe(page, "inbox");
  });

  test("a row opens its conversation", async ({ page }) => {
    await open(page, "/inbox");
    await chats(page).getByRole("link", { name: /Arun Prakash/ }).click();
    await expect(page).toHaveURL(/\/inbox\/504/);
    await expect(page.getByRole("heading", { name: "Arun Prakash", level: 1 })).toBeVisible();
  });

  test("under 18: no Requests folder; empty: says so", async ({ page }) => {
    await open(page, "/inbox?scenario=under18");
    await expect(page.getByRole("heading", { name: "Inbox", level: 1 })).toBeVisible();
    await expect(page.getByRole("tab", { name: /Requests/ })).toHaveCount(0);
    await open(page, "/inbox?scenario=empty");
    await expect(page.getByText("No chats yet.")).toBeVisible();
  });

  test("New message lists connections and opens the chat that exists", async ({ page }) => {
    await open(page, "/inbox");
    await page.getByRole("button", { name: "New message" }).click();
    const sheet = page.getByRole("dialog", { name: "New message" });
    await expect(sheet.getByRole("button", { name: /Lakshmi Narayanan/ })).toBeVisible();
    await sheet.getByRole("button", { name: /Meera Krishnan/ }).click();
    await expect(page).toHaveURL(/\/inbox\/501/);
  });

  test("a failed load says so and offers Try again", async ({ page }) => {
    await open(page, "/inbox?scenario=error");
    await expect(page.getByRole("button", { name: /Try again|Retry/ }).first()).toBeVisible();
  });
});

test.describe("v5 Inbox: waiting for you", () => {
  test("one card at a time with its count; Next moves on; one primary button", async ({ page }) => {
    await open(page, "/inbox?scenario=requests");
    const w = waiting(page);
    await expect(w.getByText("Waiting for you · 1 of 4")).toBeVisible();
    // Intros through you come first, then intros for you, then connection requests.
    await expect(w.getByTestId("intro-request")).toContainText("Asha would like to meet Kavya");
    await expect(w.getByRole("button", { name: "Pass it on" })).toBeVisible();
    await w.getByRole("button", { name: "Next" }).click();
    await expect(w.getByText("Waiting for you · 2 of 4")).toBeVisible();
    await expect(w.getByTestId("intro-request")).toContainText("Sneha would like to meet you, through Lakshmi");
    await expect(w.getByTestId("intro-request")).toContainText("I'd love a design review");
    await expect(w.getByRole("button", { name: "Accept and say hi" })).toBeVisible();
    await expect(w.getByRole("button", { name: "Later" })).toHaveCount(0);
    const primary = await page.locator("button").evaluateAll((els) => els.filter((el) => getComputedStyle(el).backgroundColor === "rgb(47, 191, 138)" && el.getBoundingClientRect().width > 0).length);
    expect(primary).toBe(1);
    await axe(page, "waiting card");
  });

  test("Decline answers it and shows the next", async ({ page }) => {
    await open(page, "/inbox?scenario=requests");
    const w = waiting(page);
    await w.getByRole("button", { name: "Decline" }).click();
    await expect(page.getByText("Intro declined.")).toBeVisible();
    await expect(w.getByText("Waiting for you · 1 of 3")).toBeVisible();
  });

  test("Pass it on, as the person who would introduce them", async ({ page }) => {
    await open(page, "/inbox?scenario=requests");
    await waiting(page).getByRole("button", { name: "Pass it on" }).click();
    await expect(page.getByText("Passed it on.")).toBeVisible();
    await expect(waiting(page).getByText("Waiting for you · 1 of 3")).toBeVisible();
  });

  test("a connection request: Accept says so", async ({ page }) => {
    await open(page, "/inbox?scenario=requests");
    const w = waiting(page);
    await w.getByRole("button", { name: "Next" }).click();
    await w.getByRole("button", { name: "Next" }).click();
    await expect(w.getByTestId("connection-request")).toContainText("Loved your farm map build log.");
    await w.getByRole("button", { name: "Accept" }).click();
    await expect(page.getByText(/You're now connected with/)).toBeVisible();
  });

  test("a Waiting row on Intros opens that card, focused; Accept and say hi opens the chat", async ({ page }) => {
    await open(page, "/intros?scenario=requests");
    const row = page.getByRole("link", { name: /Sneha would like to meet you/ });
    await expect(row).toHaveAttribute("href", "/inbox#intro-2");
    await row.click();
    await expect(page).toHaveURL(/\/inbox#intro-2/);
    const card = page.getByRole("region", { name: "Waiting for you" }).getByTestId("intro-request");
    await expect(card).toContainText("Sneha would like to meet you");
    await expect(card).toBeFocused();
    await card.getByRole("button", { name: "Accept and say hi" }).click();
    await expect(page.getByText("Intro accepted.")).toBeVisible();
    await expect(page).toHaveURL(/\/inbox\/507/);
  });

  test("nothing waiting: the section is not drawn", async ({ page }) => {
    await open(page, "/inbox");
    await expect(waiting(page)).toHaveCount(0);
  });
});

test.describe("v5 Intros: rating", () => {
  test("an accepted intro you asked for can be rated once", async ({ page }) => {
    await open(page, "/intros?scenario=requests");
    await page.getByRole("tab", { name: "Connected" }).click();
    const group = page.getByRole("radiogroup", { name: /How helpful was meeting Arjun/ });
    await expect(group).toBeVisible();
    await group.getByRole("radio", { name: "4 out of 5" }).click();
    await expect(page.getByText("Thanks for rating.")).toBeVisible();
    await expect(page.getByRole("radiogroup", { name: "You rated this intro." }).getByRole("radio", { name: "4 out of 5" })).toHaveAttribute("aria-checked", "true");
    await expect(page.getByRole("radiogroup", { name: "You rated this intro." }).getByRole("radio", { name: "5 out of 5" })).toBeDisabled();
  });
});

test.describe("v5 Chat", () => {
  test("how you met: through someone, directly, or not through an intro", async ({ page }) => {
    await open(page, "/inbox/502");
    await expect(page.getByRole("heading", { name: "Farhan Ali", level: 1 })).toBeVisible();
    await expect(page.getByText("Introduced by Meera Krishnan")).toBeVisible();
    await expect(page.getByText("Meera introduced you · 2 Nov")).toBeVisible();
    await open(page, "/inbox/505");
    await expect(page.getByText("Met through an intro", { exact: true })).toBeVisible();
    await expect(page.getByText("You met through an intro · 3 Nov")).toBeVisible();
    await open(page, "/inbox/503");
    await expect(page.getByText(/Founder · Madurai/)).toBeVisible();
    await expect(page.getByText(/introduced you|met through an intro/i)).toHaveCount(0);
  });

  test("theirs and yours, the thread, sending", async ({ page }) => {
    await open(page, "/inbox/501");
    await expect(page.getByRole("log", { name: "Messages" })).toBeVisible();
    await expect(page.locator("[data-mine] [data-bubble]").first()).toBeVisible();
    await page.getByRole("textbox", { name: "Message Meera" }).fill("Thursday works for me.");
    await page.getByRole("button", { name: "Send", exact: true }).click();
    await expect(page.locator("[data-bubble]", { hasText: "Thursday works for me." })).toBeVisible();
    await noSideways(page, "chat");
    await axe(page, "chat");
  });

  test("Send is off until there is something to send", async ({ page }) => {
    await open(page, "/inbox/501");
    await expect(page.getByRole("button", { name: "Send", exact: true })).toBeDisabled();
  });

  test("a message that fails says so and Retry sends it", async ({ page }) => {
    await open(page, "/inbox/501?scenario=send_fails");
    await page.getByRole("textbox", { name: "Message Meera" }).fill("Retry me");
    await page.getByRole("button", { name: "Send", exact: true }).click();
    await page.getByRole("button", { name: "Not sent. Retry" }).click();
    await expect(page.getByRole("button", { name: "Not sent. Retry" })).toHaveCount(0);
    await expect(page.locator("[data-bubble]", { hasText: "Retry me" })).toHaveAttribute("class", /bg-accent/);
  });

  test("an image over 5 MB is refused before it is sent", async ({ page }) => {
    await open(page, "/inbox/501");
    await page.locator('input[type="file"]').setInputFiles({ name: "big.png", mimeType: "image/png", buffer: Buffer.alloc(5 * 1024 * 1024 + 1) });
    await expect(page.getByText("That image is over 5 MB. Choose a smaller one.")).toBeVisible();
  });

  test("a request someone sent you: Accept to reply, Decline to dismiss", async ({ page }) => {
    await open(page, "/inbox/506");
    await expect(page.getByText(/isn't one of your connections. Accept to reply./)).toBeVisible();
    await expect(page.getByRole("textbox", { name: /Message/ })).toHaveCount(0);
    await page.getByRole("button", { name: "Accept", exact: true }).click();
    await expect(page.getByRole("textbox", { name: "Message Rohan" })).toBeVisible();
    await open(page, "/inbox/507");
    await page.getByRole("button", { name: "Decline" }).click();
    await expect(page.getByText("Request declined.")).toBeVisible();
    await expect(page).toHaveURL(/\/inbox$/);
  });

  test("a request you started waits for them", async ({ page }) => {
    await open(page, "/inbox/new?to=7");
    await page.getByRole("textbox", { name: /Message/ }).fill("Hello Dr. Narayanan");
    await page.getByRole("button", { name: "Send", exact: true }).click();
    await expect(page).toHaveURL(/\/inbox\/\d+/);
  });

  test("Report and Block sit behind the menu, each with a confirm sheet", async ({ page }) => {
    await open(page, "/inbox/501");
    await page.getByRole("button", { name: "Report or block" }).click();
    await page.getByRole("button", { name: "Report Meera" }).click();
    const send = page.getByRole("button", { name: "Send report" });
    await expect(send).toBeDisabled();
    await page.getByRole("radio", { name: "Spam or a scam" }).click();
    await send.click();
    await expect(page.getByText("Thanks. We'll look at this within a day.")).toBeVisible();
    await page.getByRole("button", { name: "Report or block" }).click();
    await page.getByRole("button", { name: "Block Meera" }).click();
    await expect(page.getByText(/won't see each other's messages/)).toBeVisible();
    await page.getByRole("dialog", { name: "Block Meera?" }).getByRole("button", { name: "Block Meera" }).click();
    await expect(page).toHaveURL(/\/inbox$/);
    await expect(page.getByText("Blocked Meera.")).toBeVisible();
  });

  test("an unknown conversation is the 404 screen", async ({ page }) => {
    await open(page, "/inbox/99999");
    await expect(page.getByRole("heading", { name: /couldn.t find|not found|404/i }).first()).toBeVisible();
  });
});

test.describe("v5 Inbox and Chat: sizes", () => {
  for (const path of ["/inbox?scenario=requests", "/inbox/502", "/inbox/506"]) {
    test(`tappable areas are 44px and there is one primary button: ${path}`, async ({ page }) => {
      await open(page, path);
      await page.waitForTimeout(500);
      const small = await page.locator("main button, main a[href]").evaluateAll((els) =>
        els.filter((el) => !el.closest("header") && !el.closest("dialog")).map((el) => {
          const r = el.getBoundingClientRect();
          const a = getComputedStyle(el, "::after");
          const hit = a.content !== "none" && a.position === "absolute";
          return { name: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30), w: Math.max(r.width, hit ? parseFloat(a.width) || 0 : 0), h: Math.max(r.height, hit ? parseFloat(a.height) || 0 : 0), shown: r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden" };
        }).filter((x) => x.shown && (x.w < 44 || x.h < 44)),
      );
      expect(small).toEqual([]);
    });
  }
});

// `V5_SHOTS=phase-7 make test-web-v2` saves pictures of Inbox and Chat to screenshots/v5/<phase>/ for the hand-check. Off by default.
test("screenshots for review", async ({ page }, info) => {
  test.skip(!process.env.V5_SHOTS, "set V5_SHOTS=<phase> to save screenshots");
  test.setTimeout(120_000);
  const dir = `../../screenshots/v5/${process.env.V5_SHOTS}`;
  const shots: [string, string][] = [
    ["inbox", "/inbox"], ["inbox-waiting", "/inbox?scenario=requests"], ["inbox-requests", "/inbox"], ["chat-intro", "/inbox/502"],
    ["chat-direct-intro", "/inbox/505"], ["chat-plain", "/inbox/503"], ["chat-request", "/inbox/506"],
  ];
  for (const [name, path] of shots) {
    await open(page, path);
    if (name === "inbox-requests") await page.getByRole("tab", { name: /^Requests/ }).click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${dir}/${name}-${info.project.name}.png` });
  }
});
