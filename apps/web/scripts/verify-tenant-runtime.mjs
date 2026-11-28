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


export function auditTenantContent(site, campaigns = []) {
  const events = Array.isArray(site?.events?.items) ? site.events.items : [];
  const gallery = Array.isArray(site?.gallery?.items) ? site.gallery.items : [];
  const seva = Array.isArray(site?.seva?.items) ? site.seva.items : [];
  const quickInfo = Array.isArray(site?.quickInfo) ? site.quickInfo : [];
  const campaignsAvailable = Array.isArray(campaigns);
  const activeCampaignCount = campaignsAvailable
    ? campaigns.filter((campaign) =>
        campaign?.status === "ACTIVE" &&
        typeof campaign?.id === "string" && campaign.id.trim().length > 0 &&
        typeof campaign?.name === "string" && campaign.name.trim().length > 0,
      ).length
    : 0;
  const aboutConfigured =
    typeof site?.about?.title === "string" &&
    site.about.title.trim().length > 0 &&
    typeof site?.about?.body === "string" &&
    site.about.body.trim().length > 0;
  const heroImageConfigured =
    typeof site?.hero?.imageUrl === "string" && site.hero.imageUrl.trim().length > 0;
  const contactFields = ["address", "phone", "whatsapp", "email", "mapUrl"].filter(
    (field) => typeof site?.contact?.[field] === "string" && site.contact[field].trim().length > 0,
  );
  const locales = Array.isArray(site?.header?.languages)
    ? site.header.languages.filter(
        (language) => typeof language === "string" && language.trim().length > 0,
      )
    : [];
  const galleryMissingAltCount = gallery.filter(
    (item) => typeof item?.alt !== "string" || item.alt.trim().length === 0,
  ).length;
  const warnings = [];
  if (!campaignsAvailable) {
    warnings.push("Public campaign inventory could not be verified.");
  }

  if (!aboutConfigured) warnings.push("About section has no title or body text.");
  if (!heroImageConfigured) warnings.push("No approved hero image is configured.");
  if (site?.events?.enabled === true && events.length === 0) {
    warnings.push("Events are enabled but no events are published.");
  }
  if (site?.gallery?.enabled === true && gallery.length === 0) {
    warnings.push("Gallery is enabled but no images are published.");
  }
  if (site?.seva?.enabled === true && seva.length === 0) {
    warnings.push("Seva is enabled but no opportunities are published.");
  }
  if (contactFields.length === 0) warnings.push("No public contact details are configured.");
  if (galleryMissingAltCount > 0) {
    warnings.push(String(galleryMissingAltCount) + " gallery image(s) have no descriptive alt text.");
  }
  if (locales.length === 0) {
    warnings.push("No tenant languages are configured; the website will use its default locale.");
  }

  return {
    aboutConfigured,
    heroImageConfigured,
    darshan: { available: quickInfo.length > 0, count: quickInfo.length },
    events: { enabled: site?.events?.enabled === true, count: events.length },
    campaigns: { available: campaignsAvailable, activeCount: activeCampaignCount },
    gallery: {
      enabled: site?.gallery?.enabled === true,
      count: gallery.length,
      missingAltCount: galleryMissingAltCount,
    },
    seva: { enabled: site?.seva?.enabled === true, count: seva.length },
    contactFields,
    locales,
    warnings,
  };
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
    siteResponse = await fetchImpl(
      apiBase + "/website/site?hostname=" + encodeURIComponent(tenantHostname),
      {
        method: "GET",
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(timeoutMs),
      },
    );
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

  // Campaign discovery is optional content. A failure should be visible in the
  // audit without preventing the tenant's core website from being verified.
  let campaigns = null;
  try {
    const campaignsResponse = await fetchImpl(
      apiBase + "/giving/campaigns?hostname=" + encodeURIComponent(tenantHostname),
      {
        method: "GET",
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(timeoutMs),
      },
    );
    if (campaignsResponse.ok) {
      const payload = await readJson(campaignsResponse, "Public campaigns endpoint");
      if (Array.isArray(payload)) campaigns = payload;
    }
  } catch {
    campaigns = null;
  }

  return {
    hostname: tenantHostname,
    tenantId,
    siteTitle: site.hero.title.trim(),
    contentAudit: auditTenantContent(site, campaigns),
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
    const audit = result.contentAudit;
    const moduleSummary = (module) =>
      module.enabled ? "enabled (" + module.count + ")" : "disabled";
    console.log(
      "Content inventory: about " + (audit.aboutConfigured ? "configured" : "missing") +
      ", hero image " + (audit.heroImageConfigured ? "configured" : "missing") +
      ", events " + moduleSummary(audit.events) +
      ", gallery " + moduleSummary(audit.gallery) +
      ", seva " + moduleSummary(audit.seva) +
      ", darshan " + (audit.darshan.available ? "available (" + audit.darshan.count + ")" : "not configured") +
      ", active campaigns " + audit.campaigns.activeCount + (audit.campaigns.available ? "" : " (unavailable)") +
      ", gallery alt gaps " + audit.gallery.missingAltCount +
      ", contact fields " + audit.contactFields.length +
      ", locales " + (audit.locales.join(", ") || "default only") + ".",
    );
    if (audit.warnings.length > 0) {
      console.warn("Content review warnings (non-blocking):");
      for (const warning of audit.warnings) console.warn("- " + warning);
    }
  } catch (error) {
    console.error("Tenant runtime preflight failed: " + error.message);
    process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await runCli();
}
