import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getPublicPageCopy } from "@/lib/public-page-copy";
import { getOpenGraphLocale, getWebsitePageData } from "@/lib/website";
import { EventCard } from "../event-card";
import { MobileBottomNav } from "../mobile-bottom-nav";
import { WebsiteLanguageSelector } from "../website-language-selector";

export async function generateMetadata(): Promise<Metadata> {
  const { config, locale } = await getWebsitePageData();
  const title = config?.events.title ?? copy.eventsTitleFallback;
  const description = "मंदिर और समाज के प्रकाशित कार्यक्रमों की जानकारी।";

  return {
    title,
    description,
    alternates: { canonical: "/events" },
    openGraph: { title, description, type: "website", locale: getOpenGraphLocale(locale) },
  };
}

export default async function EventsPage() {
  const { config, apiConfigured, locale, availableLocales } = await getWebsitePageData();
  const copy = getPublicPageCopy(locale);
  if (apiConfigured && !config) notFound();
  if (config && !config.events.enabled) notFound();

  const events = config?.events.items ?? [];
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
      <main className="events-page" style={tenantTheme}>
      <header className="events-page-header">
        <Link className="brand" href="/" aria-label={copy.homeAria}>
          <span className="brand-mark" aria-hidden="true">ॐ</span>
          <span>
            <strong>{config?.hero.title ?? "बड़े बाबा खाराड़ी"}</strong>
            <small>{config?.about.title ?? "श्री आदिनाथ जिनालय"}</small>
          </span>
        </Link>
        <div className="events-page-actions">
          <WebsiteLanguageSelector locales={availableLocales} activeLocale={locale} />
          <Link className="event-back-link" href="/">{copy.backHome} <span aria-hidden="true">↗</span></Link>
        </div>
      </header>

      <section className="events-page-content" id="main-content" tabIndex={-1} aria-labelledby="events-page-title">
        <p className="section-kicker">{copy.eventsEyebrow}</p>
        <h1 id="events-page-title">{config?.events.title ?? "कार्यक्रम एवं आयोजन"}</h1>
        <p className="events-page-intro">{copy.eventsIntro}</p>

        <h2 className="section-kicker">{copy.publishedEvents}</h2>
        {events.length ? (
          <div className="events-page-grid">
            {events.map((event) => <EventCard event={event} key={event.id || event.title} />)}
          </div>
        ) : (
          <p className="events-page-empty">{copy.noEvents}</p>
        )}
      </section>
      <MobileBottomNav config={config} active="events" locale={locale} />
    </main>
    </>
  );
}
