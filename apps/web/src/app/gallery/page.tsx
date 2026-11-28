import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { TenantImage, TenantLogo } from "../tenant-image";
import { notFound } from "next/navigation";

import { getOpenGraphLocale, getWebsitePageData } from "@/lib/website";
import { MobileBottomNav } from "../mobile-bottom-nav";
import { WebsiteLanguageSelector } from "../website-language-selector";

export async function generateMetadata(): Promise<Metadata> {
  const { config, locale } = await getWebsitePageData();
  const title = config?.gallery.title ?? "मंदिर गैलरी";
  const description = "मंदिर और समाज की प्रकाशित तस्वीरों का संग्रह।";
  const imageUrl = config?.gallery.items.find((item) => item.imageUrl.startsWith("https://"))?.imageUrl;

  return {
    title,
    description,
    alternates: { canonical: "/gallery" },
    openGraph: {
      title,
      description,
      type: "website",
      locale: getOpenGraphLocale(locale),
      ...(imageUrl ? { images: [{ url: imageUrl, alt: title }] } : {}),
    },
  };
}

export default async function GalleryPage() {
  const { config, apiConfigured, locale, availableLocales } = await getWebsitePageData();
  if (apiConfigured && !config) notFound();
  if (config && !config.gallery.enabled) notFound();

  const items = (config?.gallery.items ?? []).filter((item) => item.imageUrl.startsWith("https://"));
  const tenantTheme = config ? ({
    "--saffron": config.theme.primary,
    "--green": config.theme.secondary,
    "--paper": config.theme.background,
    "--surface": config.theme.surface,
    "--gold": config.theme.accent,
  } as CSSProperties) : undefined;

  return (
    <>
      <a className="skip-link" href="#main-content">मुख्य सामग्री पर जाएँ</a>
      <main className="gallery-page" style={tenantTheme}>
      <header className="events-page-header">
        <Link className="brand" href="/" aria-label="मंदिर होम">
          {config?.header.logoUrl?.startsWith("https://")
            ? <TenantLogo src={config.header.logoUrl} />
            : <span className="brand-mark" aria-hidden="true">ॐ</span>}
          <span>
            <strong>{config?.hero.title ?? "बड़े बाबा खाराड़ी"}</strong>
            <small>{config?.about.title ?? "श्री आदिनाथ जिनालय"}</small>
          </span>
        </Link>
        <div className="events-page-actions">
          <WebsiteLanguageSelector locales={availableLocales} activeLocale={locale} />
          <Link className="event-back-link" href="/">मुख्य पृष्ठ पर लौटें <span aria-hidden="true">↗</span></Link>
        </div>
      </header>

      <section className="gallery-page-content" id="main-content" tabIndex={-1} aria-labelledby="gallery-page-title">
        <p className="section-kicker">दर्शन और स्मृतियाँ</p>
        <h1 id="gallery-page-title">{config?.gallery.title ?? "मंदिर गैलरी"}</h1>
        <p className="gallery-page-intro">मंदिर, धार्मिक आयोजनों और समाज की गतिविधियों की झलकियाँ।</p>
        {items.length ? (
          <>
            <p className="gallery-image-count">{items.length} तस्वीरें</p>
            <div className="gallery-grid gallery-page-grid">
              {items.map((item) => (
                <figure key={item.id}>
                  <div className="gallery-image-frame">
                    <TenantImage src={item.imageUrl} alt={item.alt ?? item.title ?? "मंदिर की तस्वीर"} sizes="(max-width: 680px) 50vw, 33vw" />
                  </div>
                  {item.title ? <figcaption>{item.title}</figcaption> : null}
                </figure>
              ))}
            </div>
          </>
        ) : (
          <p className="gallery-page-empty">अभी कोई तस्वीर प्रकाशित नहीं है। कृपया कुछ समय बाद फिर देखें।</p>
        )}
      </section>
      <MobileBottomNav config={config} active="gallery" />
    </main>
    </>
  );
}
