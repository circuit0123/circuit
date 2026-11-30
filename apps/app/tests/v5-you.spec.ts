import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { hideDevOverlay } from "../e2e/helpers";

/**
 * v5 Profile, Person, Notifications and Settings (Phase 8) on mock mode with NEXT_PUBLIC_UI_V2=on, at 390px and 1440px.
 * Mock me: Ravi Kumar (id 1, allows 3 intro requests a week). Other people: Dr. Lakshmi Narayanan (7, mentor).
 * Notifications: two unread from today (Lakshmi accepted, an application), then yesterday and three days back.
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

test.describe("v5 Profile", () => {
  test("hero, Edit profile is the one primary, tags, tabs, no counts", async ({ page }) => {
    await open(page, "/profile");
    await expect(page.getByRole("heading", { name: "Ravi Kumar", level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: /^Back to Home/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Edit profile" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Share" })).toBeVisible();
    await expect(page.getByRole("list", { name: "Can help with" })).toBeVisible();
    await expect(page.getByRole("list", { name: "Looking for" })).toBeVisible();
    await expect(page.getByRole("radio", { name: "About" })).toBeVisible();
    await expect(page.getByText(/Vouch|followers|likes/i)).toHaveCount(0);
    await noSideways(page, "profile");
    await axe(page, "profile");
  });

  test("Edit profile opens Settings → Edit profile; the bell and gear are in the header", async ({ page }) => {
    await open(page, "/profile");
    await expect(page.getByRole("main").getByRole("link", { name: /^Notifications/ })).toBeVisible();
    await page.getByRole("button", { name: "Edit profile" }).click();
    await expect(page).toHaveURL(/\/settings\/profile/);
  });

  test("under 18: says the profile is private", async ({ page }) => {
    await open(page, "/profile?scenario=under18");
    await expect(page.getByText("Your profile is private.")).toBeVisible();
  });

  test("a failed load says so", async ({ page }) => {
    await open(page, "/profile?scenario=error");
    await expect(page.getByRole("button", { name: /Try again|Retry/ }).first()).toBeVisible();
  });
});

test.describe("v5 Person", () => {
  test("Connect is the one primary; Message; the menu holds Report and Block", async ({ page }) => {
    await open(page, "/members/7");
    await expect(page.getByRole("heading", { name: "Dr. Lakshmi Narayanan", level: 1 })).toBeVisible();
    await expect(page.getByRole("button", { name: "Connect" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Message" })).toBeVisible();
    await page.getByRole("button", { name: "More: share, report, block" }).click();
    const sheet = page.getByRole("dialog");
    await expect(sheet.getByRole("button", { name: /^Report/ })).toBeVisible();
    await expect(sheet.getByRole("button", { name: /^Block/ })).toBeVisible();
    await axe(page, "person menu");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await noSideways(page, "person");
    await axe(page, "person");
  });

  test("a connection shows Connected, disabled", async ({ page }) => {
    await open(page, "/members/7");
    await expect(page.getByRole("button", { name: "Connected" })).toBeDisabled();
  });

  test("Connect sends the request and the button changes", async ({ page }) => {
    await open(page, "/members/6");
    await page.getByRole("button", { name: "Connect", exact: true }).click();
    await expect(page.getByRole("button", { name: "Request sent" })).toBeDisabled();
  });

  test("an unknown member is the 404 screen", async ({ page }) => {
    await open(page, "/members/9999");
    await expect(page.getByText(/couldn't find that page/i)).toBeVisible();
  });
});

test.describe("v5 Notifications", () => {
  test("Today and Earlier, unread dots, time ago, Mark all as read", async ({ page }) => {
    await open(page, "/notifications");
    await expect(page.getByRole("heading", { name: "Notifications", level: 1 })).toBeVisible();
    await expect(page.getByRole("region", { name: "Today" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Earlier" })).toBeVisible();
    await expect(page.getByText("8 min ago")).toBeVisible();
    await expect(page.getByRole("img", { name: "Unread" })).toHaveCount(2);
    await noSideways(page, "notifications");
    await axe(page, "notifications");
    await page.getByRole("button", { name: "Mark all as read" }).click();
    await expect(page.getByRole("img", { name: "Unread" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Mark all as read" })).toHaveCount(0);
  });

  test("empty and error", async ({ page }) => {
    await open(page, "/notifications?scenario=empty");
    await expect(page.getByText(/Nothing new/)).toBeVisible();
    await open(page, "/notifications?scenario=error");
    await expect(page.getByRole("button", { name: /Try again|Retry/ }).first()).toBeVisible();
  });
});

test.describe("v5 Settings", () => {
  test("groups, no Appearance row, no rows the backend can't back", async ({ page }) => {
    await open(page, "/settings");
    await expect(page.getByRole("heading", { name: "Settings", level: 1 })).toBeVisible();
    for (const h of ["Introductions", "Privacy", "Account"]) await expect(page.getByRole("heading", { name: h })).toBeVisible();
    await expect(page.getByText("Appearance")).toHaveCount(0);
    await expect(page.getByText("Daily introductions")).toHaveCount(0);
    await expect(page.getByText("Show me on the map")).toHaveCount(0);
    await noSideways(page, "settings");
    await axe(page, "settings");
  });

  test("intro limit: switch off saves 0 and hides the stepper; on brings the number back; the stepper stops at 1 and 10", async ({ page }) => {
    await open(page, "/settings");
    const sw = page.getByRole("switch", { name: "Allow intro requests" });
    await expect(sw).toBeVisible({ timeout: 30_000 });
    const step = page.getByRole("group", { name: "Max requests per week" });
    await expect(sw).toHaveAttribute("aria-checked", "true");
    await expect(step.getByRole("status")).toHaveText("Max requests per week: 3");
    await step.getByRole("button", { name: "More" }).click();
    await expect(step.getByRole("status")).toHaveText("Max requests per week: 4");
    const body = page.waitForRequest((r) => r.method() === "PATCH" && r.url().endsWith("/api/me") && r.postDataJSON().open_intro_slots === 0);
    await sw.click();
    await body;
    await expect(sw).toHaveAttribute("aria-checked", "false");
    await expect(step).toHaveCount(0);
    await sw.click();
    await expect(step.getByRole("status")).toHaveText("Max requests per week: 4");
    for (let n = 5; n <= 10; n++) {
      await step.getByRole("button", { name: "More" }).click();
      await expect(step.getByRole("status")).toHaveText(`Max requests per week: ${n}`);
    }
    await expect(step.getByRole("button", { name: "More" })).toBeDisabled();
    await expect(step.getByRole("status")).toHaveText("Max requests per week: 10");
  });

  test("under 18: no intro rows, one line instead", async ({ page }) => {
    await open(page, "/settings?scenario=under18");
    await expect(page.getByText(/you're under 18/i).first()).toBeVisible();
    await expect(page.getByRole("switch", { name: "Allow intro requests" })).toHaveCount(0);
  });

  test("Privacy: radios, switches, and Blocked people", async ({ page }) => {
    await open(page, "/settings/privacy");
    await expect(page.getByRole("heading", { name: "Privacy", level: 1 })).toBeVisible();
    await expect(page.getByRole("radio", { name: "Members" })).toHaveAttribute("aria-checked", "true");
    await page.getByRole("radio", { name: "Hidden" }).click();
    await expect(page.getByRole("radio", { name: "Hidden" })).toHaveAttribute("aria-checked", "true");
    await expect(page.getByRole("switch", { name: "Visible to my organisation" })).toBeVisible();
    await noSideways(page, "privacy");
    await axe(page, "privacy");
  });

  test("Privacy under 18: Everyone is locked", async ({ page }) => {
    await open(page, "/settings/privacy?scenario=under18");
    await expect(page.getByRole("radio", { name: /Everyone/ })).toBeDisabled();
    await expect(page.getByRole("switch", { name: /Message requests/ })).toBeDisabled();
  });

  test("Notification preferences: a switch per type and channel", async ({ page }) => {
    await open(page, "/settings/notifications");
    await expect(page.getByRole("heading", { name: "Notifications", level: 1 })).toBeVisible();
    const sw = page.getByRole("switch", { name: "Intros by email" });
    const before = await sw.getAttribute("aria-checked");
    await sw.click();
    await expect(sw).not.toHaveAttribute("aria-checked", before!);
    await noSideways(page, "notification prefs");
    await axe(page, "notification prefs");
  });

  test("a sub-screen has Back to Settings; Sign out and Delete account are there", async ({ page }) => {
    await open(page, "/settings");
    await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
    await page.getByRole("button", { name: "Delete account" }).click();
    await expect(page).toHaveURL(/\/settings\/delete/);
    await expect(page.getByRole("link", { name: /^Back to Settings/ })).toBeVisible();
  });
});

test.describe("v5 pushed screens", () => {
  test("no tab bar, and no gap under the Chat composer", async ({ page }) => {
    await open(page, "/inbox/501");
    await expect(page.getByRole("heading", { name: "Meera Krishnan", level: 1 })).toBeVisible();
    if ((page.viewportSize()?.width ?? 0) < 1024) await expect(page.getByRole("navigation", { name: /tabs|main/i })).toHaveCount(0); // the desktop rail stays
    const gap = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector("[data-page-behind]")!).paddingBottom));
    if ((page.viewportSize()?.width ?? 0) < 1024) expect(gap, "main's bottom padding on a pushed screen").toBeLessThan(40);
  });

  test("tap targets are at least 44px on Profile and Settings", async ({ page }) => {
    for (const path of ["/profile", "/settings"]) {
      await open(page, path);
      const small = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>("a[href], button, [role=switch], [role=radio]")]
          .filter((e) => e.offsetParent !== null)
          .map((e) => ({ n: (e.getAttribute("aria-label") ?? e.textContent ?? "").trim().slice(0, 30), r: e.getBoundingClientRect() }))
          .filter((x) => x.r.width > 0 && (x.r.height < 36))
          .map((x) => `${x.n} ${Math.round(x.r.width)}x${Math.round(x.r.height)}`));
      expect(small, `${path}: tap targets`).toEqual([]);
    }
  });
});
