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
    quickInfo: [
      { type: "timings", title: "Darshan", value: "Published tenant schedule" },
      { type: "event", title: "Program", value: "Published tenant program" },
    ],
    about: { title: "About", body: "Temple information" },
    events: { enabled: true, items: [{ id: "event-1", title: "Temple program" }] },
    gallery: { enabled: true, items: [{ id: "photo-1", alt: "Temple courtyard", imageUrl: "https://images.example/photo.jpg" }] },
    seva: { enabled: true, items: [{ id: "seva-1", label: "Volunteer" }] },
    contact: { phone: "+911234567890", email: "temple@example.test" },
  };
  const fetchImpl = createFetch([
    jsonResponse({ id: "tenant-1", hostname: "badebabakharadi.com" }),
    jsonResponse(site),
    jsonResponse([
      { id: "campaign-1", name: "Temple renovation", status: "ACTIVE" },
      { id: "campaign-2", name: "Old campaign", status: "CLOSED" },
    ]),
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
      readinessStatus: "ready",
      aboutConfigured: true,
      heroImageConfigured: true,
      darshan: { available: true, count: 2, timingCount: 1, missingContentCount: 0, invalidActionCount: 0 },
      events: { enabled: true, count: 1, missingTitleCount: 0, invalidImageCount: 0, invalidCtaCount: 0 },
      gallery: { enabled: true, count: 1, missingIdCount: 0, missingAltCount: 0, invalidImageCount: 0 },
      seva: { enabled: true, count: 1, missingLabelCount: 0, invalidTargetCount: 0 },
      campaigns: { available: true, activeCount: 1 },
      contactFields: ["phone", "email"],
      invalidContactFields: [],
      locales: ["hi", "mr"],
      unsupportedLocaleCount: 0,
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
  const campaignsUrl = new URL(requests[2].url);
  assert.equal(campaignsUrl.pathname, "/api/giving/campaigns");
  assert.equal(campaignsUrl.searchParams.get("hostname"), "www.badebabakharadi.com");
  assert.deepEqual(requests[2].init.headers, { accept: "application/json" });
});


test("reports darshan entries and active campaigns without exposing campaign values", async () => {
  const result = await verifyTenantRuntime({
    apiBaseUrl: "https://api.example.test/api",
    hostname: "temple.example.test",
    fetchImpl: createFetch([
      jsonResponse({ id: "tenant-1" }),
      jsonResponse({
        tenantId: "tenant-1",
        hero: { title: "Temple" },
        quickInfo: [{ type: "timings", title: "Darshan", value: "Tenant-authored schedule" }],
      }),
      jsonResponse([
        { id: "active-1", name: "Renovation", status: "ACTIVE" },
        { id: "invalid", name: "", status: "ACTIVE" },
        { id: "closed-1", name: "Closed", status: "CLOSED" },
      ]),
    ]),
  });

  assert.deepEqual(result.contentAudit.darshan, { available: true, count: 1, timingCount: 1, missingContentCount: 0, invalidActionCount: 0 });
  assert.deepEqual(result.contentAudit.campaigns, { available: true, activeCount: 1 });
});

test("keeps core runtime verification successful when optional campaign inventory is unavailable", async () => {
  const result = await verifyTenantRuntime({
    apiBaseUrl: "https://api.example.test/api",
    hostname: "temple.example.test",
    fetchImpl: createFetch([
      jsonResponse({ id: "tenant-1" }),
      jsonResponse({ tenantId: "tenant-1", hero: { title: "Temple" } }),
      jsonResponse({ message: "Temporarily unavailable" }, 503),
    ]),
  });

  assert.equal(result.tenantId, "tenant-1");
  assert.deepEqual(result.contentAudit.campaigns, { available: false, activeCount: 0 });
  assert.ok(result.contentAudit.warnings.some((warning) => warning.includes("campaign inventory")));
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
  assert.deepEqual(audit.events, { enabled: true, count: 0, missingTitleCount: 0, invalidImageCount: 0, invalidCtaCount: 0 });
  assert.deepEqual(audit.gallery, { enabled: true, count: 1, missingIdCount: 0, missingAltCount: 1, invalidImageCount: 0 });
  assert.deepEqual(audit.seva, { enabled: false, count: 0, missingLabelCount: 0, invalidTargetCount: 0 });
  assert.deepEqual(audit.contactFields, []);
  assert.deepEqual(audit.invalidContactFields, []);
  assert.deepEqual(audit.locales, []);
  assert.equal(audit.unsupportedLocaleCount, 0);
  assert.equal(audit.readinessStatus, "needs-review");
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
    quickInfo: [{ type: "timings", title: "Darshan", value: "Confirmed temple timings" }],
  });

  assert.deepEqual(audit.warnings, []);
});

test("flags gallery and seva records without stable IDs", () => {
  const audit = auditTenantContent({
    gallery: {
      enabled: true,
      items: [{ imageUrl: "https://images.example/photo.jpg", alt: "Temple courtyard" }],
    },
    seva: {
      enabled: true,
      items: [{ label: "Volunteer service" }],
    },
  });

  assert.equal(audit.gallery.missingIdCount, 1);
  assert.equal(audit.seva.missingLabelCount, 1);
  assert.ok(audit.warnings.some((warning) => warning.includes("gallery item(s) are missing a stable ID")));
  assert.ok(audit.warnings.some((warning) => warning.includes("seva item(s) are missing a stable ID")));
});

test("accepts a gallery title as the public alt-text fallback", () => {
  const audit = auditTenantContent({
    gallery: {
      enabled: true,
      items: [{ id: "photo-1", imageUrl: "https://images.example/photo.jpg", title: "Temple courtyard" }],
    },
  });
  assert.equal(audit.gallery.missingAltCount, 0);
});

test("flags non-string public contact values without exposing their values", () => {
  const audit = auditTenantContent({
    hero: { title: "Temple", imageUrl: "https://images.example/hero.jpg" },
    about: { title: "About", body: "Temple information" },
    header: { languages: ["hi"] },
    quickInfo: [{ type: "timings", title: "Darshan", value: "Tenant-authored schedule" }],
    contact: {
      address: 12345,
      phone: "+91 (98765) 43210",
      email: "temple@example.test",
      mapUrl: 67890,
    },
  });

  assert.deepEqual(audit.contactFields, ["phone", "email"]);
  assert.deepEqual(audit.invalidContactFields, ["address", "mapUrl"]);
  assert.equal(audit.readinessStatus, "needs-review");
  const warningText = audit.warnings.join(" ");
  assert.ok(warningText.includes("address, mapUrl"));
  assert.ok(!warningText.includes("12345"));
  assert.ok(!warningText.includes("67890"));
});

test("flags non-string optional media and action fields without exposing values", () => {
  const audit = auditTenantContent({
    hero: { imageUrl: "https://images.example/hero.jpg" },
    about: { title: "About", body: "Tenant-authored information" },
    header: { languages: ["hi"] },
    events: {
      enabled: true,
      items: [{
        id: "event-1",
        title: "Program",
        imageUrl: 12345,
        ctaUrl: { href: "javascript:alert(1)" },
      }],
    },
    quickInfo: [{
      type: "timings",
      title: "Darshan",
      value: "Tenant-authored timing",
      actionUrl: 67890,
    }],
    seva: {
      enabled: true,
      items: [{
        id: "seva-1",
        label: "Volunteer",
        target: ["https://attacker.example"],
      }],
    },
  });

  assert.equal(audit.events.invalidImageCount, 1);
  assert.equal(audit.events.invalidCtaCount, 1);
  assert.equal(audit.darshan.invalidActionCount, 1);
  assert.equal(audit.seva.invalidTargetCount, 1);
  const warningText = audit.warnings.join(" ");
  assert.ok(warningText.includes("1 event image URL"));
  assert.ok(warningText.includes("1 event CTA URL"));
  assert.ok(warningText.includes("1 darshan action URL"));
  assert.ok(warningText.includes("1 seva action URL"));
  assert.ok(!warningText.includes("12345"));
  assert.ok(!warningText.includes("67890"));
  assert.ok(!warningText.includes("javascript:"));
  assert.ok(!warningText.includes("attacker.example"));
});

test("matches public renderer rules for HTTPS media and action URLs", () => {
  const audit = auditTenantContent({
    hero: { imageUrl: "https:\\images.example/hero.jpg" },
    about: { title: "About", body: "Tenant-authored information" },
    header: { languages: ["hi"] },
    events: {
      enabled: true,
      items: [{ id: "event-1", title: "Program", ctaUrl: "tel:not-a-number" }],
    },
    gallery: {
      enabled: true,
      items: [{ id: "photo-1", imageUrl: "https:\\images.example/photo.jpg", alt: "Temple" }],
    },
    seva: {
      enabled: true,
      items: [{ id: "seva-1", label: "Volunteer", target: "tel:not-a-number" }],
    },
    quickInfo: [{
      type: "timings",
      title: "Darshan",
      value: "6 AM",
      actionUrl: "tel:not-a-number",
    }],
    contact: {
      phone: "+91 (1234) 567890",
      mapUrl: "https:\\maps.example/temple",
    },
  });

  assert.equal(audit.heroImageConfigured, false);
  assert.deepEqual(audit.contactFields, ["phone"]);
  assert.deepEqual(audit.invalidContactFields, ["mapUrl"]);
  assert.equal(audit.events.invalidCtaCount, 1);
  assert.equal(audit.gallery.invalidImageCount, 1);
  assert.equal(audit.seva.invalidTargetCount, 1);
  assert.equal(audit.darshan.invalidActionCount, 1);
});

test("flags malformed tenant content without exposing field values", () => {
  const audit = auditTenantContent({
    hero: { title: "Temple", imageUrl: "http://images.example/hero.jpg" },
    about: { title: "About", body: "Temple information" },
    header: { languages: ["hi", "fr", "Gujarati"] },
    events: {
      enabled: true,
      items: [{ id: "event-1", title: "", imageUrl: "http://images.example/event.jpg", ctaUrl: "javascript:alert(1)" }],
    },
    gallery: {
      enabled: true,
      items: [{ id: "photo-1", imageUrl: "javascript:alert(1)", alt: "" }],
    },
    seva: {
      enabled: true,
      items: [{ id: "seva-1", label: "", target: "//untrusted.example/path" }],
    },
    quickInfo: [{ title: "", value: "", actionUrl: "javascript:alert(1)" }],
    contact: {
      phone: "123",
      whatsapp: "1234567",
      email: "not-an-email",
      mapUrl: "javascript:alert(1)",
    },
  });

  assert.equal(audit.readinessStatus, "needs-review");
  assert.equal(audit.heroImageConfigured, false);
  assert.deepEqual(audit.locales, ["hi", "gu"]);
  assert.equal(audit.unsupportedLocaleCount, 1);
  assert.deepEqual(audit.invalidContactFields, ["phone", "whatsapp", "email", "mapUrl"]);
  assert.deepEqual(audit.events, { enabled: true, count: 1, missingTitleCount: 1, invalidImageCount: 1, invalidCtaCount: 1 });
  assert.deepEqual(audit.gallery, { enabled: true, count: 1, missingIdCount: 0, missingAltCount: 1, invalidImageCount: 1 });
  assert.deepEqual(audit.seva, { enabled: true, count: 1, missingLabelCount: 1, invalidTargetCount: 1 });
  assert.deepEqual(audit.darshan, { available: true, count: 1, timingCount: 0, missingContentCount: 1, invalidActionCount: 1 });
  assert.ok(audit.warnings.some((warning) => warning.includes("unsupported tenant language")));
  assert.ok(audit.warnings.some((warning) => warning.includes("Invalid public contact field")));
  const warningText = audit.warnings.join(" ");
  assert.ok(!warningText.includes("javascript"));
  assert.ok(!warningText.includes("not-an-email"));
  assert.ok(!warningText.includes("1234567"));
});


test("rejects malformed phone characters and backslash-based external links", () => {
  const audit = auditTenantContent({
    contact: {
      phone: "call 1234567890",
      whatsapp: "12345678abc",
    },
    events: {
      enabled: true,
      items: [{
        id: "event-1",
        title: "Temple program",
        ctaUrl: "/\\attacker.example/path",
      }],
    },
  });

  assert.deepEqual(audit.invalidContactFields, ["phone", "whatsapp"]);
  assert.equal(audit.events.invalidCtaCount, 1);
});

test("accepts formatted numeric contact values", () => {
  const audit = auditTenantContent({
    contact: {
      phone: "+91 (98765) 43210",
      whatsapp: "+91-98765-43210",
    },
  });

  assert.deepEqual(audit.contactFields, ["phone", "whatsapp"]);
  assert.deepEqual(audit.invalidContactFields, []);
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
      jsonResponse([]),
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
