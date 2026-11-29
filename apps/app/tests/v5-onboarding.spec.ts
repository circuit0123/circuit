import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { hideDevOverlay } from "../e2e/helpers";
import { alertOf, openAsNewMember, serverState, shot } from "./signup-helpers";

/**
 * v5 onboarding (Phase 9) on mock mode with NEXT_PUBLIC_UI_V2=on, at 390px and 1440px: Welcome, Invite, Role, Photo, Offers and needs, Ready,
 * plus the shared step frame the other sign-up screens use. The "signup" scenario is a stateful fake of the API and of Supabase sign-in.
 * A founder skips the college question, so Name, Role, Age, Where, Work, Offers, Photo, Ready is eight steps.
 */
const BIO = "Third-year B.Tech student in Madurai. I build React apps with maps and dashboards, mostly for small farms. Looking for an internship and someone to help me with backend.";

const heading = (page: Page, name: string | RegExp) => page.getByRole("heading", { level: 1, name });
/** The screen with this title, once the one before it has finished leaving (both are in the page while a step slides). */
const onScreen = async (page: Page, title: string | RegExp) => {
  await expect(heading(page, title)).toBeVisible();
  await expect(page.getByRole("main")).toHaveCount(1);
};
const axe = async (page: Page, label: string) => {
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.map((v) => `${v.id} (${v.impact}) x${v.nodes.length} e.g. ${v.nodes[0].html.slice(0, 140)}`), `${label}: axe`).toEqual([]);
};
const noSideways = async (page: Page, label: string) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1), `${label}: sideways scroll`).toBe(false);
const targets = async (page: Page, label: string) => {
  const small = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("main button, main a, main [role=radio], dialog button")]
      .filter((e) => e.offsetParent !== null && !e.hidden && !e.className.includes("hit-44")) // hit-44 draws the kit's 36px and still has a 44px tappable area
      .map((e) => ({ r: e.getBoundingClientRect(), t: (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 30) }))
      .filter(({ r }) => r.width > 0 && (r.height < 43.5 || r.width < 43.5))
      .map(({ r, t }) => `${t} ${Math.round(r.width)}x${Math.round(r.height)}`),
  );
  expect(small, `${label}: targets under 44px`).toEqual([]);
};
/** Everything every v5 sign-up screen shares. */
const check = async (page: Page, label: string) => {
  await page.waitForTimeout(450); // the slide between steps
  await noSideways(page, label);
  await axe(page, label);
  await targets(page, label);
};
const progress = (page: Page) => page.getByRole("progressbar").last();

const rec = async (page: Page, name: string) => {
  const w = page.viewportSize()?.width ?? 0;
  await page.waitForTimeout(450);
  await shot(page, `../v5/phase-9`, `${name}-${w}`);
};

async function open(page: Page, path = "/") {
  await openAsNewMember(page, path);
  await hideDevOverlay(page);
  await expect(page.locator("html")).toHaveAttribute("data-ui", "v2");
}

/** Welcome → email → code → "I agree" → Invite (or straight on when the link carried the code). */
async function signIn(page: Page, opts: { google?: boolean } = {}) {
  if (opts.google) await page.getByRole("button", { name: "Continue with Google" }).click();
  else {
    await page.getByRole("button", { name: "Continue with email" }).click();
    await page.getByLabel("Email").fill("ravi.new@example.com");
    await page.getByRole("button", { name: "Send code" }).click();
    await page.getByLabel("Digit 1 of 6").fill("123456");
  }
  await page.getByRole("button", { name: "I agree" }).click();
}
async function pastInvite(page: Page) {
  await expect(heading(page, "Got an invite code?")).toBeVisible();
  await page.getByLabel("Invite code").fill("CIRCUIT-0001");
  await page.getByLabel("Invite code").press("Enter");
}
/** Welcome → … → Name. */
async function toName(page: Page, path = "/") {
  await open(page, path);
  await signIn(page);
  await heading(page, /Got an invite code\?|What should we call you\?/).waitFor();
  if (await page.getByLabel("Invite code").isVisible()) await pastInvite(page);
  await onScreen(page, "What should we call you?");
}
const name = async (page: Page) => {
  await page.getByLabel("First name").fill("Ravi");
  await page.getByRole("button", { name: "Continue" }).click();
  await onScreen(page, /What brings you here\?|Are you 18 or older\?/);
};
/** Name → Role (Founder) → Age → Where (Madurai): ends on Work. */
async function toWork(page: Page, role = "Founder") {
  await toName(page);
  await name(page);
  await page.getByRole("radio", { name: new RegExp(`^${role}`) }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await onScreen(page, "Are you 18 or older?");
  await page.getByRole("button", { name: "Yes", exact: true }).click();
  await onScreen(page, "Where are you based?");
  await page.getByRole("button", { name: "Choose a city" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Madurai" }).click();
  await onScreen(page, "What are you working on?");
}
/** Work (with a bio) → Offers and needs. */
async function toOffers(page: Page, bio: string | null = BIO) {
  await toWork(page);
  if (bio) { await page.getByLabel("About your work").fill(bio); await page.getByRole("button", { name: "Continue" }).click(); }
  else await page.getByRole("button", { name: "Skip" }).click();
  await onScreen(page, "What do you offer and need?");
}
const chip = (page: Page, n: string) => page.getByRole("button", { name: n, exact: true });

test.describe("v5 Welcome and Invite", () => {
  test("Welcome: one headline, Google is the one primary, email is the other way in", async ({ page }) => {
    await open(page);
    await expect(heading(page, "Meet the people building near you.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Continue with email" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Terms|Privacy/ }).or(page.getByText("Terms"))).toBeVisible();
    await rec(page, "welcome");
    await noSideways(page, "welcome");
    await axe(page, "welcome");
    await targets(page, "welcome");
  });

  test("email and code screens wear the v5 frame, with no progress bar (the length isn't known yet)", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Continue with email" }).click();
    await expect(heading(page, "What's your email?")).toBeVisible();
    await expect(page.getByRole("progressbar")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Back" })).toBeVisible();
    await check(page, "email");
    await page.getByLabel("Email").fill("ravi.new@example.com");
    await page.getByRole("button", { name: "Send code" }).click();
    await expect(heading(page, "Check your inbox.")).toBeVisible();
    await check(page, "code");
  });

  test("Invite: counts the characters left, keeps what was typed after a wrong code, then lets you in", async ({ page }) => {
    await open(page);
    await signIn(page);
    await expect(heading(page, "Got an invite code?")).toBeVisible();
    const go = page.getByRole("button", { name: "Continue" });
    await expect(go).toBeDisabled();
    await expect(page.getByText("6 more characters")).toBeVisible();
    await page.getByLabel("Invite code").fill("ab");
    await expect(page.getByLabel("Invite code")).toHaveValue("AB");
    await expect(page.getByText("4 more characters")).toBeVisible();
    await rec(page, "invite");
    await check(page, "invite");
    await page.getByLabel("Invite code").fill("wrong-1");
    await expect(page.getByText(/more character/)).toHaveCount(0);
    await go.click();
    await expect(alertOf(page).or(page.getByText("That code didn't work."))).toBeVisible();
    await expect(page.getByLabel("Invite code")).toHaveValue("WRONG-1");
    await rec(page, "invite-error");
    await axe(page, "invite-error");
    await page.getByLabel("Invite code").fill("circuit-0001");
    await page.getByLabel("Invite code").press("Enter");
    await expect(heading(page, "What should we call you?")).toBeVisible();
    expect((await serverState(page)).beta).toBe(true);
  });

  test("Invite: Join the waitlist still works, in the v5 frame", async ({ page }) => {
    await open(page);
    await signIn(page);
    await page.getByRole("button", { name: "No code? Join the waitlist" }).click();
    await onScreen(page, "What brings you here?");
    await check(page, "waitlist-role");
    await page.getByRole("button", { name: /Build a startup/ }).click();
    await expect(heading(page, "Join the waitlist.")).toBeVisible();
    await check(page, "waitlist");
  });
});

test.describe("v5 Role, Offers, Photo, Ready", () => {
  test("Name wears the v5 frame: segmented progress, 'Step 1 of 8', Back absent on the first step", async ({ page }) => {
    await toName(page);
    await expect(progress(page)).toHaveAttribute("aria-label", "Step 1 of 8");
    await expect(page.getByRole("button", { name: "Back" })).toHaveCount(0);
    await rec(page, "name");
    await check(page, "name");
  });

  test("Role: radio cards, Continue is off until one is picked, then saves the role", async ({ page }) => {
    await toName(page);
    await name(page);
    await onScreen(page, "What brings you here?");
    await expect(progress(page)).toHaveAttribute("aria-label", "Step 2 of 8");
    const radios = page.getByRole("radio");
    await expect(radios).toHaveCount(3); // Student, Founder, Mentor: Invest and Partner are off
    await expect(page.getByRole("radio", { name: /Student/ })).toContainText("Find startups that want your skills");
    const go = page.getByRole("button", { name: "Continue" });
    await expect(go).toBeDisabled();
    await page.getByRole("radio", { name: /^Founder/ }).click();
    await expect(page.getByRole("radio", { name: /^Founder/ })).toHaveAttribute("aria-checked", "true");
    await expect(page.getByRole("radio", { name: /^Student/ })).toHaveAttribute("aria-checked", "false");
    await rec(page, "role");
    await check(page, "role");
    await go.click();
    await onScreen(page, "Are you 18 or older?");
    const s = await serverState(page);
    expect(s.me.role).toBe("founder");
    expect(s.onboarding.answers.role).toEqual({ choice: "founder" });
  });

  test("a role link skips Role and the bar counts one step fewer", async ({ page }) => {
    await toName(page, "/join?role=founder&src=landing-founders");
    await name(page);
    await onScreen(page, "Are you 18 or older?");
    await expect(progress(page)).toHaveAttribute("aria-label", "Step 2 of 7");
    expect((await serverState(page)).signup_source).toBe("landing-founders");
  });

  test("Back returns to the step before and keeps the bar honest", async ({ page }) => {
    await toName(page);
    await name(page);
    await page.getByRole("radio", { name: /^Founder/ }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await onScreen(page, "Are you 18 or older?");
    await expect(progress(page)).toHaveAttribute("aria-label", "Step 3 of 8");
    await page.getByRole("button", { name: "Back" }).click();
    await onScreen(page, "What brings you here?");
    await expect(progress(page)).toHaveAttribute("aria-label", "Step 2 of 8");
  });

  test("under 18: the safety step is counted in, and the private defaults are saved", async ({ page }) => {
    await toName(page);
    await name(page);
    await page.getByRole("radio", { name: /^Student/ }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Not yet" }).click();
    await onScreen(page, "We've made a few things private.");
    await check(page, "safety");
    await page.getByRole("button", { name: "Got it" }).click();
    await onScreen(page, "Where are you based?");
    const s = await serverState(page);
    expect(s.me.profile_visibility).toBe("hidden");
    expect(s.me.allow_requests).toBe(false);
  });

  test("Offers and needs: both lists on one screen, started from the bio, saved together", async ({ page }) => {
    await toOffers(page);
    await expect(progress(page)).toHaveAttribute("aria-label", "Step 6 of 8");
    await expect(page.getByRole("heading", { name: "I can help with" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "I'm looking for" })).toBeVisible();
    for (const n of ["Frontend development", "Maps", "Dashboards"]) await expect(chip(page, n)).toHaveAttribute("aria-pressed", "true");
    await expect(chip(page, "Backend development")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("3 of 5")).toBeVisible();
    await expect(page.getByText("1 of 3")).toBeVisible();
    await rec(page, "offers");
    await check(page, "offers");
    await chip(page, "Dashboards").click();
    await expect(page.getByText("2 of 5")).toBeVisible();
    await page.getByRole("button", { name: "Continue" }).click();
    await onScreen(page, "Add a face");
    const s = await serverState(page);
    expect(s.offers.map((o) => o.capability).sort()).toEqual(["frontend-dev", "maps"]);
    expect(s.needs.map((n) => n.capability)).toEqual(["backend-dev"]);
    expect(s.onboarding.answers.needs).toEqual({ slugs: ["backend-dev"] });
  });

  test("Offers and needs: Add searches the whole list, and the sixth skill and fourth need are refused", async ({ page }) => {
    await toOffers(page);
    await page.getByRole("button", { name: "Add a skill" }).click();
    const sheet = page.getByRole("dialog");
    await expect(sheet).toBeVisible();
    await rec(page, "offers-add");
    await axe(page, "offers-add");
    await sheet.getByLabel("Search").fill("sal");
    await expect(sheet.getByRole("button", { name: "Sales" })).toBeVisible();
    await sheet.getByRole("button", { name: "Sales" }).click();
    await expect(sheet).toBeHidden();
    await expect(chip(page, "Sales")).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Add a skill" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Pitching" }).click();
    await expect(page.getByText("5 of 5")).toBeVisible();
    await page.getByRole("button", { name: "Add a skill" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByText("Up to 5. Remove one to add another.")).toBeVisible();
    for (const n of ["Marketing", "Sales"]) {
      await page.getByRole("button", { name: "Add a need" }).click();
      await page.getByRole("dialog").getByRole("button", { name: n }).click();
    }
    await expect(page.getByText("3 of 3")).toBeVisible();
    await page.getByRole("button", { name: "Add a need" }).click();
    await expect(page.getByText("Up to 3. Remove one to add another.")).toBeVisible();
  });

  test("Offers and needs: each list needs at least one", async ({ page }) => {
    await toOffers(page);
    await chip(page, "Backend development").click(); // the only need
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Pick at least one in each.")).toBeVisible();
    await expect(heading(page, "What do you offer and need?")).toBeVisible();
  });

  test("Offers and needs: with no bio, the lists start empty and Add fills them", async ({ page }) => {
    await toOffers(page, null);
    await expect(alertOf(page)).toHaveCount(0);
    await expect(page.getByText("0 of 5")).toBeVisible();
    await page.getByRole("button", { name: "Add a skill" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Sales" }).click();
    await page.getByRole("button", { name: "Add a need" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Marketing" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await onScreen(page, "Add a face");
    const s = await serverState(page);
    expect(s.offers.map((o) => o.capability)).toEqual(["sales"]);
    expect(s.needs.map((n) => n.capability)).toEqual(["marketing"]);
  });

  test("Photo: Skip is in the header, Continue waits for a picture; the cover grid isn't here", async ({ page }) => {
    await toOffers(page);
    await page.getByRole("button", { name: "Continue" }).click();
    await onScreen(page, "Add a face");
    await expect(page.getByRole("button", { name: "Add profile photo" })).toBeVisible();
    await expect(page.getByText("Pick a cover")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();
    await expect(progress(page)).toHaveAttribute("aria-label", "Step 7 of 8");
    await rec(page, "photo");
    await check(page, "photo");
    await page.getByRole("button", { name: "Skip" }).click();
    await onScreen(page, "You're on the circuit.");
  });

  test("Ready: Finish ends sign-up and opens the app; the Colour step never showed", async ({ page }) => {
    await toOffers(page);
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Skip" }).click();
    await onScreen(page, "You're on the circuit.");
    await expect(progress(page)).toHaveAttribute("aria-label", "Step 8 of 8");
    await rec(page, "ready");
    await check(page, "ready");
    await page.getByRole("button", { name: "Finish" }).click();
    await expect.poll(async () => (await serverState(page)).onboarding.completed_at).not.toBeNull();
    const s = await serverState(page);
    expect(Object.keys(s.onboarding.answers)).not.toContain("colour");
  });

  test("reloading resumes on the same step with the same count", async ({ page }) => {
    await toOffers(page);
    await page.reload();
    await hideDevOverlay(page);
    await expect(heading(page, "What do you offer and need?")).toBeVisible();
    await expect(progress(page)).toHaveAttribute("aria-label", "Step 6 of 8");
  });
});
