import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  getOpenGraphLocale,
  getPublicContactDetails,
  getWebsitePageData,
  hasPublicContactDetails,
} from "@/lib/website";
import { MobileBottomNav } from "../mobile-bottom-nav";
import { WebsiteLanguageSelector } from "../website-language-selector";
import { TenantLogo } from "../tenant-image";

export async function generateMetadata(): Promise<Metadata> {
  const { config, locale } = await getWebsitePageData();
  const title = config?.hero.title
    ? `${config.hero.title} — संपर्क`
    : "मंदिर संपर्क";
  const description = "मंदिर का पता और प्रकाशित संपर्क विकल्प।";

  return {
    title,
    description,
    alternates: { canonical: "/contact" },
    openGraph: { title, description, type: "website", locale: getOpenGraphLocale(locale) },
  };
}

export default async function ContactPage() {
  const { config, apiConfigured, locale, availableLocales } = await getWebsitePageData();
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
      <a className="skip-link" href="#main-content">मुख्य सामग्री पर जाएँ</a>
      <main className="contact-page" style={tenantTheme}>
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
          <Link className="event-back-link" href="/">मुख्य पृष्ठ पर लौटें <span aria-hidden="true">↗</span></Link>
        </div>
      </header>

      <section className="contact-page-content" id="main-content" tabIndex={-1} aria-labelledby="contact-page-title">
        <p className="section-kicker">मंदिर से जुड़ें</p>
        <h1 id="contact-page-title">संपर्क करें</h1>
        <p className="contact-page-intro">
          मंदिर से संबंधित जानकारी, दर्शन और सेवा के अवसरों के लिए नीचे दिए गए प्रकाशित संपर्क विकल्पों का उपयोग करें।
        </p>

        {contact.address ? (
          <div className="contact-page-location">
            <div>
              <span className="contact-page-label">मंदिर का पता</span>
              <address>{contact.address}</address>
            </div>
            {contact.mapUrl ? (
              <a href={contact.mapUrl} target="_blank" rel="noreferrer">
                मानचित्र पर देखें <span aria-hidden="true">↗</span>
              </a>
            ) : null}
          </div>
        ) : null}

        <div className="contact-page-grid">
          {contact.phone ? (
            <a className="contact-page-card" href={`tel:${contact.phone}`}>
              <span className="contact-page-icon" aria-hidden="true">☎</span>
              <span><strong>फोन</strong><small>{contact.phone}</small></span>
            </a>
          ) : null}
          {contact.whatsapp ? (
            <a className="contact-page-card" href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noreferrer">
              <span className="contact-page-icon" aria-hidden="true">◉</span>
              <span><strong>WhatsApp</strong><small>संदेश भेजें</small></span>
            </a>
          ) : null}
          {contact.email ? (
            <a className="contact-page-card" href={`mailto:${contact.email}`}>
              <span className="contact-page-icon" aria-hidden="true">✉</span>
              <span><strong>ईमेल</strong><small>{contact.email}</small></span>
            </a>
          ) : null}
        </div>
      </section>
      <MobileBottomNav config={config} active="contact" />
    </main>
    </>
  );
}
