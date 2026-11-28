import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { darshanGlyphs, getDarshanCopy } from "@/lib/darshan";
import { getPublicPageCopy } from "@/lib/public-page-copy";
import { getOpenGraphLocale, getWebsitePageData, safeHref } from "@/lib/website";
import { MobileBottomNav } from "../mobile-bottom-nav";
import { WebsiteLanguageSelector } from "../website-language-selector";

export async function generateMetadata(): Promise<Metadata> {
  const { config, locale } = await getWebsitePageData();
  const copy = getDarshanCopy(locale);
  const uiCopy = getPublicPageCopy(locale);
  const title = config?.hero.title ? `${copy.title} | ${config.hero.title}` : copy.title;

  return {
    title,
    description: copy.description,
    alternates: { canonical: "/darshan" },
    openGraph: { title, description: copy.description, type: "website", locale: getOpenGraphLocale(locale) },
  };
}

export default async function DarshanPage() {
  const { config, apiConfigured, locale, availableLocales } = await getWebsitePageData();
  if (apiConfigured && !config) notFound();

  const quickInfo = config?.quickInfo ?? [];
  if (!config || quickInfo.length === 0) notFound();

  const copy = getDarshanCopy(locale);
  const tenantTheme = {
    "--saffron": config.theme.primary,
    "--green": config.theme.secondary,
    "--paper": config.theme.background,
    "--surface": config.theme.surface,
    "--gold": config.theme.accent,
  } as CSSProperties;

  return (
    <>
      <a className="skip-link" href="#main-content">{copy.skip}</a>
      <main className="events-page darshan-page" style={tenantTheme}>
        <header className="events-page-header">
          <Link className="brand" href="/" aria-label={copy.home}>
            <span className="brand-mark" aria-hidden="true">ॐ</span>
            <span>
              <strong>{config.hero.title}</strong>
              <small>{config.about.title}</small>
            </span>
          </Link>
          <div className="events-page-actions">
            <WebsiteLanguageSelector locales={availableLocales} activeLocale={locale} label={uiCopy.languageLabel} />
            <Link className="event-back-link" href="/">{copy.home} <span aria-hidden="true">↗</span></Link>
          </div>
        </header>

        <section className="events-page-content darshan-page-content" id="main-content" tabIndex={-1} aria-labelledby="darshan-page-title">
          <p className="section-kicker">{copy.eyebrow}</p>
          <h1 id="darshan-page-title">{copy.title}</h1>
          <p className="events-page-intro">{copy.description}</p>

          <div className="quick-info-strip darshan-info-strip">
            <div className="quick-info-grid darshan-info-grid">
              {quickInfo.map((item, index) => {
                const href = safeHref(item.actionUrl);
                const content = (
                  <>
                    <span className="quick-info-icon" aria-hidden="true">{darshanGlyphs[item.type] ?? "✧"}</span>
                    <span className="quick-info-copy">
                      <strong>{item.title}</strong>
                      <span>{item.value}</span>
                      {item.secondary ? <small>{item.secondary}</small> : null}
                      {href ? <span className="quick-info-link">{copy.action} <span aria-hidden="true">↗</span></span> : null}
                    </span>
                  </>
                );

                return href ? (
                  <a className="quick-info-card" href={href} key={item.title + index} rel={href.startsWith("http") ? "noopener noreferrer" : undefined}>
                    {content}
                  </a>
                ) : (
                  <article className="quick-info-card" key={item.title + index}>{content}</article>
                );
              })}
            </div>
          </div>
        </section>

        <MobileBottomNav config={config} active="darshan" locale={locale} />
      </main>
    </>
  );
}
