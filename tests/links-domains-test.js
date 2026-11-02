/* Unit tests for the workspace business rules (ws-logic.js) plus a smoke test
   for the Smart Links / Domains view controllers. */
const fs = require("fs");
const path = require("path");

const JS = path.join(__dirname, "..", "site", "assets", "js");
const L = require(path.join(JS, "ws-logic.js"));

let pass = 0, fail = 0;
function check(name, fn) {
  try {
    const msg = fn();
    pass++;
    console.log("  ok   " + name + (msg ? " — " + msg : ""));
  } catch (e) {
    fail++;
    console.log("  FAIL " + name + " — " + e.message);
  }
}
function eq(a, b, msg) {
  if (a !== b) throw new Error((msg || "expected") + ": got " + JSON.stringify(a) + ", want " + JSON.stringify(b));
}

/* ------------------------------------------------------------------ slugs */
console.log("\n[slugs]");
check("slugify strips punctuation and case", () => {
  eq(L.slugify("Spring Menu 2026!"), "spring-menu-2026");
  eq(L.slugify("  Café Crème  "), "cafe-creme");
  eq(L.slugify("a--b__c"), "a-b-c");
});
check("slugify keeps the slug bounded", () => {
  const s = L.slugify("x".repeat(200));
  if (s.length > 64) throw new Error("length " + s.length);
});
check("isValidSlug accepts and rejects", () => {
  if (!L.isValidSlug("spring-menu")) throw new Error("should accept");
  if (!L.isValidSlug("a1")) throw new Error("should accept short");
  if (L.isValidSlug("-lead")) throw new Error("leading hyphen");
  if (L.isValidSlug("trail-")) throw new Error("trailing hyphen");
  if (L.isValidSlug("Upper")) throw new Error("uppercase");
  if (L.isValidSlug("has space")) throw new Error("space");
  if (L.isValidSlug("")) throw new Error("empty");
});
check("randomSlug uses the injected generator", () => {
  eq(L.randomSlug(5, () => 0), "aaaaa");
  eq(L.randomSlug(4, () => 0.999999), "9999");
  eq(L.randomSlug(6, () => 0.5).length, 6);
});
check("buildShortUrl normalises the slug", () => {
  eq(L.buildShortUrl("go.acme.com", "/abc"), "https://go.acme.com/abc");
  eq(L.buildShortUrl(null, "abc"), "https://qr.example.com/abc");
});

/* -------------------------------------------------------------------- UTM */
console.log("\n[UTM]");
check("applyUtm appends parameters to a bare URL", () => {
  eq(L.applyUtm("https://a.com/x", { utm_source: "print", utm_medium: "qr" }),
    "https://a.com/x?utm_source=print&utm_medium=qr");
});
check("applyUtm keeps an existing query string", () => {
  eq(L.applyUtm("https://a.com/x?ref=1", { utm_source: "print" }),
    "https://a.com/x?ref=1&utm_source=print");
});
check("applyUtm preserves the hash fragment", () => {
  eq(L.applyUtm("https://a.com/x#top", { utm_source: "print" }),
    "https://a.com/x?utm_source=print#top");
});
check("applyUtm skips empty values", () => {
  eq(L.applyUtm("https://a.com/x", { utm_source: "", utm_medium: "  " }), "https://a.com/x");
});
check("applyUtm encodes values", () => {
  eq(L.applyUtm("https://a.com", { utm_campaign: "spring sale" }),
    "https://a.com?utm_campaign=spring%20sale");
});
check("parseUtm reads parameters back", () => {
  const u = L.parseUtm("https://a.com/x?utm_source=print&utm_campaign=spring%20sale&other=1");
  eq(u.utm_source, "print");
  eq(u.utm_campaign, "spring sale");
  if (u.other !== undefined) throw new Error("ignored unknown key");
});
check("parseUtm returns an empty object for a clean URL", () => {
  eq(Object.keys(L.parseUtm("https://a.com")).length, 0);
});

/* --------------------------------------------------------------- routing */
console.log("\n[routing]");
check("resolveTarget prefers the platform route", () => {
  const l = { destination: "https://web.example", routes: { ios: "https://ios.example" } };
  eq(L.resolveTarget(l, "ios"), "https://ios.example");
  eq(L.resolveTarget(l, "android"), "https://web.example");
});
check("resolveTarget ignores blank routes", () => {
  const l = { destination: "https://web.example", routes: { ios: "   " } };
  eq(L.resolveTarget(l, "ios"), "https://web.example");
});
check("platformOf classifies user agents", () => {
  eq(L.platformOf("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)"), "ios");
  eq(L.platformOf("Mozilla/5.0 (Linux; Android 14)"), "android");
  eq(L.platformOf("Mozilla/5.0 (Windows NT 10.0)"), "web");
  eq(L.platformOf(""), "web");
});

/* ---------------------------------------------------------------- status */
console.log("\n[status]");
const NOW = Date.parse("2026-10-23T12:00:00Z");
check("an ordinary link is active", () => eq(L.deriveStatus({}, NOW), "active"));
check("an archived link stays archived", () => {
  eq(L.deriveStatus({ archived: true, expiresAt: "2020-01-01" }, NOW), "archived");
});
check("a future start date is scheduled", () => {
  eq(L.deriveStatus({ startsAt: "2026-11-01T00:00:00Z" }, NOW), "scheduled");
});
check("a past expiry is expired", () => {
  eq(L.deriveStatus({ expiresAt: "2026-10-01T00:00:00Z" }, NOW), "expired");
});
check("scheduled wins over expired when both apply", () => {
  eq(L.deriveStatus({ startsAt: "2026-11-01T00:00:00Z", expiresAt: "2026-10-01T00:00:00Z" }, NOW), "scheduled");
});
check("a broken flag is honoured", () => {
  eq(L.deriveStatus({ broken: true }, NOW), "broken");
});
check("isLive only accepts active links", () => {
  if (!L.isLive({}, NOW)) throw new Error("plain link should be live");
  if (L.isLive({ archived: true }, NOW)) throw new Error("archived should not be live");
  if (L.isLive({ expired: true, expiresAt: "2020-01-01" }, NOW)) throw new Error("expired should not be live");
});
check("msToExpiry returns the remaining days", () => {
  const ms = L.msToExpiry({ expiresAt: "2026-10-25T12:00:00Z" }, NOW);
  eq(Math.round(ms / 86400000), 2);
  eq(L.msToExpiry({}, NOW), null);
});

/* ------------------------------------------------------------------- CSV */
console.log("\n[CSV]");
check("toCsv writes a header and rows", () => {
  const csv = L.toCsv([{ a: "1", b: "2" }], [{ key: "a", label: "A" }, { key: "b", label: "B" }]);
  eq(csv, "A,B\r\n1,2");
});
check("toCsv quotes values containing separators", () => {
  const csv = L.toCsv([{ a: 'x,y', b: 'say "hi"' }], [{ key: "a" }, { key: "b" }]);
  if (!csv.includes('"x,y"')) throw new Error("comma not quoted: " + csv);
  if (!csv.includes('"say ""hi"""')) throw new Error("quote not escaped: " + csv);
});
check("fromCsv round-trips a simple table", () => {
  const parsed = L.fromCsv("Name,Slug\r\nMenu,menu\r\nWiFi,wifi");
  eq(parsed.rows.length, 2);
  eq(parsed.rows[0].Name, "Menu");
  eq(parsed.rows[1].Slug, "wifi");
});
check("fromCsv handles quoted fields with commas and newlines", () => {
  const parsed = L.fromCsv('Name,Note\r\n"Menu, spring","line1\nline2"');
  eq(parsed.rows[0].Name, "Menu, spring");
  eq(parsed.rows[0].Note, "line1\nline2");
});
check("fromCsv survives a trailing newline", () => {
  const parsed = L.fromCsv("A,B\r\n1,2\r\n");
  eq(parsed.rows.length, 1);
});
check("fromCsv reports an empty file", () => {
  const parsed = L.fromCsv("");
  if (!parsed.errors.length) throw new Error("expected an error for an empty CSV");
});
check("CSV export then import preserves the values", () => {
  const rows = [{ name: "A,B", slug: "ab", clicks: 5 }];
  const csv = L.toCsv(rows, [{ key: "name" }, { key: "slug" }, { key: "clicks" }]);
  const back = L.fromCsv(csv).rows[0];
  eq(back.name, "A,B");
  eq(back.slug, "ab");
  eq(back.clicks, "5");
});

/* --------------------------------------------------------------- domains */
console.log("\n[domains]");
check("isValidDomain accepts real hostnames", () => {
  if (!L.isValidDomain("acme-shop.com")) throw new Error("should accept");
  if (!L.isValidDomain("a.b.co")) throw new Error("should accept");
});
check("isValidDomain rejects malformed input", () => {
  if (L.isValidDomain("acme")) throw new Error("no TLD");
  if (L.isValidDomain("-acme.com")) throw new Error("leading hyphen");
  if (L.isValidDomain("acme..com")) throw new Error("empty label");
  if (L.isValidDomain("acme.com/path")) throw new Error("path");
  if (L.isValidDomain("")) throw new Error("empty");
});
check("isValidSubdomain treats blank as valid", () => {
  if (!L.isValidSubdomain("")) throw new Error("blank should be allowed");
  if (!L.isValidSubdomain("go")) throw new Error("plain label");
  if (!L.isValidSubdomain("go-shop")) throw new Error("hyphen is legal");
  if (L.isValidSubdomain("-go")) throw new Error("leading hyphen");
  if (L.isValidSubdomain("go-")) throw new Error("trailing hyphen");
  if (L.isValidSubdomain("go shop")) throw new Error("space");
});
check("normalizeDomain strips scheme and path", () => {
  eq(L.normalizeDomain("https://Acme.com/shop?x=1"), "acme.com");
  eq(L.normalizeDomain("  ACME.COM "), "acme.com");
});
check("rootOf returns the registrable part", () => {
  eq(L.rootOf("go.acme-shop.com"), "acme-shop.com");
  eq(L.rootOf("acme.com"), "acme.com");
});
check("splitDomain separates the subdomain", () => {
  const s = L.splitDomain("go.acme-shop.com");
  eq(s.subdomain, "go");
  eq(s.root, "acme-shop.com");
  eq(L.splitDomain("acme.com").subdomain, "");
});
check("dnsRecords emits a CNAME and a TXT row", () => {
  const recs = L.dnsRecords("acme.com", "go", "tok123");
  eq(recs.length, 2);
  eq(recs[0].type, "CNAME");
  eq(recs[0].name, "go.acme.com");
  eq(recs[0].value, "qr.example.com");
  eq(recs[1].type, "TXT");
  eq(recs[1].name, "_qra-verify.go.acme.com");
  eq(recs[1].value, "qra-verify=tok123");
});
check("dnsRecords for a root domain has no subdomain label", () => {
  const recs = L.dnsRecords("acme.com", "", "tok");
  eq(recs[0].name, "acme.com");
});
check("verifyDomain reports an invalid hostname", () => {
  eq(L.verifyDomain("not a domain", "tok").status, "failed");
});
check("verifyDomain is pending without a token", () => {
  eq(L.verifyDomain("acme.com", "").status, "pending");
});
check("verifyDomain activates with a token", () => {
  eq(L.verifyDomain("acme.com", "tok").status, "active");
});

/* ------------------------------------------------------------ smoke test */
console.log("\n[view controllers]");
["links.js", "domains.js", "workspace.js", "ws-logic.js"].forEach((f) => {
  check(f + " parses without a syntax error", () => {
    new Function(fs.readFileSync(path.join(JS, f), "utf8"));
  });
});

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
