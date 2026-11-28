import assert from "node:assert/strict";
import test from "node:test";

import { auditTenantContent, verifyTenantRuntime } from "../scripts/verify-tenant-runtime.mjs";

function jsonResponse(value, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function createFetch(responses, requests = []) {
  return async (url, init) => {
    requests.push({ url: String(url), init });
    const next = responses.shift();
    if (!next) throw new Error("Unexpected request");
    return next;
  };
}

test("resolves a verified hostname and reads the matching tenant website", async () => {
  const requests = [];
  const site = {
    tenantId: "tenant-1",
    header: { languages: ["hi", "mr"] },
    hero: { title: "Bade Baba Kharadi", imageUrl: "https://images.example/hero.jpg" },
    about: { title: "About", body: "Temple information" },
    events: { enabled: true, items: [{ id: "event-1" }] },
    gallery: { enabled: true, items: [{ id: "photo-1", alt: "Temple courtyard" }] },
    seva: { enabled: true, items: [{ id: "seva-1" }] },
    contact: { phone: "+911234567890", email: "temple@example.test" },
  };
  const fetchImpl = createFetch([
    jsonResponse({ id: "tenant-1", hostname: "badebabakharadi.com" }),
    jsonResponse(site),
  ], requests);

  const result = await verifyTenantRuntime({
    apiBaseUrl: "https://api.example.test/api/",
    hostname: "WWW.BADEBABAKHARADI.COM.",
    expectedTenantId: "tenant-1",
    fetchImpl,
  });

  assert.deepEqual(result, {
    hostname: "www.badebabakharadi.com",
    tenantId: "tenant-1",
    siteTitle: "Bade Baba Kharadi",
    contentAudit: {
      aboutConfigured: true,
      heroImageConfigured: true,
      events: { enabled: true, count: 1 },
      gallery: { enabled: true, count: 1, missingAltCount: 0 },
      seva: { enabled: true, count: 1 },
      contactFields: ["phone", "email"],
      locales: ["hi", "mr"],
      warnings: [],
    },
  });
  const resolveUrl = new URL(requests[0].url);
  assert.equal(resolveUrl.pathname, "/api/tenant/resolve");
  assert.equal(resolveUrl.searchParams.get("hostname"), "www.badebabakharadi.com");
  const siteUrl = new URL(requests[1].url);
  assert.equal(siteUrl.pathname, "/api/website/site");
  assert.equal(siteUrl.searchParams.get("hostname"), "www.badebabakharadi.com");
  assert.deepEqual(requests[1].init.headers, { accept: "application/json" });
});

test("reports optional content gaps without treating them as runtime failures", () => {
  const audit = auditTenantContent({
    hero: { title: "Temple" },
    about: { title: "", body: "" },
    header: { languages: [] },
    events: { enabled: true, items: [] },
    gallery: { enabled: true, items: [{ id: "photo-1", imageUrl: "https://images.example/photo.jpg" }] },
    seva: { enabled: false, items: [] },
    contact: {},
  });

  assert.equal(audit.aboutConfigured, false);
  assert.equal(audit.heroImageConfigured, false);
  assert.deepEqual(audit.events, { enabled: true, count: 0 });
  assert.deepEqual(audit.gallery, { enabled: true, count: 1, missingAltCount: 1 });
  assert.deepEqual(audit.seva, { enabled: false, count: 0 });
  assert.deepEqual(audit.contactFields, []);
  assert.deepEqual(audit.locales, []);
  assert.ok(audit.warnings.some((warning) => warning.includes("About section")));
  assert.ok(audit.warnings.some((warning) => warning.includes("Events are enabled")));
  assert.ok(audit.warnings.some((warning) => warning.includes("alt text")));
  assert.ok(audit.warnings.some((warning) => warning.includes("contact details")));
});

test("does not warn about disabled empty modules", () => {
  const audit = auditTenantContent({
    hero: { title: "Temple", imageUrl: "https://images.example/hero.jpg" },
    about: { title: "About", body: "About the temple" },
    header: { languages: ["hi"] },
    events: { enabled: false, items: [] },
    gallery: { enabled: false, items: [] },
    seva: { enabled: false, items: [] },
    contact: { address: "Pune" },
  });

  assert.deepEqual(audit.warnings, []);
});

test("stops before reading site content when hostname resolution fails", async () => {
  const requests = [];
  await assert.rejects(
    verifyTenantRuntime({
      apiBaseUrl: "https://api.example.test/api",
      hostname: "unknown.example.test",
      fetchImpl: createFetch([jsonResponse({ message: "Not found" }, 404)], requests),
    }),
    (error) => error.message.includes("HTTP 404"),
  );
  assert.equal(requests.length, 1);
});

test("rejects an expected tenant ID mismatch before reading the site", async () => {
  const requests = [];
  await assert.rejects(
    verifyTenantRuntime({
      apiBaseUrl: "https://api.example.test/api",
      hostname: "temple.example.test",
      expectedTenantId: "tenant-expected",
      fetchImpl: createFetch([jsonResponse({ id: "tenant-other" })], requests),
    }),
    (error) => error.message.includes("JCP_EXPECTED_TENANT_ID"),
  );
  assert.equal(requests.length, 1);
});

test("rejects a website configuration belonging to another tenant", async () => {
  await assert.rejects(
    verifyTenantRuntime({
      apiBaseUrl: "https://api.example.test/api",
      hostname: "temple.example.test",
      fetchImpl: createFetch([
        jsonResponse({ id: "tenant-1" }),
        jsonResponse({ tenantId: "tenant-2", hero: { title: "Wrong tenant" } }),
      ]),
    }),
    (error) => error.message.includes("does not match the resolved tenant"),
  );
});

test("rejects an empty or malformed website configuration", async () => {
  await assert.rejects(
    verifyTenantRuntime({
      apiBaseUrl: "https://api.example.test/api",
      hostname: "temple.example.test",
      fetchImpl: createFetch([
        jsonResponse({ id: "tenant-1" }),
        jsonResponse({ tenantId: "tenant-1", hero: { title: "   " } }),
      ]),
    }),
    (error) => error.message.includes("no published hero title"),
  );
});

test("requires a secure API base URL and the /api prefix", async () => {
  await assert.rejects(
    verifyTenantRuntime({
      apiBaseUrl: "http://api.example.test/api",
      hostname: "temple.example.test",
      fetchImpl: async () => jsonResponse({}),
    }),
    (error) => error.message.includes("must use HTTPS"),
  );
  await assert.rejects(
    verifyTenantRuntime({
      apiBaseUrl: "https://api.example.test",
      hostname: "temple.example.test",
      fetchImpl: async () => jsonResponse({}),
    }),
    (error) => error.message.includes("path prefix"),
  );
});

test("allows an HTTP API only on localhost for local verification", async () => {
  const result = await verifyTenantRuntime({
    apiBaseUrl: "http://127.0.0.1:4318/api",
    hostname: "temple.localhost",
    fetchImpl: createFetch([
      jsonResponse({ id: "tenant-local" }),
      jsonResponse({ tenantId: "tenant-local", hero: { title: "Local Temple" } }),
    ]),
  });
  assert.equal(result.tenantId, "tenant-local");
});

test("rejects credentials in the API base URL and non-hostname tenant input", async () => {
  await assert.rejects(
    verifyTenantRuntime({
      apiBaseUrl: "https://user:secret@api.example.test/api",
      hostname: "temple.example.test",
      fetchImpl: async () => jsonResponse({}),
    }),
    (error) => error.message.includes("credentials"),
  );
  await assert.rejects(
    verifyTenantRuntime({
      apiBaseUrl: "https://api.example.test/api",
      hostname: "https://temple.example.test/path",
      fetchImpl: async () => jsonResponse({}),
    }),
    (error) => error.message.includes("hostname only"),
  );
});
