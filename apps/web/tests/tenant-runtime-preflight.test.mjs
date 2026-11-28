import assert from "node:assert/strict";
import test from "node:test";

import { verifyTenantRuntime } from "../scripts/verify-tenant-runtime.mjs";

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
  const fetchImpl = createFetch([
    jsonResponse({ id: "tenant-1", hostname: "badebabakharadi.com" }),
    jsonResponse({ tenantId: "tenant-1", hero: { title: "Bade Baba Kharadi" } }),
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
  });
  assert.match(requests[0].url, /\/api\/tenant\/resolve\\?hostname=www%2Ebadebabakharadi%2Ecom$/);
  assert.equal(requests[1].url, "https://api.example.test/api/website/site");
  assert.equal(requests[1].init.headers["x-jcp-tenant-id"], "tenant-1");
});

test("stops before reading site content when hostname resolution fails", async () => {
  const requests = [];
  await assert.rejects(
    verifyTenantRuntime({
      apiBaseUrl: "https://api.example.test/api",
      hostname: "unknown.example.test",
      fetchImpl: createFetch([jsonResponse({ message: "Not found" }, 404)], requests),
    }),
    /not resolvable or verified \(HTTP 404\)/,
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
    /does not match JCP_EXPECTED_TENANT_ID/,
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
    /does not match the resolved tenant/,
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
    /no published hero title/,
  );
});

test("requires a secure API base URL and the /api prefix", async () => {
  await assert.rejects(
    verifyTenantRuntime({
      apiBaseUrl: "http://api.example.test/api",
      hostname: "temple.example.test",
      fetchImpl: async () => jsonResponse({}),
    }),
    /must use HTTPS/,
  );
  await assert.rejects(
    verifyTenantRuntime({
      apiBaseUrl: "https://api.example.test",
      hostname: "temple.example.test",
      fetchImpl: async () => jsonResponse({}),
    }),
    /must include the \/api path prefix/,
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
