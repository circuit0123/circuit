import { expect, test, type Page, type Route } from "@playwright/test";
import { APP, checkPage, CITY, CITY_PREVIEW, ON } from "./support";

/**
 * The public city map at /chennai/ (Phase 11). The API call and OpenFreeMap are stubbed, so nothing here touches the network.
 * Built three ways: ui_v2 on with a pilot city (:3105), ui_v2 preview with a pilot city and no join screen (:3106), and the default
 * build with no ui_v2 (:3101), where the page does not exist. The names below are made up for the test and ship nowhere.
 */
type Row = { id: number; name: string; sector: string; area: string | null; hiring: boolean; open_roles: number; claimed: boolean; logo: string | null; website_domain: string | null; lat: number; lng: number };
const row = (r: Partial<Row> & Pick<Row, "id" | "name" | "lat" | "lng">): Row => ({ sector: "saas", area: "Guindy", hiring: false, open_roles: 0, claimed: false, logo: null, website_domain: r.claimed ? null : `${r.name.toLowerCase()}.test`, ...r });

const SIX: Row[] = [
  row({ id: 1, name: "Brightloom", sector: "d2c", area: "Adyar", hiring: true, open_roles: 2, claimed: true, lat: 13.0, lng: 80.2 }),
  row({ id: 2, name: "Cobaltworks", sector: "saas", area: "Guindy", claimed: true, lat: 13.0, lng: 80.3 }),
  row({ id: 3, name: "Aerocart", sector: "agritech", area: "Velachery", hiring: true, lat: 13.08, lng: 80.25 }),
  row({ id: 4, name: "Dunepath", sector: "saas", area: "Perungudi", lat: 13.15, lng: 80.2 }),
  row({ id: 5, name: "Emberfield", sector: "edtech", area: "T. Nagar", hiring: true, open_roles: 1, claimed: true, lat: 13.15, lng: 80.3 }),
  row({ id: 6, name: "Fernlight", sector: "deeptech", area: null, lat: 13.08, lng: 80.35 }),
];

const CORS = { "access-control-allow-origin": "*" };

/** Answers the public startups call and OpenFreeMap. `answer` may give a status and rows per call. Returns the hosts every request went to. */
async function stub(page: Page, answer: (n: number) => { status: number; rows?: Row[] } = () => ({ status: 200, rows: SIX })) {
  const hosts = new Set<string>();
  page.on("request", (r) => hosts.add(new URL(r.url()).host));
  let calls = 0;
  await page.route("**/api/public/startups*", (route: Route) => {
    const a = answer(++calls);
    return route.fulfill({ status: a.status, headers: { ...CORS, "content-type": "application/json" }, body: JSON.stringify(a.rows ?? []) });
  });
  // On the context, not the page: MapLibre fetches its tiles from a web worker, which a page route does not see.
  await page.context().route(/tiles\.openfreemap\.org/, (r) => {
    if (/\.pbf/.test(r.request().url())) return r.fulfill({ status: 204 });
    return r.fulfill({ json: { tilejson: "3.0.0", tiles: ["https://tiles.openfreemap.org/planet/{z}/{x}/{y}.pbf"], minzoom: 0, maxzoom: 14, attribution: "OpenFreeMap" } });
  });
  return { hosts, calls: () => calls };
}

const filters = (page: Page) => page.getByRole("group", { name: "Filters" });
const alert = (page: Page, text: string | RegExp) => page.getByRole("alert").filter({ hasText: text }); // Next adds its own empty route announcer
const list = (page: Page) => page.getByRole("list", { name: "Startups" });
const pin = (page: Page, name: string) => page.getByRole("button", { name: new RegExp(`^${name},`) });
const open = async (page: Page, base = CITY) => { await page.goto(`${base}/chennai/`); await expect(list(page)).toBeVisible(); };

test.describe("city map", () => {
  test("rows say what each startup is, and claimed and listed ones lead to different actions", async ({ page }) => {
    await stub(page);
    await open(page);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Chennai’s startups, one intro away.");
    await expect(list(page).getByRole("listitem")).toHaveCount(6);
    await expect(list(page)).toContainText("D2C · Adyar · Hiring 2");
    await expect(list(page)).toContainText("Agritech · Velachery · Hiring · listed from public info");
    await expect(list(page)).toContainText("Deep tech · listed from public info"); // no area yet: no gap, no "null"
    const intro = page.getByRole("link", { name: "Get introduced to Brightloom" });
    await expect(intro).toHaveAttribute("href", `${APP}/join?src=landing-chennai`);
    const claim = page.getByRole("link", { name: "Claim Aerocart" });
    await expect(claim).toHaveAttribute("href", `${APP}/join?role=founder&src=landing-chennai`);
    await expect(page.getByRole("link", { name: /Get introduced to (Aerocart|Dunepath|Fernlight)/ })).toHaveCount(0); // a listed startup is never offered an intro
    await expect(page.getByRole("link", { name: /^Claim (Brightloom|Cobaltworks|Emberfield)/ })).toHaveCount(0);
  });

  test("the count is shown from 5 startups and hidden under 5", async ({ page }) => {
    await stub(page);
    await open(page);
    await expect(page.getByText("Chennai · 6 startups")).toBeVisible();
    const small = await page.context().newPage();
    await stub(small, () => ({ status: 200, rows: SIX.slice(0, 4) }));
    await open(small);
    await expect(small.getByText(/^Chennai$/)).toBeVisible();
    await expect(small.getByText(/\d+ startups/)).toHaveCount(0);
  });

  test("search and chips filter the list and the pins together", async ({ page }) => {
    await stub(page);
    await open(page);
    await filters(page).getByRole("button", { name: "Hiring" }).click();
    await expect(list(page).getByRole("listitem")).toHaveCount(3);
    await filters(page).getByRole("button", { name: "On Circuit" }).click();
    await expect(list(page).getByRole("listitem")).toHaveCount(2); // Brightloom and Emberfield
    await filters(page).getByRole("button", { name: "Hiring" }).click();
    await filters(page).getByRole("button", { name: "On Circuit" }).click();
    await filters(page).getByRole("button", { name: "Edtech" }).click();
    await expect(list(page).getByRole("listitem")).toHaveCount(1);
    await expect(pin(page, "Emberfield")).toBeVisible();
    await expect(pin(page, "Brightloom")).toHaveCount(0);
    await filters(page).getByRole("button", { name: "Edtech" }).click();
    await page.getByLabel("Search startups").fill("velach");
    await expect(list(page).getByRole("listitem")).toHaveCount(1);
    await page.getByLabel("Search startups").fill("zzz");
    await expect(page.getByText("No startups match")).toBeVisible();
  });

  test("picking a row selects its pin and the card; picking a pin selects its row; Esc closes", async ({ page }) => {
    await stub(page);
    await open(page);
    await expect(pin(page, "Brightloom")).toHaveAttribute("data-kind", "claimed");
    await expect(pin(page, "Aerocart")).toHaveAttribute("data-kind", "listed");
    const hit = await pin(page, "Aerocart").boundingBox();
    expect(hit!.width).toBeGreaterThanOrEqual(54);
    await list(page).getByRole("button", { name: /Brightloom/ }).click();
    const card = page.getByRole("group", { name: "Brightloom" });
    await expect(card).toBeVisible();
    await expect(card.getByRole("link", { name: "Join to get introduced to Brightloom" })).toHaveText("Join to get introduced");
    await expect(pin(page, "Brightloom")).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Escape");
    await expect(card).toHaveCount(0);
    await pin(page, "Aerocart").click();
    await expect(list(page).getByRole("button", { name: /Aerocart/ })).toHaveAttribute("aria-pressed", "true");
    const listed = page.getByRole("group", { name: "Aerocart" });
    await expect(listed.getByRole("link", { name: "Join to claim Aerocart" })).toHaveText("Join to claim");
    await expect(listed.getByRole("link", { name: /Get introduced/ })).toHaveCount(0);
  });

  test("the credit, the neighbourhood note and a pin you can reach with the keyboard", async ({ page }) => {
    await stub(page);
    await open(page);
    await expect(page.getByRole("link", { name: /OpenStreetMap contributors/ })).toBeVisible();
    await expect(page.getByText("Pins show the neighbourhood, never an exact address.")).toBeVisible();
    await pin(page, "Cobaltworks").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("group", { name: "Cobaltworks" })).toBeVisible();
  });

  test("loading, an error that can be retried, and an empty city", async ({ page }) => {
    let release: () => void = () => {};
    const gate = new Promise<void>((r) => { release = r; });
    await stub(page, (n) => (n <= 2 ? { status: 500 } : { status: 200, rows: SIX }));
    await page.route("**/api/public/startups*", async (route) => { await gate; await route.fallback(); }, { times: 1 });
    await page.goto(`${CITY}/chennai/`);
    await expect(page.getByRole("status")).toHaveText("Loading startups…");
    release();
    await expect(alert(page, "Couldn’t reach Circuit")).toBeVisible(); // one retry after a second, then the message
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(list(page).getByRole("listitem")).toHaveCount(6);

    const empty = await page.context().newPage();
    await stub(empty, () => ({ status: 200, rows: [] }));
    await empty.goto(`${CITY}/chennai/`);
    await expect(empty.getByText("No startups are listed in Chennai yet.")).toBeVisible();
    await expect(empty.getByLabel("Search startups")).toHaveCount(0);

    const limited = await page.context().newPage();
    await stub(limited, () => ({ status: 429 }));
    await limited.goto(`${CITY}/chennai/`);
    await expect(alert(limited, "Too many tries")).toBeVisible();
  });

  test("a listed startup draws its Brandfetch logo, a claimed one never asks; an unknown logo falls back to the lettermark", async ({ page }) => {
    const asked: string[] = [];
    await page.context().route(/cdn\.brandfetch\.io/, (r) => {
      asked.push(r.request().url());
      const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
      return r.request().url().includes("/domain/aerocart.test/") ? r.fulfill({ status: 200, contentType: "image/png", body: png }) : r.fulfill({ status: 404 });
    });
    await stub(page);
    await open(page);
    await expect(pin(page, "Brightloom")).toBeVisible();
    const aero = list(page).getByRole("button", { name: /Aerocart/ });
    const img = aero.locator("img");
    await expect(img).toHaveAttribute("src", /^https:\/\/cdn\.brandfetch\.io\/domain\/aerocart\.test\/w\/128\/h\/128\/fallback\/404\/icon\?c=test-client$/);
    await expect(img).toHaveAttribute("referrerpolicy", "strict-origin");
    await expect(list(page).getByRole("button", { name: /Dunepath/ }).locator("img")).toHaveCount(0); // 404: lettermark
    await expect(list(page).getByRole("button", { name: /Dunepath/ }).locator("[data-initial='D']")).toBeVisible();
    expect(asked.filter((u) => /brightloom|cobaltworks|emberfield/.test(u))).toEqual([]);
  });

  test("it talks only to its own origin, the API and the tile server", async ({ page }) => {
    const seen = await stub(page);
    await open(page);
    await expect(pin(page, "Brightloom")).toBeVisible();
    expect([...seen.hosts].filter((h) => !["localhost:3105", "127.0.0.1:3201", "tiles.openfreemap.org", "cdn.brandfetch.io"].includes(h))).toEqual([]);
  });

  test("tap targets, no sideways scroll, axe", async ({ page }) => {
    await stub(page);
    await open(page);
    await expect(pin(page, "Brightloom")).toBeVisible();
    for (const el of await page.locator("main button:visible, main a:visible").all()) {
      const b = await el.boundingBox();
      if (!b || (await el.evaluate((n) => n.closest(".maplibregl-ctrl-attrib, .maplibregl-ctrl-logo") !== null))) continue;
      expect(b.height, `${await el.innerText()} is under 44px`).toBeGreaterThanOrEqual(36); // small buttons are drawn 36px tall and reach 44px with `hit-44`
    }
    await list(page).getByRole("button", { name: /Brightloom/ }).click();
    await checkPage(page, "city map");
  });

  test("phones put the map above the list; desktops put the list on the left", async ({ page, viewport }) => {
    await stub(page);
    await open(page);
    const map = (await page.getByRole("region", { name: "Map of startups in Chennai" }).boundingBox())!;
    const rows = (await page.getByRole("region", { name: "Startups in Chennai", exact: true }).boundingBox())!;
    if (viewport!.width < 1024) expect(map.y).toBeLessThan(rows.y);
    else {
      expect(rows.x).toBeLessThan(map.x);
      expect(rows.width).toBeGreaterThanOrEqual(400);
      expect(rows.width).toBeLessThanOrEqual(440);
    }
  });

  test("no kit sample names or placeholders in the built page", async ({ request }) => {
    const html = await (await request.get(`${CITY}/chennai/`)).text();
    expect(html).not.toMatch(/Tatvagrid|Pixelpaati|Sutragrid|Kalvi Labs|Zetapulse|Navalam|SAMPLE LISTINGS|\[COMPANY|\[DAY\]/);
  });
});

test.describe("where the page exists", () => {
  test("not at all in a build without ui_v2", async ({ request }) => {
    expect((await request.get(`${ON}/chennai/`)).status()).toBe(404);
  });

  test("ui_v2 on: indexed, in the sitemap and linked from the home page", async ({ page, request }) => {
    expect(await (await request.get(`${CITY}/sitemap.xml`)).text()).toContain("http://localhost:3105/chennai/");
    await page.goto(`${CITY}/chennai/`);
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    await expect(page).toHaveTitle("Chennai startup map — Circuit");
    await page.goto(`${CITY}/`);
    await expect(page.getByRole("link", { name: "Chennai map" })).toHaveAttribute("href", "/chennai/");
  });

  test("ui_v2 preview: hidden from search engines and the sitemap, and the buttons open the waitlist form here", async ({ page, request }) => {
    expect(await (await request.get(`${CITY_PREVIEW}/sitemap.xml`)).text()).not.toContain("chennai");
    await stub(page);
    await page.goto(`${CITY_PREVIEW}/chennai/`);
    await expect(list(page)).toBeVisible();
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
    await expect(page.getByRole("link", { name: "Claim Aerocart" })).toHaveAttribute("href", "#waitlist");
    await expect(page.locator("#waitlist")).toBeVisible();
  });
});
