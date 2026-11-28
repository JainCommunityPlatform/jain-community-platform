import { cookies, headers } from "next/headers";
import type { PublicTemple } from "./website-shared";

export type { PublicTemple } from "./website-shared";

export interface WebsiteSiteConfig {
  tenantId: string;
  version: number;
  theme: { primary: string; secondary: string; background: string; surface: string; accent: string };
  header: { logoUrl?: string; navItems: Array<{ label: string; target: string }>; languages: string[] };
  hero: { eyebrow?: string; title: string; subtitle?: string; description?: string; imageUrl?: string; ctaLabel?: string; ctaTarget?: string };
  quickInfo: Array<{ type: string; title: string; value: string; secondary?: string; actionUrl?: string }>;
  about: { title: string; body: string; imageUrl?: string; ctaLabel?: string; ctaTarget?: string };
  templeDirectory: { enabled: boolean; title: string; subtitle?: string; showSearch: boolean; limit: number };
  events: { enabled: boolean; title: string; items: Array<{ id: string; badge?: string; title: string; dateLabel?: string; description?: string; imageUrl?: string; ctaLabel?: string; ctaUrl?: string }> };
  gallery: { enabled: boolean; title: string; items: Array<{ id: string; title?: string; imageUrl: string; alt?: string }> };
  seva: { enabled: boolean; title: string; items: Array<{ id: string; icon: string; label: string; subtitle?: string; target?: string }> };
  team?: { enabled: boolean; title: string; items: Array<{ id: string; name: string; role: string; bio?: string; imageUrl?: string; imageAlt?: string }> };
  contact: { address?: string; phone?: string; whatsapp?: string; email?: string; mapUrl?: string };
  footer: { tagline?: string };
  localizedContent?: Partial<Record<WebsiteLocale, WebsiteLocalizedContent>>;
}

export type WebsiteLocale = "hi" | "mr" | "en" | "gu";

export interface WebsiteLocalizedContent {
  header?: { navItems?: Record<string, string> };
  hero?: Partial<Pick<WebsiteSiteConfig["hero"], "eyebrow" | "title" | "subtitle" | "description" | "ctaLabel">>;
  about?: Partial<Pick<WebsiteSiteConfig["about"], "title" | "body" | "ctaLabel">>;
  templeDirectory?: Partial<Pick<WebsiteSiteConfig["templeDirectory"], "title" | "subtitle">>;
  events?: {
    title?: string;
    items?: Record<string, Partial<Pick<WebsiteSiteConfig["events"]["items"][number], "badge" | "title" | "dateLabel" | "description" | "ctaLabel">>>;
  };
  gallery?: {
    title?: string;
    items?: Record<string, Partial<Pick<WebsiteSiteConfig["gallery"]["items"][number], "title" | "alt">>>;
  };
  seva?: {
    title?: string;
    items?: Record<string, Partial<Pick<WebsiteSiteConfig["seva"]["items"][number], "label" | "subtitle">>>;
  };
  team?: {
    title?: string;
    items?: Record<string, Partial<Pick<NonNullable<WebsiteSiteConfig["team"]>["items"][number], "name" | "role" | "bio" | "imageAlt">>>;
  };
  footer?: { tagline?: string };
}

export interface WebsitePageData {
  config: WebsiteSiteConfig | null;
  apiConfigured: boolean;
  locale: WebsiteLocale;
  availableLocales: WebsiteLocale[];
  hostname: string | null;
}

export interface PublicContactDetails {
  address?: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  mapUrl?: string;
}

async function getRequestHost(): Promise<string> {
  const requestHeaders = await headers();
  // Host is the authority for the request routed to this Worker. Never let a
  // caller-supplied X-Forwarded-Host select a different tenant or canonical origin.
  return requestHeaders.get("host")?.trim() ?? "";
}

/**
 * Build canonical URLs from the current request host, never from a first-tenant
 * deployment variable. This keeps metadata, robots and sitemaps tenant-aware.
 */
export async function getWebsiteRequestOrigin(): Promise<string | undefined> {
  const rawHost = await getRequestHost();
  const candidate = rawHost.replace(/^https?:\/\//i, "").split("/")[0].split(",")[0].trim();
  if (!candidate || !/^[a-z0-9.-]+(?::\d+)?$/i.test(candidate)) return undefined;

  try {
    const parsed = new URL("https://" + candidate);
    const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");
    const isLocal = hostname === "localhost" || hostname.endsWith(".localhost") || hostname === "127.0.0.1";
    const labels = hostname.split(".");
    const isDomain = hostname.length <= 253 && labels.length >= 2
      && labels.every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label));

    if (!isLocal && !isDomain) return undefined;
    if (isLocal) return "http://" + hostname + (parsed.port ? ":" + parsed.port : "");
    return "https://" + hostname;
  } catch {
    return undefined;
  }
}

const localeByLanguage: Record<string, WebsiteLocale> = {
  hi: "hi",
  mr: "mr",
  en: "en",
  gu: "gu",
  "हिन्दी": "hi",
  Hindi: "hi",
  "मराठी": "mr",
  Marathi: "mr",
  English: "en",
  "ગુજરાતી": "gu",
  Gujarati: "gu",
};

const openGraphLocale: Record<WebsiteLocale, string> = {
  hi: "hi_IN",
  mr: "mr_IN",
  en: "en_IN",
  gu: "gu_IN",
};

export function getConfiguredWebsiteLocales(
  languages: string[] | undefined,
): WebsiteLocale[] {
  const locales = (languages ?? [])
    .map((language) => {
      if (typeof language !== "string") return undefined;
      const key = language.trim();
      return Object.prototype.hasOwnProperty.call(localeByLanguage, key)
        ? localeByLanguage[key]
        : undefined;
    })
    .filter((locale): locale is WebsiteLocale => Boolean(locale));
  return locales.length ? [...new Set(locales)] : ["hi"];
}

export function getOpenGraphLocale(locale: WebsiteLocale): string {
  return openGraphLocale[locale];
}

function mergeLocalizedText<T extends object>(
  base: T,
  overrides?: object,
): T {
  const next = Object.assign({}, base) as Record<string, unknown>;
  for (const [key, value] of Object.entries(overrides ?? {})) {
    // Empty fields intentionally fall back to the tenant's base copy.
    if (typeof value === "string" && value.trim().length > 0) {
      next[key] = value;
    }
  }
  return next as T;
}

function applyLocalizedWebsiteContent(
  config: WebsiteSiteConfig,
  locale: WebsiteLocale,
): WebsiteSiteConfig {
  const localized = config.localizedContent?.[locale];
  if (!localized) return config;

  return {
    ...config,
    header: {
      ...config.header,
      navItems: config.header.navItems.map((item) => {
        const label = localized.header?.navItems?.[item.target];
        return typeof label === "string" && label.trim()
          ? { ...item, label }
          : item;
      }),
    },
    hero: mergeLocalizedText(config.hero, localized.hero),
    about: mergeLocalizedText(config.about, localized.about),
    templeDirectory: mergeLocalizedText(
      config.templeDirectory,
      localized.templeDirectory,
    ),
    events: {
      ...config.events,
      title: localized.events?.title?.trim()
        ? localized.events.title
        : config.events.title,
      items: config.events.items.map((item) =>
        mergeLocalizedText(item, localized.events?.items?.[item.id]),
      ),
    },
    gallery: {
      ...config.gallery,
      title: localized.gallery?.title?.trim()
        ? localized.gallery.title
        : config.gallery.title,
      items: config.gallery.items.map((item) =>
        mergeLocalizedText(item, localized.gallery?.items?.[item.id]),
      ),
    },
    seva: {
      ...config.seva,
      title: localized.seva?.title?.trim()
        ? localized.seva.title
        : config.seva.title,
      items: config.seva.items.map((item) =>
        mergeLocalizedText(item, localized.seva?.items?.[item.id]),
      ),
    },
    ...(config.team ? {
      team: {
        ...config.team,
        title: localized.team?.title?.trim() ? localized.team.title : config.team.title,
        items: config.team.items.map((item) =>
          mergeLocalizedText(item, localized.team?.items?.[item.id]),
        ),
      },
    } : {}),
    footer: mergeLocalizedText(config.footer, localized.footer),
  };
}

export async function getWebsitePageData(): Promise<WebsitePageData> {
  const apiBase = process.env.JCP_API_BASE_URL?.trim().replace(/\/+$/, "");
  if (!apiBase) {
    return {
      config: null,
      apiConfigured: process.env.NODE_ENV === "production",
      locale: "hi",
      availableLocales: [],
      hostname: null,
    };
  }

  const rawHost = await getRequestHost();
  const hostname = rawHost
    .replace(/^https?:\/\//i, "")
    .split("/")[0]
    .split(":")[0]
    .toLowerCase()
    .replace(/\.$/, "");

  if (!hostname) {
    return {
      config: null,
      apiConfigured: true,
      locale: "hi",
      availableLocales: [],
      hostname: null,
    };
  }

  try {
    const tenantResponse = await fetch(
      apiBase + "/tenant/resolve?hostname=" + encodeURIComponent(hostname),
      { cache: "no-store", headers: { accept: "application/json" } },
    );
    if (!tenantResponse.ok) {
      return { config: null, apiConfigured: true, locale: "hi", availableLocales: [], hostname };
    }

    const tenant: { id: string } = await tenantResponse.json();
    if (!tenant?.id) {
      return { config: null, apiConfigured: true, locale: "hi", availableLocales: [], hostname };
    }

    // The shared API host is not itself a tenant hostname. Ask the backend to
    // resolve the original request hostname again instead of trusting a
    // caller-supplied tenant ID header.
    const siteResponse = await fetch(
      apiBase + "/website/site?hostname=" + encodeURIComponent(hostname),
      {
        cache: "no-store",
        headers: { accept: "application/json" },
      },
    );
    if (!siteResponse.ok) {
      return { config: null, apiConfigured: true, locale: "hi", availableLocales: [], hostname };
    }

    const config = (await siteResponse.json()) as WebsiteSiteConfig;
    if (config.tenantId !== tenant.id || !config.hero?.title) {
      return { config: null, apiConfigured: true, locale: "hi", availableLocales: [], hostname };
    }

    const availableLocales = getConfiguredWebsiteLocales(config.header?.languages);
    const cookieStore = await cookies();
    const requestedLocale = cookieStore.get("jcp_locale")?.value;
    const locale = availableLocales.includes(requestedLocale as WebsiteLocale)
      ? requestedLocale as WebsiteLocale
      : availableLocales[0] ?? "hi";

    return {
      config: applyLocalizedWebsiteContent(config, locale),
      apiConfigured: true,
      locale,
      availableLocales,
      hostname,
    };
  } catch {
    // Fail closed when the API is configured: never display one tenant's content on another host.
    return { config: null, apiConfigured: true, locale: "hi", availableLocales: [], hostname };
  }
}

export async function getPublicTemples(): Promise<PublicTemple[]> {
  const apiBase = process.env.JCP_API_BASE_URL?.trim().replace(/\/+$/, "");
  if (!apiBase) return [];

  try {
    const response = await fetch(`${apiBase}/directory/temples`, {
      cache: "no-store",
      headers: { accept: "application/json" },
    });
    if (!response.ok) return [];

    const payload: unknown = await response.json();
    if (!Array.isArray(payload)) return [];

    return payload
      .filter((item): item is Record<string, unknown> =>
        typeof item === "object" && item !== null &&
        typeof (item as Record<string, unknown>).id === "string" &&
        typeof (item as Record<string, unknown>).name === "string",
      )
      .map((item) => ({
        id: item.id as string,
        slug: typeof item.slug === "string" ? item.slug : "",
        name: item.name as string,
        hostname: typeof item.hostname === "string" ? item.hostname : "",
        city: typeof item.city === "string" ? item.city : undefined,
        state: typeof item.state === "string" ? item.state : undefined,
        address: typeof item.address === "string" ? item.address : undefined,
        primaryImageUrl: typeof item.primaryImageUrl === "string" &&
          item.primaryImageUrl.startsWith("https://") ? item.primaryImageUrl : undefined,
      }))
      .slice(0, 50);
  } catch {
    // Directory content is optional; an API outage must not take down the tenant homepage.
    return [];
  }
}

export function safeHref(value?: string): string | undefined {
  if (typeof value !== "string" || !value.trim()) return undefined;
  const href = value.trim();

  // Browsers normalize backslashes as slashes for HTTP(S) URLs. Reject them
  // and control characters before treating a tenant value as a local path.
  if (/[\\\u0000-\u001f\u007f]/.test(href)) return undefined;

  if (href.startsWith("#")) return href;
  if (/^\/(?!\/)/.test(href)) {
    try {
      return new URL(href, "https://tenant.invalid").origin === "https://tenant.invalid"
        ? href
        : undefined;
    } catch {
      return undefined;
    }
  }
  if (/^https?:\/\//i.test(href)) {
    try {
      const parsed = new URL(href);
      return parsed.hostname && !parsed.username && !parsed.password ? href : undefined;
    } catch {
      return undefined;
    }
  }
  if (/^mailto:[^\s]+$/i.test(href)) return href;
  if (/^tel:\+?[\d\s().-]{3,30}$/i.test(href)) return href;
  if (/^upi:[^\s]+$/i.test(href)) return href;
  return undefined;
}

export function getPublicContactDetails(
  contact?: WebsiteSiteConfig["contact"] | null,
): PublicContactDetails {
  if (!contact) return {};

  const addressCandidate = typeof contact.address === "string" ? contact.address.trim() : "";
  const address = addressCandidate &&
    addressCandidate.length <= 500 &&
    !/[\u0000-\u001f\u007f]/.test(addressCandidate)
    ? addressCandidate
    : undefined;

  // Only remove conventional phone-number separators. Do not turn arbitrary
  // text such as "call 1234567890" into a public phone action.
  const phoneCandidate = typeof contact.phone === "string" ? contact.phone.trim() : "";
  const compactPhone = phoneCandidate.replace(/[\s().-]/g, "");
  const phone = /^\+?\d{7,15}$/.test(compactPhone) ? compactPhone : undefined;

  const whatsappCandidate = typeof contact.whatsapp === "string" ? contact.whatsapp.trim() : "";
  const compactWhatsapp = whatsappCandidate.replace(/[\s().-]/g, "");
  const whatsapp = /^\+?\d{8,15}$/.test(compactWhatsapp)
    ? compactWhatsapp.replace(/^\+/, "")
    : undefined;

  const emailCandidate = typeof contact.email === "string" ? contact.email.trim() : "";
  const email = emailCandidate.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailCandidate)
    ? emailCandidate
    : undefined;

  const mapCandidate = typeof contact.mapUrl === "string" ? contact.mapUrl.trim() : "";
  let mapUrl: string | undefined;
  if (!/[\\\u0000-\u001f\u007f]/.test(mapCandidate)) {
    try {
      const parsed = new URL(mapCandidate);
      if (parsed.protocol === "https:" && parsed.hostname && !parsed.username && !parsed.password) {
        mapUrl = parsed.toString();
      }
    } catch {
      mapUrl = undefined;
    }
  }

  return { address, phone, whatsapp, email, mapUrl };
}

export function hasPublicContactDetails(
  contact?: WebsiteSiteConfig["contact"] | null,
): boolean {
  return Object.values(getPublicContactDetails(contact)).some(Boolean);
}
