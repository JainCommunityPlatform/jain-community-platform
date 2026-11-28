import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_TIMEOUT_MS = 10_000;

function parseApiBaseUrl(value) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error("JCP_API_BASE_URL is required.");
  }

  let url;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error("JCP_API_BASE_URL must be a valid absolute URL.");
  }

  if (url.username || url.password || url.search || url.hash) {
    throw new Error("JCP_API_BASE_URL must not contain credentials, a query or a fragment.");
  }

  const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);
  const isLocal = localHosts.has(url.hostname);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && isLocal)) {
    throw new Error("JCP_API_BASE_URL must use HTTPS (HTTP is allowed only for localhost).");
  }

  let apiPath = url.pathname;
  while (apiPath.endsWith("/")) apiPath = apiPath.slice(0, -1);
  if (!apiPath.endsWith("/api")) {
    throw new Error("JCP_API_BASE_URL must include the /api path prefix.");
  }

  url.pathname = apiPath;
  return url.toString();
}

function normalizeTenantHostname(value) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error("JCP_TENANT_HOSTNAME is required.");
  }

  let hostname = value.trim().toLowerCase();
  if (hostname.endsWith(".")) hostname = hostname.slice(0, -1);
  const invalidCharacters = ["/", "\\", ":", "?", "#", "@", "*"];
  if (
    invalidCharacters.some((character) => hostname.includes(character)) ||
    [...hostname].some((character) => character.trim().length === 0)
  ) {
    throw new Error("JCP_TENANT_HOSTNAME must be a hostname only, without a scheme, path or wildcard.");
  }

  let parsed;
  try {
    parsed = new URL("https://" + hostname);
  } catch {
    throw new Error("JCP_TENANT_HOSTNAME is not a valid hostname.");
  }

  if (parsed.hostname !== hostname || parsed.port) {
    throw new Error("JCP_TENANT_HOSTNAME must not include a port.");
  }

  return hostname;
}

async function readJson(response, label) {
  try {
    return await response.json();
  } catch {
    throw new Error(label + " returned invalid JSON.");
  }
}

/**
 * Read-only preflight for the public website's tenant/API contract.
 * It never changes DNS, Firestore records or deployment settings.
 */
export async function verifyTenantRuntime({
  apiBaseUrl,
  hostname,
  expectedTenantId,
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}) {
  const apiBase = parseApiBaseUrl(apiBaseUrl);
  const tenantHostname = normalizeTenantHostname(hostname);

  if (typeof fetchImpl !== "function") {
    throw new Error("A Fetch-compatible implementation is required.");
  }

  let resolveResponse;
  try {
    const resolveUrl =
      apiBase + "/tenant/resolve?hostname=" + encodeURIComponent(tenantHostname);
    resolveResponse = await fetchImpl(resolveUrl, {
      method: "GET",
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    throw new Error("Tenant resolver request failed (" + (error?.name ?? "network error") + ").");
  }

  if (!resolveResponse.ok) {
    throw new Error(
      "Tenant hostname is not resolvable or verified (HTTP " + resolveResponse.status + ").",
    );
  }

  const tenant = await readJson(resolveResponse, "Tenant resolver");
  const tenantId = typeof tenant?.id === "string" ? tenant.id.trim() : "";
  if (!tenantId) {
    throw new Error("Tenant resolver did not return a tenant ID.");
  }

  const expectedId =
    typeof expectedTenantId === "string" ? expectedTenantId.trim() : "";
  if (expectedId && tenantId !== expectedId) {
    throw new Error("Resolved tenant does not match JCP_EXPECTED_TENANT_ID.");
  }

  let siteResponse;
  try {
    siteResponse = await fetchImpl(apiBase + "/website/site", {
      method: "GET",
      headers: {
        accept: "application/json",
        "x-jcp-tenant-id": tenantId,
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    throw new Error("Tenant website request failed (" + (error?.name ?? "network error") + ").");
  }

  if (!siteResponse.ok) {
    throw new Error(
      "Tenant website configuration request failed (HTTP " + siteResponse.status + ").",
    );
  }

  const site = await readJson(siteResponse, "Tenant website endpoint");
  if (site?.tenantId !== tenantId) {
    throw new Error("Tenant website configuration does not match the resolved tenant.");
  }

  if (typeof site?.hero?.title !== "string" || !site.hero.title.trim()) {
    throw new Error("Tenant website configuration has no published hero title.");
  }

  return {
    hostname: tenantHostname,
    tenantId,
    siteTitle: site.hero.title.trim(),
  };
}

async function runCli() {
  try {
    const result = await verifyTenantRuntime({
      apiBaseUrl: process.env.JCP_API_BASE_URL,
      hostname: process.env.JCP_TENANT_HOSTNAME,
      expectedTenantId: process.env.JCP_EXPECTED_TENANT_ID,
    });
    console.log("Tenant runtime preflight passed for " + result.hostname + ".");
  } catch (error) {
    console.error("Tenant runtime preflight failed: " + error.message);
    process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await runCli();
}
