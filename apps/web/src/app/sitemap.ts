import type { MetadataRoute } from "next";

import { getPublicGivingCampaigns } from "@/lib/giving";
import {
  getWebsitePageData,
  getWebsiteRequestOrigin,
  hasPublicContactDetails,
} from "@/lib/website";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ config, apiConfigured, hostname }, siteOrigin] = await Promise.all([
    getWebsitePageData(),
    getWebsiteRequestOrigin(),
  ]);

  if (!siteOrigin || (apiConfigured && !config)) return [];

  const entries: MetadataRoute.Sitemap = [
    {
      url: new URL("/", siteOrigin).toString(),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];

  if (!config) return entries;

  const campaigns = hostname ? await getPublicGivingCampaigns(hostname) : [];
  if (campaigns.length > 0) {
    entries.push({
      url: new URL("/campaigns", siteOrigin).toString(),
      changeFrequency: "weekly",
      priority: 0.6,
    });
  }

  if ((config.quickInfo?.length ?? 0) > 0) {
    entries.push({
      url: new URL("/darshan", siteOrigin).toString(),
      changeFrequency: "weekly",
      priority: 0.6,
    });
  }

  if (config.events.enabled) {
    entries.push({
      url: new URL("/events", siteOrigin).toString(),
      changeFrequency: "weekly",
      priority: 0.8,
    });
    for (const event of config.events.items) {
      const eventId = event.id?.trim();
      if (!eventId) continue;
      entries.push({
        url: new URL("/events/" + encodeURIComponent(eventId), siteOrigin).toString(),
        changeFrequency: "monthly",
        priority: 0.6,
      });
    }
  }

  if (config.gallery.enabled) {
    entries.push({
      url: new URL("/gallery", siteOrigin).toString(),
      changeFrequency: "monthly",
      priority: 0.5,
    });
  }

  if (config.seva.enabled) {
    entries.push({
      url: new URL("/seva", siteOrigin).toString(),
      changeFrequency: "monthly",
      priority: 0.5,
    });
  }

  if (hasPublicContactDetails(config.contact)) {
    entries.push({
      url: new URL("/contact", siteOrigin).toString(),
      changeFrequency: "monthly",
      priority: 0.5,
    });
  }

  return entries;
}
