import type { Metadata } from "next";
import "./globals.css";
import { getWebsitePageData, getWebsiteRequestOrigin } from "@/lib/website";

export async function generateMetadata(): Promise<Metadata> {
  const [{ config }, siteOrigin] = await Promise.all([
    getWebsitePageData(),
    getWebsiteRequestOrigin(),
  ]);
  const title = config?.hero.title ?? "जैन मंदिर";
  const description = config?.hero.description
    ?? "मंदिर की जानकारी, धार्मिक कार्यक्रमों और सेवा के अवसरों के लिए आधिकारिक वेबसाइट।";
  const imageUrl = config?.hero.imageUrl?.startsWith("https://")
    ? config.hero.imageUrl
    : undefined;

  return {
    title: { default: title, template: `%s | ${title}` },
    description,
    ...(siteOrigin ? {
      metadataBase: new URL(siteOrigin),
      alternates: { canonical: "/" },
    } : {}),
    openGraph: {
      title,
      description,
      type: "website",
      locale: "hi_IN",
      ...(imageUrl ? { images: [{ url: imageUrl, alt: title }] } : {}),
    },
    twitter: imageUrl
      ? { card: "summary_large_image", images: [imageUrl] }
      : { card: "summary" },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="hi">
      <body>{children}</body>
    </html>
  );
}
