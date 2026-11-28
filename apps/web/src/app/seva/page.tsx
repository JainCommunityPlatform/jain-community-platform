import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { TenantLogo } from "../tenant-image";
import { notFound } from "next/navigation";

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
  const title = config?.seva.title ?? "सेवा एवं सहयोग";
  const description = "मंदिर और समाज के प्रकाशित सेवा अवसरों की जानकारी।";

  return {
    title,
    description,
    alternates: { canonical: "/seva" },
    openGraph: { title, description, type: "website", locale: getOpenGraphLocale(locale) },
  };
}

export default async function SevaPage() {
  const { config, apiConfigured, locale, availableLocales } = await getWebsitePageData();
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
      <a className="skip-link" href="#main-content">मुख्य सामग्री पर जाएँ</a>
      <main className="seva-page" style={tenantTheme}>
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

      <section className="seva-page-content" id="main-content" tabIndex={-1} aria-labelledby="seva-page-title">
        <p className="section-kicker">सेवा, समर्पण और सहभागिता</p>
        <h1 id="seva-page-title">{config?.seva.title ?? "सेवा एवं सहयोग"}</h1>
        <p className="seva-page-intro">मंदिर और समाज के सेवा कार्यों में अपनी रुचि और सहभागिता दर्ज करें। प्रत्येक अवसर के बारे में अधिक जानकारी के लिए संबंधित विकल्प चुनें।</p>

        {items.length ? (
          <div className="seva-page-grid">
            {items.map((item) => (
              <a className="seva-page-card" href={getSevaHref(item.target)} key={item.id}>
                <span className="seva-page-icon" aria-hidden="true">{sevaGlyphs[item.icon] ?? "✳"}</span>
                <span className="seva-page-card-copy">
                  <strong>{item.label}</strong>
                  {item.subtitle ? <span>{item.subtitle}</span> : null}
                  <span className="seva-page-card-link">जानकारी देखें <span aria-hidden="true">→</span></span>
                </span>
              </a>
            ))}
          </div>
        ) : (
          <p className="seva-page-empty">अभी कोई सेवा अवसर प्रकाशित नहीं है। अधिक जानकारी के लिए मंदिर से संपर्क करें।</p>
        )}

        <aside className="seva-page-contact" aria-labelledby="seva-contact-title">
          <div>
            <p className="section-kicker">हमसे जुड़ें</p>
            <h2 id="seva-contact-title">सेवा के बारे में जानना चाहते हैं?</h2>
            <p>सेवा अवसरों, समय और सहभागिता की जानकारी के लिए मंदिर से सीधे संपर्क करें।</p>
          </div>
          <div className="seva-page-contact-actions">
            {phone ? <a href={"tel:" + phone.replace(/[^+0-9]/g, "")}>कॉल करें <span aria-hidden="true">↗</span></a> : null}
            {whatsapp ? <a href={"https://wa.me/" + whatsapp.replace(/[^0-9]/g, "")} target="_blank" rel="noreferrer">WhatsApp <span aria-hidden="true">↗</span></a> : null}
            {email ? <a href={"mailto:" + email}>ईमेल <span aria-hidden="true">↗</span></a> : null}
            {mapUrl ? <a href={mapUrl} target="_blank" rel="noreferrer">मैप देखें <span aria-hidden="true">↗</span></a> : null}
            <Link href="/#contact">संपर्क विवरण <span aria-hidden="true">→</span></Link>
          </div>
        </aside>
      </section>
      <MobileBottomNav config={config} active="seva" />
    </main>
    </>
  );
}
