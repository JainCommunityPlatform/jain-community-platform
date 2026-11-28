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


const localeByLanguage = new Map([
  ["hi", "hi"], ["mr", "mr"], ["en", "en"], ["gu", "gu"],
  ["hindi", "hi"], ["हिन्दी", "hi"], ["हिंदी", "hi"],
  ["marathi", "mr"], ["मराठी", "mr"],
  ["english", "en"],
  ["gujarati", "gu"], ["ગુજરાતી", "gu"],
]);

const contactFieldOrder = ["address", "phone", "whatsapp", "email", "mapUrl"];

function hasText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function hasConfiguredValue(value) {
  if (value === undefined || value === null) return false;
  return typeof value !== "string" || value.trim().length > 0;
}

function isSecureHttpsUrl(value) {
  if (!hasText(value)) return false;
  const normalized = value.trim();
  if (/[\\\u0000-\u001f\u007f]/.test(normalized)) return false;
  try {
    const url = new URL(normalized);
    return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

function isSafePublicHref(value) {
  if (!hasText(value)) return false;
  const href = value.trim();
  // Backslashes are treated as path separators by browsers for special URLs.
  // Reject them (and control characters) before checking relative or absolute
  // destinations so a path such as "/\\attacker.example" cannot escape
  // the current tenant origin.
  if (/[\\\u0000-\u001f\u007f]/.test(href)) return false;

  if (/^\/(?!\/)/.test(href)) {
    try {
      return new URL(href, "https://tenant.invalid").origin === "https://tenant.invalid";
    } catch {
      return false;
    }
  }
  if (/^#[a-z0-9_-]+$/i.test(href)) return true;
  if (/^https?:\/\//i.test(href)) {
    try {
      const url = new URL(href);
      return Boolean(url.hostname) && !url.username && !url.password;
    } catch {
      return false;
    }
  }
  if (/^mailto:[^\s]+$/i.test(href)) return true;
  if (/^tel:\+?[\d\s().-]{3,30}$/i.test(href)) return true;
  if (/^upi:[^\s]+$/i.test(href)) return true;
  return false;
}

function isValidContactField(field, value) {
  if (!hasText(value)) return false;
  const normalized = value.trim();
  if (field === "address") {
    return normalized.length <= 500 && !/[\u0000-\u001f\u007f]/.test(normalized);
  }
  if (field === "phone" || field === "whatsapp") {
    // Permit common human-readable separators, but never silently strip
    // alphabetic or arbitrary characters into an apparently valid number.
    const compact = normalized.replace(/[\s().-]/g, "");
    const digitCount = compact.replace(/^\+/, "").length;
    const minimumDigits = field === "phone" ? 7 : 8;
    return /^\+?\d{7,15}$/.test(compact) && digitCount >= minimumDigits;
  }
  if (field === "email") {
    return normalized.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized);
  }
  if (field === "mapUrl") return isSecureHttpsUrl(normalized);
  return false;
}
function normalizeLocales(languages) {
  const locales = [];
  let unsupportedCount = 0;
  for (const language of Array.isArray(languages) ? languages : []) {
    if (!hasText(language)) continue;
    const locale = localeByLanguage.get(language.trim().toLowerCase());
    if (!locale) {
      unsupportedCount += 1;
      continue;
    }
    if (!locales.includes(locale)) locales.push(locale);
  }
  return { locales, unsupportedCount };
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
        hasText(campaign?.id) &&
        hasText(campaign?.name),
      ).length
    : 0;
  const aboutConfigured =
    hasText(site?.about?.title) &&
    hasText(site?.about?.body);
  const heroImageConfigured = isSecureHttpsUrl(site?.hero?.imageUrl);

  const contactFields = contactFieldOrder.filter((field) =>
    isValidContactField(field, site?.contact?.[field]),
  );
  const invalidContactFields = contactFieldOrder.filter((field) =>
    hasConfiguredValue(site?.contact?.[field]) && !isValidContactField(field, site.contact[field]),
  );
  const { locales, unsupportedCount: unsupportedLocaleCount } = normalizeLocales(
    site?.header?.languages,
  );

  const darshanTimingCount = quickInfo.filter(
    (item) => item?.type === "timings" && hasText(item?.title) && hasText(item?.value),
  ).length;
  const darshanMissingContentCount = quickInfo.filter(
    (item) => !hasText(item?.title) || !hasText(item?.value),
  ).length;
  const darshanInvalidActionCount = quickInfo.filter(
    (item) => hasConfiguredValue(item?.actionUrl) && !isSafePublicHref(item.actionUrl),
  ).length;

  const eventsMissingTitleCount = events.filter(
    (item) => !hasText(item?.id) || !hasText(item?.title),
  ).length;
  const eventsInvalidImageCount = events.filter(
    (item) => hasConfiguredValue(item?.imageUrl) && !isSecureHttpsUrl(item.imageUrl),
  ).length;
  const eventsInvalidCtaCount = events.filter(
    (item) => hasConfiguredValue(item?.ctaUrl) && !isSafePublicHref(item.ctaUrl),
  ).length;

  const galleryMissingIdCount = gallery.filter(
    (item) => !hasText(item?.id),
  ).length;
  const galleryMissingAltCount = gallery.filter(
    (item) => !hasText(item?.alt) && !hasText(item?.title),
  ).length;
  const galleryInvalidImageCount = gallery.filter(
    (item) => !isSecureHttpsUrl(item?.imageUrl),
  ).length;

  const sevaMissingLabelCount = seva.filter(
    (item) => !hasText(item?.id) || !hasText(item?.label),
  ).length;
  const sevaInvalidTargetCount = seva.filter(
    (item) => hasConfiguredValue(item?.target) && !isSafePublicHref(item.target),
  ).length;

  const warnings = [];
  if (!campaignsAvailable) {
    warnings.push("Public campaign inventory could not be verified.");
  }
  if (!aboutConfigured) warnings.push("About section has no title or body text.");
  if (!heroImageConfigured) warnings.push("No valid HTTPS hero image is configured.");

  if (site?.events?.enabled === true && events.length === 0) {
    warnings.push("Events are enabled but no events are published.");
  }
  if (eventsMissingTitleCount > 0) {
    warnings.push(String(eventsMissingTitleCount) + " event(s) are missing a stable ID or title.");
  }
  if (eventsInvalidImageCount > 0) {
    warnings.push(String(eventsInvalidImageCount) + " event image URL(s) are invalid or not HTTPS.");
  }
  if (eventsInvalidCtaCount > 0) {
    warnings.push(String(eventsInvalidCtaCount) + " event CTA URL(s) are unsafe and will be omitted.");
  }

  if (site?.gallery?.enabled === true && gallery.length === 0) {
    warnings.push("Gallery is enabled but no images are published.");
  }
  if (galleryMissingIdCount > 0) {
    warnings.push(String(galleryMissingIdCount) + " gallery item(s) are missing a stable ID.");
  }
  if (galleryMissingAltCount > 0) {
    warnings.push(String(galleryMissingAltCount) + " gallery image(s) have no descriptive alt text.");
  }
  if (galleryInvalidImageCount > 0) {
    warnings.push(String(galleryInvalidImageCount) + " gallery image URL(s) are invalid or not HTTPS.");
  }

  if (site?.seva?.enabled === true && seva.length === 0) {
    warnings.push("Seva is enabled but no opportunities are published.");
  }
  if (sevaMissingLabelCount > 0) {
    warnings.push(String(sevaMissingLabelCount) + " seva item(s) are missing a stable ID or public label.");
  }
  if (sevaInvalidTargetCount > 0) {
    warnings.push(String(sevaInvalidTargetCount) + " seva action URL(s) are unsafe and will be omitted.");
  }

  if (darshanTimingCount === 0) {
    warnings.push("No darshan timings card is configured; confirm whether temple hours should be published.");
  }
  if (darshanMissingContentCount > 0) {
    warnings.push(String(darshanMissingContentCount) + " darshan item(s) are missing a title or value.");
  }
  if (darshanInvalidActionCount > 0) {
    warnings.push(String(darshanInvalidActionCount) + " darshan action URL(s) are unsafe and will be omitted.");
  }

  if (contactFields.length === 0) warnings.push("No valid public contact details are configured.");
  if (invalidContactFields.length > 0) {
    warnings.push("Invalid public contact field(s) will be hidden: " + invalidContactFields.join(", ") + ".");
  }
  if (locales.length === 0) {
    warnings.push("No supported tenant languages are configured; the website will use Hindi.");
  }
  if (unsupportedLocaleCount > 0) {
    warnings.push(String(unsupportedLocaleCount) + " unsupported tenant language entry(ies) will be ignored.");
  }

  return {
    readinessStatus: warnings.length === 0 ? "ready" : "needs-review",
    aboutConfigured,
    heroImageConfigured,
    darshan: {
      available: quickInfo.length > 0,
      count: quickInfo.length,
      timingCount: darshanTimingCount,
      missingContentCount: darshanMissingContentCount,
      invalidActionCount: darshanInvalidActionCount,
    },
    events: {
      enabled: site?.events?.enabled === true,
      count: events.length,
      missingTitleCount: eventsMissingTitleCount,
      invalidImageCount: eventsInvalidImageCount,
      invalidCtaCount: eventsInvalidCtaCount,
    },
    campaigns: { available: campaignsAvailable, activeCount: activeCampaignCount },
    gallery: {
      enabled: site?.gallery?.enabled === true,
      count: gallery.length,
      missingIdCount: galleryMissingIdCount,
      missingAltCount: galleryMissingAltCount,
      invalidImageCount: galleryInvalidImageCount,
    },
    seva: {
      enabled: site?.seva?.enabled === true,
      count: seva.length,
      missingLabelCount: sevaMissingLabelCount,
      invalidTargetCount: sevaInvalidTargetCount,
    },
    contactFields,
    invalidContactFields,
    locales,
    unsupportedLocaleCount,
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
      "Content readiness: " + audit.readinessStatus +
      "; about " + (audit.aboutConfigured ? "configured" : "missing") +
      ", hero image " + (audit.heroImageConfigured ? "configured" : "missing") +
      ", events " + moduleSummary(audit.events) +
      ", gallery " + moduleSummary(audit.gallery) +
      ", seva " + moduleSummary(audit.seva) +
      ", darshan " + (audit.darshan.available ? "available (" + audit.darshan.count + ", " + audit.darshan.timingCount + " timing cards)" : "not configured") +
      ", active campaigns " + audit.campaigns.activeCount + (audit.campaigns.available ? "" : " (unavailable)") +
      ", gallery alt gaps " + audit.gallery.missingAltCount +
      ", valid contact fields " + audit.contactFields.length +
      ", invalid contact fields " + audit.invalidContactFields.length +
      ", locales " + (audit.locales.join(", ") || "Hindi default") +
      ", unsupported locale entries " + audit.unsupportedLocaleCount + ".",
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
