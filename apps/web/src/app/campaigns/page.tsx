import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  formatCampaignTarget,
  getCampaignCopy,
  getPublicGivingCampaigns,
} from "@/lib/giving";
import {
  getOpenGraphLocale,
  getWebsitePageData,
  hasPublicContactDetails,
} from "@/lib/website";
import { WebsiteLanguageSelector } from "../website-language-selector";

export async function generateMetadata(): Promise<Metadata> {
  const { config, locale } = await getWebsitePageData();
  const copy = getCampaignCopy(locale);
  const uiCopy = getPublicPageCopy(locale);
  const title = config?.hero.title
    ? copy.title + " | " + config.hero.title
    : copy.title;

  return {
    title,
    description: copy.description,
    alternates: { canonical: "/campaigns" },
    openGraph: {
      title,
      description: copy.description,
      type: "website",
      locale: getOpenGraphLocale(locale),
    },
  };
}

export default async function CampaignsPage() {
  const { config, apiConfigured, locale, availableLocales, hostname } = await getWebsitePageData();
  if (apiConfigured && !config) notFound();
  if (!config || !hostname) notFound();

  const campaigns = await getPublicGivingCampaigns(hostname);
  if (!campaigns.length) notFound();

  const copy = getCampaignCopy(locale);
  const contactAvailable = hasPublicContactDetails(config.contact);
  const tenantTheme = ({
    "--saffron": config.theme.primary,
    "--green": config.theme.secondary,
    "--paper": config.theme.background,
    "--surface": config.theme.surface,
    "--gold": config.theme.accent,
  } as CSSProperties);

  return (
    <>
      <a className="skip-link" href="#main-content">{copy.skipToContent}</a>
      <main className="events-page campaigns-page" style={tenantTheme}>
        <header className="events-page-header">
          <Link className="brand" href="/" aria-label={copy.backHome}>
            {config.header.logoUrl?.startsWith("https://")
              ? <img className="tenant-logo" src={config.header.logoUrl} alt="" />
              : <span className="brand-mark" aria-hidden="true">ॐ</span>}
            <span>
              <strong>{config.hero.title}</strong>
              <small>{config.about.title}</small>
            </span>
          </Link>
          <div className="events-page-actions">
            <WebsiteLanguageSelector locales={availableLocales} activeLocale={locale} label={uiCopy.languageLabel} />
            <Link className="event-back-link" href="/">
              {copy.backHome} <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </header>

        <section
          className="events-page-content campaigns-page-content"
          id="main-content"
          tabIndex={-1}
          aria-labelledby="campaigns-page-title"
        >
          <p className="section-kicker">{copy.eyebrow}</p>
          <h1 id="campaigns-page-title">{copy.title}</h1>
          <p className="campaigns-page-intro">{copy.description}</p>

          <div className="campaigns-page-grid">
            {campaigns.map((campaign) => {
              const target = formatCampaignTarget(campaign, locale);
              return (
                <article className="campaign-card campaigns-page-card" key={campaign.id}>
                  <span className="campaign-card-status">{copy.active}</span>
                  <h2>{campaign.name}</h2>
                  {campaign.description ? <p>{campaign.description}</p> : null}
                  {target ? (
                    <div className="campaign-target">
                      <span>{copy.target}</span>
                      <strong>{target}</strong>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>

          <aside className="campaigns-disclaimer" aria-label={copy.disclaimer}>
            <p>{copy.disclaimer}</p>
            {contactAvailable ? (
              <Link className="campaigns-contact-link" href="/contact">
                {copy.contact} <span aria-hidden="true">↗</span>
              </Link>
            ) : null}
          </aside>
        </section>
      </main>
    </>
  );
}
