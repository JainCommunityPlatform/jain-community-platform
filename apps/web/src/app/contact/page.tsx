import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getPublicPageCopy } from "@/lib/public-page-copy";
import {
  getOpenGraphLocale,
  getPublicContactDetails,
  getWebsitePageData,
  hasPublicContactDetails,
} from "@/lib/website";
import { MobileBottomNav } from "../mobile-bottom-nav";
import { WebsiteLanguageSelector } from "../website-language-selector";

export async function generateMetadata(): Promise<Metadata> {
  const { config, locale } = await getWebsitePageData();
  const copy = getPublicPageCopy(locale);
  const title = config?.hero.title
    ? `${config.hero.title} — ${copy.contactTitle}`
    : copy.contactTitle;
  const description = copy.contactIntro;

  return {
    title,
    description,
    alternates: { canonical: "/contact" },
    openGraph: { title, description, type: "website", locale: getOpenGraphLocale(locale) },
  };
}

export default async function ContactPage() {
  const { config, apiConfigured, locale, availableLocales } = await getWebsitePageData();
  const copy = getPublicPageCopy(locale);
  if (apiConfigured && !config) notFound();
  if (!config || !hasPublicContactDetails(config.contact)) notFound();

  const contact = getPublicContactDetails(config.contact);
  const tenantTheme = ({
    "--saffron": config.theme.primary,
    "--green": config.theme.secondary,
    "--paper": config.theme.background,
    "--surface": config.theme.surface,
    "--gold": config.theme.accent,
  } as CSSProperties);

  return (
    <>
      <a className="skip-link" href="#main-content">{copy.skipToMain}</a>
      <main className="contact-page" style={tenantTheme}>
      <header className="events-page-header">
        <Link className="brand" href="/" aria-label={copy.homeAria}>
          {config.header.logoUrl?.startsWith("https://")
            ? <img className="tenant-logo" src={config.header.logoUrl} alt="" />
            : <span className="brand-mark" aria-hidden="true">ॐ</span>}
          <span>
            <strong>{config.hero.title}</strong>
            <small>{config.about.title}</small>
          </span>
        </Link>
        <div className="events-page-actions">
          <WebsiteLanguageSelector locales={availableLocales} activeLocale={locale} label={copy.languageLabel} />
          <Link className="event-back-link" href="/">{copy.backHome} <span aria-hidden="true">↗</span></Link>
        </div>
      </header>

      <section className="contact-page-content" id="main-content" tabIndex={-1} aria-labelledby="contact-page-title">
        <p className="section-kicker">{copy.contactEyebrow}</p>
        <h1 id="contact-page-title">{copy.contactTitle}</h1>
        <p className="contact-page-intro">
          {copy.contactIntro}
        </p>

        {contact.address ? (
          <div className="contact-page-location">
            <div>
              <span className="contact-page-label">{copy.address}</span>
              <address>{contact.address}</address>
            </div>
            {contact.mapUrl ? (
              <a href={contact.mapUrl} target="_blank" rel="noreferrer">
                {copy.map} <span aria-hidden="true">↗</span>
              </a>
            ) : null}
          </div>
        ) : null}

        <div className="contact-page-grid">
          {contact.phone ? (
            <a className="contact-page-card" href={`tel:${contact.phone}`}>
              <span className="contact-page-icon" aria-hidden="true">☎</span>
              <span><strong>{copy.phone}</strong><small>{contact.phone}</small></span>
            </a>
          ) : null}
          {contact.whatsapp ? (
            <a className="contact-page-card" href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noreferrer">
              <span className="contact-page-icon" aria-hidden="true">◉</span>
              <span><strong>WhatsApp</strong><small>{copy.sendMessage}</small></span>
            </a>
          ) : null}
          {contact.email ? (
            <a className="contact-page-card" href={`mailto:${contact.email}`}>
              <span className="contact-page-icon" aria-hidden="true">✉</span>
              <span><strong>{copy.email}</strong><small>{contact.email}</small></span>
            </a>
          ) : null}
        </div>
      </section>
      <MobileBottomNav config={config} active="contact" locale={locale} />
    </main>
    </>
  );
}
