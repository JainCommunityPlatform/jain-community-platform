import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { TenantImage, TenantLogo } from "../../tenant-image";
import { notFound } from "next/navigation";

import { getOpenGraphLocale, getWebsitePageData, safeHref } from "@/lib/website";
import { MobileBottomNav } from "../../mobile-bottom-nav";
import { WebsiteLanguageSelector } from "../../website-language-selector";

interface EventPageProps {
  params: Promise<{ eventId: string }>;
}

export async function generateMetadata({ params }: EventPageProps): Promise<Metadata> {
  const [{ eventId }, { config, locale }] = await Promise.all([params, getWebsitePageData()]);
  const event = config?.events.enabled
    ? config.events.items.find((item) => item.id === eventId)
    : undefined;

  if (!event) return { title: "कार्यक्रम" };

  const description = event.description ?? "मंदिर एवं समाज के प्रकाशित कार्यक्रम की जानकारी।";
  const imageUrl = event.imageUrl?.startsWith("https://") ? event.imageUrl : undefined;

  return {
    title: event.title,
    description,
    alternates: { canonical: "/events/" + encodeURIComponent(eventId) },
    openGraph: {
      title: event.title,
      description,
      type: "article",
      locale: getOpenGraphLocale(locale),
      ...(imageUrl ? { images: [{ url: imageUrl, alt: event.title }] } : {}),
    },
  };
}

export default async function TenantEventPage({ params }: EventPageProps) {
  const [{ eventId }, { config, apiConfigured, locale, availableLocales }] = await Promise.all([
    params,
    getWebsitePageData(),
  ]);
  if (apiConfigured && !config) notFound();

  const event = config?.events.enabled
    ? config.events.items.find((item) => item.id === eventId)
    : undefined;
  if (!event || !config) notFound();

  const tenantTheme = ({
    "--saffron": config.theme.primary,
    "--green": config.theme.secondary,
    "--paper": config.theme.background,
    "--surface": config.theme.surface,
    "--gold": config.theme.accent,
  } as CSSProperties);
  const imageUrl = event.imageUrl?.startsWith("https://") ? event.imageUrl : undefined;
  const ctaHref = safeHref(event.ctaUrl);

  return (
    <>
      <a className="skip-link" href="#main-content">मुख्य सामग्री पर जाएँ</a>
      <main className="event-detail-page" style={tenantTheme}>
      <header className="events-page-header">
        <Link className="brand" href="/" aria-label="मंदिर होम">
          {config.header.logoUrl?.startsWith("https://")
            ? <TenantLogo src={config.header.logoUrl} />
            : <span className="brand-mark" aria-hidden="true">ॐ</span>}
          <span>
            <strong>{config.hero.title}</strong>
            <small>{config.about.title}</small>
          </span>
        </Link>
        <div className="events-page-actions">
          <WebsiteLanguageSelector locales={availableLocales} activeLocale={locale} />
          <Link className="event-back-link" href="/events">सभी कार्यक्रम <span aria-hidden="true">↗</span></Link>
        </div>
      </header>

      <article className="event-detail-content" id="main-content" tabIndex={-1} aria-labelledby="event-detail-title">
        <nav className="event-breadcrumbs" aria-label="ब्रेडक्रम्ब">
          <Link href="/">मुख्य पृष्ठ</Link>
          <span aria-hidden="true">/</span>
          <Link href="/events">कार्यक्रम</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{event.title}</span>
        </nav>
        {event.badge ? <span className="event-card-badge">{event.badge}</span> : null}
        {event.dateLabel ? <p className="event-card-date">{event.dateLabel}</p> : null}
        <h1 id="event-detail-title">{event.title}</h1>
        {imageUrl ? (
          <div className="event-detail-image">
            <TenantImage src={imageUrl} alt={event.title} sizes="(max-width: 760px) 100vw, 960px" />
          </div>
        ) : null}
        {event.description ? <p className="event-detail-description">{event.description}</p> : null}
        <div className="event-detail-actions">
          {ctaHref ? <a className="button-primary" href={ctaHref}>{event.ctaLabel ?? "कार्यक्रम से जुड़ें"} <span aria-hidden="true">↗</span></a> : null}
          <Link className="button-quiet" href="/events">अन्य कार्यक्रम देखें <span aria-hidden="true">→</span></Link>
        </div>
      </article>
      <MobileBottomNav config={config} active="events" />
    </main>
    </>
  );
}
