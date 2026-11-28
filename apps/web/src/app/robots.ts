import type { MetadataRoute } from "next";

import { getWebsiteRequestOrigin } from "@/lib/website";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const siteOrigin = await getWebsiteRequestOrigin();

  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    ...(siteOrigin ? { sitemap: new URL("/sitemap.xml", siteOrigin).toString() } : {}),
  };
}
