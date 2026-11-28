import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getPublicPageCopy } from "@/lib/public-page-copy";
import { getOpenGraphLocale, getWebsitePageData } from "@/lib/website";
import { MobileBottomNav } from "../mobile-bottom-nav";
import { WebsiteLanguageSelector } from "../website-language-selector";

export async function generateMetadata(): Promise<Metadata> {
  const { config, locale } = await getWebsitePageData();
  const copy = getPublicPageCopy(locale);
  const title = config?.gallery.title ?? copy.galleryTitleFallback;
  const description = copy.galleryIntro;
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
  const copy = getPublicPageCopy(locale);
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
      <a className="skip-link" href="#main-content">{copy.skipToMain}</a>
      <main className="gallery-page" style={tenantTheme}>
      <header className="events-page-header">
        <Link className="brand" href="/" aria-label={copy.homeAria}>
          {config?.header.logoUrl?.startsWith("https://")
            ? <img className="tenant-logo" src={config.header.logoUrl} alt="" />
            : <span className="brand-mark" aria-hidden="true">ॐ</span>}
          <span>
            <strong>{config?.hero.title ?? copy.navTemple}</strong>
            {config?.about.title ? <small>{config.about.title}</small> : null}
          </span>
        </Link>
        <div className="events-page-actions">
          <WebsiteLanguageSelector locales={availableLocales} activeLocale={locale} label={copy.languageLabel} />
          <Link className="event-back-link" href="/">{copy.backHome} <span aria-hidden="true">↗</span></Link>
        </div>
      </header>

      <section className="gallery-page-content" id="main-content" tabIndex={-1} aria-labelledby="gallery-page-title">
        <p className="section-kicker">{copy.galleryEyebrow}</p>
        <h1 id="gallery-page-title">{config?.gallery.title ?? copy.galleryTitleFallback}</h1>
        <p className="gallery-page-intro">{copy.galleryIntro}</p>
        {items.length ? (
          <>
            <p className="gallery-image-count">{copy.photoCount(items.length)}</p>
            <div className="gallery-grid gallery-page-grid">
              {items.map((item) => (
                <figure key={item.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.imageUrl} alt={item.alt ?? item.title ?? copy.galleryTitleFallback} loading="lazy" />
                  {item.title ? <figcaption>{item.title}</figcaption> : null}
                </figure>
              ))}
            </div>
          </>
        ) : (
          <p className="gallery-page-empty">{copy.noPhotos}</p>
        )}
      </section>
      <MobileBottomNav config={config} active="gallery" locale={locale} />
    </main>
    </>
  );
}
