import { headers } from "next/headers";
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
  contact: { address?: string; phone?: string; whatsapp?: string; email?: string; mapUrl?: string };
  footer: { tagline?: string };
}

export interface WebsitePageData {
  config: WebsiteSiteConfig | null;
  apiConfigured: boolean;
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
  const forwardedHost = requestHeaders.get("x-forwarded-host")?.split(",")[0]?.trim();
  return forwardedHost || requestHeaders.get("host") || "";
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

export async function getWebsitePageData(): Promise<WebsitePageData> {
  const apiBase = process.env.JCP_API_BASE_URL?.trim().replace(/\/+$/, "");
  if (!apiBase) return { config: null, apiConfigured: process.env.NODE_ENV === "production" };

  const requestHeaders = await headers();
  const forwardedHost = requestHeaders.get("x-forwarded-host")?.split(",")[0]?.trim();
  const rawHost = forwardedHost || requestHeaders.get("host") || "";
  const hostname = rawHost.replace(/^https?:\/\//i, "").split("/")[0].split(":")[0].toLowerCase();

  if (!hostname) return { config: null, apiConfigured: true };

  try {
    const tenantResponse = await fetch(
      `${apiBase}/tenant/resolve?hostname=${encodeURIComponent(hostname)}`,
      { cache: "no-store", headers: { accept: "application/json" } },
    );
    if (!tenantResponse.ok) return { config: null, apiConfigured: true };

    const tenant: { id: string } = await tenantResponse.json();
    if (!tenant?.id) return { config: null, apiConfigured: true };

    const siteResponse = await fetch(`${apiBase}/website/site`, {
      cache: "no-store",
      headers: {
        accept: "application/json",
        "x-jcp-tenant-id": tenant.id,
      },
    });
    if (!siteResponse.ok) return { config: null, apiConfigured: true };

    const config = (await siteResponse.json()) as WebsiteSiteConfig;
    if (config.tenantId !== tenant.id || !config.hero?.title) {
      return { config: null, apiConfigured: true };
    }
    return { config, apiConfigured: true };
  } catch {
    // Fail closed when the API is configured: never display one tenant's content on another host.
    return { config: null, apiConfigured: true };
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
  if (!value) return undefined;
  const trimmed = value.trim();
  if (/^(#|\/(?!\/))/.test(trimmed)) return trimmed;
  if (/^(https?:|mailto:|tel:|upi:)/i.test(trimmed)) return trimmed;
  return undefined;
}

export function getPublicContactDetails(
  contact?: WebsiteSiteConfig["contact"] | null,
): PublicContactDetails {
  if (!contact) return {};

  const addressCandidate = contact.address?.trim();
  const address = addressCandidate && addressCandidate.length <= 500 ? addressCandidate : undefined;

  const phoneCandidate = contact.phone?.trim().replace(/[^+0-9]/g, "") ?? "";
  const phone = /^\+?\d{7,15}$/.test(phoneCandidate) ? phoneCandidate : undefined;

  const whatsappCandidate = contact.whatsapp?.replace(/\D/g, "") ?? "";
  const whatsapp = /^\d{8,15}$/.test(whatsappCandidate) ? whatsappCandidate : undefined;

  const emailCandidate = contact.email?.trim() ?? "";
  const email = emailCandidate.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailCandidate)
    ? emailCandidate
    : undefined;

  const mapCandidate = contact.mapUrl?.trim() ?? "";
  let mapUrl: string | undefined;
  try {
    const parsed = new URL(mapCandidate);
    if (parsed.protocol === "https:" && !parsed.username && !parsed.password) {
      mapUrl = parsed.toString();
    }
  } catch {
    mapUrl = undefined;
  }

  return { address, phone, whatsapp, email, mapUrl };
}

export function hasPublicContactDetails(
  contact?: WebsiteSiteConfig["contact"] | null,
): boolean {
  return Object.values(getPublicContactDetails(contact)).some(Boolean);
}
