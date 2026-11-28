import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getPublicPageCopy } from "@/lib/public-page-copy";
import { getOpenGraphLocale, getPublicContactDetails, getWebsitePageData, safeHref } from "@/lib/website";
import { MobileBottomNav } from "../mobile-bottom-nav";
import { WebsiteLanguageSelector } from "../website-language-selector";

const sevaGlyphs: Record<string, string> = {
  temple_hindu: "ॐ",
  local_florist: "✿",
  favorite: "♡",
  groups: "◉",
  volunteer_activism: "🤝",
  water_drop: "◌",
  self_improvement: "✳",
};

function getSevaHref(target?: string): string {
  const href = safeHref(target);
  if (!href || /^upi:/i.test(href)) return "/#contact";
  return href.startsWith("#") ? "/" + href : href;
}

export async function generateMetadata(): Promise<Metadata> {
  const { config, locale } = await getWebsitePageData();
  const copy = getPublicPageCopy(locale);
  const title = config?.seva.title ?? copy.sevaTitleFallback;
  const description = copy.sevaIntro;

  return {
    title,
    description,
    alternates: { canonical: "/seva" },
    openGraph: { title, description, type: "website", locale: getOpenGraphLocale(locale) },
  };
}

export default async function SevaPage() {
  const { config, apiConfigured, locale, availableLocales } = await getWebsitePageData();
  const copy = getPublicPageCopy(locale);
  if (apiConfigured && !config) notFound();
  if (config && !config.seva.enabled) notFound();

  const items = config?.seva.items ?? [];
  const tenantTheme = config ? ({
    "--saffron": config.theme.primary,
    "--green": config.theme.secondary,
    "--paper": config.theme.background,
    "--surface": config.theme.surface,
    "--gold": config.theme.accent,
  } as CSSProperties) : undefined;
  const contact = getPublicContactDetails(config?.contact);
  const phone = contact.phone;
  const whatsapp = contact.whatsapp;
  const email = contact.email;
  const mapUrl = contact.mapUrl;

  return (
    <>
      <a className="skip-link" href="#main-content">{copy.skipToMain}</a>
      <main className="seva-page" style={tenantTheme}>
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

      <section className="seva-page-content" id="main-content" tabIndex={-1} aria-labelledby="seva-page-title">
        <p className="section-kicker">{copy.sevaEyebrow}</p>
        <h1 id="seva-page-title">{config?.seva.title ?? copy.sevaTitleFallback}</h1>
        <p className="seva-page-intro">{copy.sevaIntro}</p>

        {items.length ? (
          <div className="seva-page-grid">
            {items.map((item) => (
              <a className="seva-page-card" href={getSevaHref(item.target)} key={item.id}>
                <span className="seva-page-icon" aria-hidden="true">{sevaGlyphs[item.icon] ?? "✳"}</span>
                <span className="seva-page-card-copy">
                  <strong>{item.label}</strong>
                  {item.subtitle ? <span>{item.subtitle}</span> : null}
                  <span className="seva-page-card-link">{copy.learnMore} <span aria-hidden="true">→</span></span>
                </span>
              </a>
            ))}
          </div>
        ) : (
          <p className="seva-page-empty">{copy.noSeva}</p>
        )}

        <aside className="seva-page-contact" aria-labelledby="seva-contact-title">
          <div>
            <p className="section-kicker">{copy.connect}</p>
            <h2 id="seva-contact-title">{copy.sevaContactTitle}</h2>
            <p>{copy.sevaContactIntro}</p>
          </div>
          <div className="seva-page-contact-actions">
            {phone ? <a href={"tel:" + phone.replace(/[^+0-9]/g, "")}>{copy.call} <span aria-hidden="true">↗</span></a> : null}
            {whatsapp ? <a href={"https://wa.me/" + whatsapp.replace(/[^0-9]/g, "")} target="_blank" rel="noreferrer">{copy.whatsapp} <span aria-hidden="true">↗</span></a> : null}
            {email ? <a href={"mailto:" + email}>{copy.email} <span aria-hidden="true">↗</span></a> : null}
            {mapUrl ? <a href={mapUrl} target="_blank" rel="noreferrer">{copy.viewMap} <span aria-hidden="true">↗</span></a> : null}
            <Link href="/#contact">{copy.contactDetails} <span aria-hidden="true">→</span></Link>
          </div>
        </aside>
      </section>
      <MobileBottomNav config={config} active="seva" locale={locale} />
    </main>
    </>
  );
}
