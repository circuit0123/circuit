// Run with: node --test tests/brandfetch.test.mjs   (make test-web runs it)
import assert from "node:assert/strict";
import { test } from "node:test";
import { brandfetchLogo, isBrandfetch, startupLogoSrc } from "../../../packages/ui/src/v5/brandfetch.ts";

const URL_OF = (d, c = "cid") => `https://cdn.brandfetch.io/domain/${d}/w/128/h/128/fallback/404/icon?c=${c}`;

test("builds the typed URL with the 404 fallback", () => {
  assert.equal(brandfetchLogo("tatvagrid.in", "cid"), URL_OF("tatvagrid.in"));
});
test("lowercases and drops www", () => {
  assert.equal(brandfetchLogo("WWW.Tatvagrid.IN", "cid"), URL_OF("tatvagrid.in"));
});
test("no client id gives null", () => {
  assert.equal(brandfetchLogo("a.io", ""), null);
  assert.equal(brandfetchLogo("a.io", undefined), null);
});
test("anything that is not a plain hostname gives null", () => {
  for (const bad of ["", null, undefined, "a.io/path", "a.io:8080", "a b.io", "localhost", "a.io?x=1", "https://a.io", "-a.io", "a..io", "a.io#x"]) assert.equal(brandfetchLogo(bad, "cid"), null, String(bad));
});
test("the client id is encoded", () => {
  assert.equal(brandfetchLogo("a.io", "a&b=c"), URL_OF("a.io", "a%26b%3Dc"));
});
test("an upload wins, a listed startup uses Brandfetch, a claimed one without an upload is a lettermark", () => {
  assert.equal(startupLogoSrc({ logo: "https://x/up.png", domain: "a.io", claimed: false }, "cid"), "https://x/up.png");
  assert.equal(startupLogoSrc({ logo: null, domain: "a.io", claimed: false }, "cid"), URL_OF("a.io"));
  assert.equal(startupLogoSrc({ logo: null, domain: "a.io", claimed: true }, "cid"), null);
  assert.equal(startupLogoSrc({ logo: null, domain: "a.io", claimed: false }, ""), null);
  assert.equal(startupLogoSrc({ logo: null, domain: null, claimed: false }, "cid"), null);
});
test("isBrandfetch", () => {
  assert.equal(isBrandfetch(URL_OF("a.io")), true);
  assert.equal(isBrandfetch("https://cdn.brandfetch.io.evil.com/x"), false);
  assert.equal(isBrandfetch("https://x/up.png"), false);
  assert.equal(isBrandfetch(null), false);
});
