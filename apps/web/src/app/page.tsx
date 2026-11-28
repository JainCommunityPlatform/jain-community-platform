import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getPublicContactDetails,
  getPublicTemples,
  getWebsitePageData,
  hasPublicContactDetails,
  safeHref,
} from "@/lib/website";
import { TempleDirectory } from "./temple-directory";
import { EventCard } from "./event-card";
import { TenantImage, TenantLogo } from "./tenant-image";
import { MobileBottomNav } from "./mobile-bottom-nav";
import { WebsiteLanguageSelector } from "./website-language-selector";
import { CampaignsSection } from "./campaigns-section";
import { getCampaignCopy, getPublicGivingCampaigns } from "@/lib/giving";
import { getDarshanCopy } from "@/lib/darshan";

const fallbackNavigation = [
  { label: "मंदिर परिचय", target: "#about" },
  { label: "कार्यक्रम", target: "#events" },
  { label: "सेवा एवं दान", target: "#seva" },
  { label: "गैलरी", target: "/gallery" },
  { label: "संपर्क", target: "#contact" },
];

const quickInfoGlyphs: Record<string, string> = {
  today: "◷",
  timings: "◴",
  program: "✳",
  location: "⌖",
};

const fallbackQuickLinks = [
  { number: "01", title: "मंदिर परिचय", description: "अपने मंदिर के परिचय और आध्यात्मिक विरासत के बारे में जानें।", href: "#about" },
  { number: "02", title: "कार्यक्रम एवं आयोजन", description: "आगामी धार्मिक कार्यक्रमों और सामुदायिक आयोजनों की जानकारी।", href: "#events" },
  { number: "03", title: "सेवा एवं सहयोग", description: "मंदिर की सेवा, दान और समाज के कार्यों में सहभागी बनें।", href: "#seva" },
];

export default async function HomePage() {
  const [{ config, apiConfigured, locale, availableLocales, hostname }, publicTemples] = await Promise.all([
    getWebsitePageData(),
    getPublicTemples(),
  ]);
  if (apiConfigured && !config) notFound();
  const campaigns = hostname ? await getPublicGivingCampaigns(hostname) : [];
  const campaignCopy = getCampaignCopy(locale);
  const darshanCopy = getDarshanCopy(locale);
  const eventsEnabled = config?.events.enabled ?? true;
  const sevaEnabled = config?.seva.enabled ?? true;
  const publicContact = getPublicContactDetails(config?.contact);
  const contactPageAvailable = hasPublicContactDetails(config?.contact);
  const teamItems = config?.team?.enabled && Array.isArray(config.team.items)
    ? config.team.items.filter((member) =>
      typeof member?.id === "string" && Boolean(member.id.trim()) &&
      typeof member?.name === "string" && Boolean(member.name.trim()) &&
      typeof member?.role === "string" && Boolean(member.role.trim()))
    : [];
  const teamTitle = config?.team?.title?.trim() || "मंदिर की टीम";
  const teamKicker = locale === "en"
    ? "Our temple community"
    : locale === "mr"
      ? "आपला मंदिर परिवार"
      : locale === "gu"
        ? "આપણું મંદિર પરિવાર"
        : "हमारा मंदिर परिवार";

  const configuredNavigation = config?.header.navItems.length
    ? config.header.navItems
    : fallbackNavigation;
  const visibleNavigation = configuredNavigation
    .filter((item) => {
      if (item.target === "#events" || item.target === "/events") return eventsEnabled;
      if (item.target === "#gallery" || item.target === "/gallery") return config?.gallery.enabled ?? true;
      if (item.target === "#seva" || item.target === "/seva") return sevaEnabled;
      if (item.target === "#team" || item.target === "/team") return teamItems.length > 0;
      if (item.target === "#darshan" || item.target === "/darshan") return Boolean(config?.quickInfo?.length);
      if (item.target === "#temples" || item.target === "/temples") {
        return Boolean(config?.templeDirectory.enabled && publicTemples.length > 0);
      }
      if (item.target === "/contact") return contactPageAvailable;
      if (item.target === "#campaigns" || item.target === "/campaigns") return campaigns.length > 0;
      return true;
    })
    .map((item) => {
      if (item.target === "#gallery" && !config?.gallery.items.length) {
        return { ...item, target: "/gallery" };
      }
      if (item.target === "/temples") return { ...item, target: "#temples" };
      if (item.target === "/team") return { ...item, target: "#team" };
      return item;
    });
  const navigation = [
    ...visibleNavigation,
    ...(config?.quickInfo?.length && !visibleNavigation.some((item) => item.target === "#darshan" || item.target === "/darshan")
      ? [{ label: "दर्शन", target: "#darshan" }]
      : []),
    ...(config?.templeDirectory.enabled && publicTemples.length > 0 &&
      !visibleNavigation.some((item) => item.target === "#temples" || item.target === "/temples")
      ? [{ label: "मंदिर खोजें", target: "#temples" }]
      : []),
    ...(teamItems.length && !visibleNavigation.some((item) => item.target === "#team" || item.target === "/team")
      ? [{ label: teamTitle, target: "#team" }]
      : []),
    ...(campaigns.length && !visibleNavigation.some((item) => item.target === "/campaigns")
      ? [{ label: campaignCopy.nav, target: "/campaigns" }]
      : []),
  ];
  const title = config?.hero.title ?? "आस्था का केंद्र। समाज की प्रेरणा।";
  const description = config?.hero.description
    ?? "अपने मंदिर की परंपरा, सेवा और समाज के मंगल कार्यों से जुड़ें।";
  const configuredHeroTarget = safeHref(config?.hero.ctaTarget);
  const heroTarget = configuredHeroTarget &&
    !(
      (!eventsEnabled && ["#events", "/events"].includes(configuredHeroTarget)) ||
      (!sevaEnabled && ["#seva", "/seva"].includes(configuredHeroTarget))
    )
    ? configuredHeroTarget
    : "#about";
  const headerCtaHref = sevaEnabled
    ? safeHref(config?.seva.items[0]?.target) ?? "/seva"
    : contactPageAvailable ? "/contact" : undefined;
  const headerCtaLabel = sevaEnabled ? "सेवा से जुड़ें" : "संपर्क करें";
  const aboutTitle = config?.about.title ?? "जहाँ श्रद्धा मिलती है, समर्पण से।";
  const aboutBody = config?.about.body
    ?? "मंदिर की परंपरा, गतिविधियों, आयोजनों और सेवा के अवसरों के बारे में यहाँ जानकारी प्राप्त करें।";
  const contactEmail = publicContact.email;
  const contactPhone = publicContact.phone;
  const contactWhatsApp = publicContact.whatsapp;
  const contactAddress = publicContact.address;
  const contactMapUrl = publicContact.mapUrl;
  const quickInfo = config?.quickInfo ?? [];
  const events = config?.events.enabled ? config.events.items : [];
  const gallery = config?.gallery.enabled ? config.gallery.items : [];
  const sevaItems = config?.seva.enabled ? config.seva.items : [];
  const visibleQuickLinks = fallbackQuickLinks.filter((item) =>
    (item.href !== "#events" || eventsEnabled) &&
    (item.href !== "#seva" || sevaEnabled),
  );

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
      <main style={tenantTheme}>
      <div className="announcement">{config?.hero.eyebrow ?? "॥ जय जिनेन्द्र ॥"}</div>
      <header className="site-header">
        <Link className="brand" href="/" aria-label="मंदिर होम">
          {config?.header.logoUrl?.startsWith("https://")
            ? <TenantLogo src={config.header.logoUrl} />
            : <span className="brand-mark" aria-hidden="true">ॐ</span>}
          <span><strong>{config?.hero.title ?? "जैन मंदिर"}</strong><small>{config?.about.title ?? "मंदिर परिचय"}</small></span>
        </Link>
        <nav aria-label="मुख्य नेविगेशन">
          {navigation.map((item, index) => {
            const href = safeHref(item.target);
            return href ? <a key={item.target + index} href={href}>{item.label}</a> : null;
          })}
        </nav>
        <WebsiteLanguageSelector locales={availableLocales} activeLocale={locale} />
        {headerCtaHref ? (
          <a className="header-cta" href={headerCtaHref}>{headerCtaLabel} <span aria-hidden="true">↗</span></a>
        ) : null}
      </header>

      <section className="hero" id="main-content" tabIndex={-1}>
        <div className="hero-pattern" aria-hidden="true" />
        <div className="hero-copy">
          <p className="eyebrow"><span /> {config?.hero.subtitle ?? "अहिंसा · संयम · आत्मकल्याण"}</p>
          <h1>{title}</h1>
          <p className="hero-description">{description}</p>
          <div className="hero-actions">
            <a className="button-primary" href={heroTarget}>{config?.hero.ctaLabel ?? "मंदिर के बारे में"} <span aria-hidden="true">↗</span></a>
            {eventsEnabled ? <a className="button-quiet" href="#events">आगामी कार्यक्रम <span aria-hidden="true">→</span></a> : null}
          </div>
          <div className="hero-note"><span className="note-symbol">✳</span><span><strong>एक साथ, धर्म और सेवा के पथ पर</strong><small>{config?.footer.tagline ?? "जिनशासन, श्रद्धा और सेवा"}</small></span></div>
        </div>
        <div className="hero-art" role="img" aria-label={config?.hero.imageUrl?.startsWith("https://") ? "मंदिर की तस्वीर" : "मंदिर का चित्र"}>
          <div className="art-frame">
            {config?.hero.imageUrl?.startsWith("https://") ? (
              <Image className="hero-photo" src={config.hero.imageUrl} alt="" width={820} height={850} sizes="(max-width: 680px) 100vw, 40vw" priority unoptimized />
            ) : (
              <>
                <div className="sun-disc" />
                <div className="temple-drawing" aria-hidden="true">
                  <div className="spire"><i /><i /><i /><b /></div>
                  <div className="roof roof-one" /><div className="roof roof-two" />
                  <div className="temple-body"><div className="arch"><span>ॐ</span></div><div className="door" /></div>
                  <div className="steps" />
                </div>
              </>
            )}
            <div className="art-caption"><span>{config?.about.title ?? "मंदिर परिचय"}</span>{contactAddress ? <span>{contactAddress}</span> : null}</div>
          </div>
          <span className="art-seal">णमो<br />अरिहंताणं</span>
        </div>
        <div className="hero-bottom"><span>धर्मो रक्षति रक्षितः</span><span>01 — 04</span></div>
      </section>

      {quickInfo.length ? (
        <section className="quick-info-strip section-wrap" id="darshan" aria-label="आज की जानकारी">
          <div className="quick-info-grid">
            {quickInfo.slice(0, 4).map((item, index) => {
              const href = safeHref(item.actionUrl);
              const content = (
                <>
                  <span className="quick-info-icon" aria-hidden="true">{quickInfoGlyphs[item.type] ?? "✧"}</span>
                  <span className="quick-info-copy">
                    <strong>{item.title}</strong>
                    <span>{item.value}</span>
                    {item.secondary ? <small>{item.secondary}</small> : null}
                    {href ? <span className="quick-info-link">जानकारी देखें <span aria-hidden="true">↗</span></span> : null}
                  </span>
                </>
              );
              return href ? (
                <a className="quick-info-card" href={href} key={item.title + index}>{content}</a>
              ) : (
                <article className="quick-info-card" key={item.title + index}>{content}</article>
              );
            })}
          </div>
          <Link className="quick-info-view-all" href="/darshan">{darshanCopy.viewAll} <span aria-hidden="true">↗</span></Link>
        </section>
      ) : null}

      <section className="intro section-wrap" id="about">
        <span id="temple" aria-hidden="true" />
        <div className="section-kicker">हमारा जिनालय <span>✳</span></div>
        <div className="intro-grid">
          <h2>{aboutTitle}</h2>
          <p>{aboutBody}</p>
        </div>
        <div className="quick-links">
          {visibleQuickLinks.map((item) => <a className="quick-card" href={item.href} key={item.number}><span className="card-number">{item.number}</span><span className="card-arrow">↗</span><h3>{item.title}</h3><p>{item.description}</p><span className="card-link">और जानें <span aria-hidden="true">→</span></span></a>)}
        </div>
      </section>

      {config?.templeDirectory.enabled ? (
        <TempleDirectory
          temples={publicTemples}
          title={config.templeDirectory.title}
          subtitle={config.templeDirectory.subtitle}
          showSearch={config.templeDirectory.showSearch}
          limit={config.templeDirectory.limit}
        />
      ) : null}

      {eventsEnabled ? (
        <section className="events-band" id="events" aria-labelledby="events-heading">
          <div className="events-heading">
            <p className="section-kicker">{config?.events.title ?? "समाज और जिनशासन"}</p>
            <h2 id="events-heading">धर्म से जुड़ें।<br /><em>समाज के साथ बढ़ें।</em></h2>
            {events.length > 3 ? <Link className="event-all-link" href="/events">सभी कार्यक्रम देखें <span aria-hidden="true">↗</span></Link> : null}
          </div>
          <div className="event-list">
            {events.length ? events.slice(0, 3).map((event) => <EventCard event={event} compact key={event.id || event.title} />) : <p>आगामी कार्यक्रमों, धार्मिक अवसरों और समाज की गतिविधियों की जानकारी यहाँ प्रकाशित होगी।</p>}
          </div>
          <a className="button-primary" href={contactPageAvailable ? "/contact" : "#contact"}>संपर्क करें <span aria-hidden="true">↗</span></a>
        </section>
      ) : null}

      {gallery.length ? <section className="gallery-section section-wrap" id="gallery">
        <div className="gallery-section-heading">
          <div className="section-kicker">{config?.gallery.title ?? "मंदिर गैलरी"} <span>✳</span></div>
          <Link className="gallery-all-link" href="/gallery">पूरी गैलरी देखें <span aria-hidden="true">↗</span></Link>
        </div>
        <div className="gallery-grid">{gallery.filter((item) => item.imageUrl.startsWith("https://")).slice(0, 12).map((item) => <figure key={item.id}><div className="gallery-image-frame"><TenantImage src={item.imageUrl} alt={item.alt ?? item.title ?? "मंदिर की तस्वीर"} sizes="(max-width: 680px) 50vw, 30vw" /></div><figcaption>{item.title}</figcaption></figure>)}</div>
      </section> : null}

      {teamItems.length ? (
        <section className="team-section section-wrap" id="team" aria-labelledby="team-heading">
          <div className="team-section-heading">
            <p className="section-kicker">{teamKicker} <span aria-hidden="true">✳</span></p>
            <h2 id="team-heading">{teamTitle}</h2>
          </div>
          <div className="team-grid">
            {teamItems.slice(0, 20).map((member) => {
              const imageHref = safeHref(member.imageUrl);
              const imageSrc = imageHref && /^https:\/\//i.test(imageHref) ? imageHref : undefined;
              const imageAlt = typeof member.imageAlt === "string" && member.imageAlt.trim()
                ? member.imageAlt
                : `${member.name} — ${member.role}`;
              return (
                <article className="team-card" key={member.id}>
                  {imageSrc ? (
                    <div className="team-photo-frame">
                      <TenantImage
                        src={imageSrc}
                        alt={imageAlt}
                        sizes="(max-width: 680px) 100vw, (max-width: 1000px) 50vw, 25vw"
                      />
                    </div>
                  ) : (
                    <div className="team-avatar" aria-hidden="true">ॐ</div>
                  )}
                  <div className="team-card-copy">
                    <h3>{member.name}</h3>
                    <p className="team-role">{member.role}</p>
                    {typeof member.bio === "string" && member.bio.trim()
                      ? <p>{member.bio}</p>
                      : null}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      {sevaEnabled ? (
        <section className="seva-section section-wrap" id="seva">
          <div className="seva-section-heading">
            <div className="section-kicker">{config?.seva.title ?? "सेवा ही साधना"} <span>✳</span></div>
            {sevaItems.length ? <Link className="seva-all-link" href="/seva">सभी सेवा अवसर देखें <span aria-hidden="true">↗</span></Link> : null}
          </div>
          <div className="seva-grid"><h2>आपका सहयोग,<br /><em>सामूहिक संबल।</em></h2><div>
            <p>मंदिर और समाज के सेवा कार्यों में अपनी सहभागिता दर्ज करें। सेवा के अवसरों और सहयोग की जानकारी के लिए संपर्क करें।</p>
            {sevaItems.length ? <div className="seva-actions">{sevaItems.slice(0, 8).map((item) => <a className="text-link" href={safeHref(item.target) ?? "#contact"} key={item.id}>{item.label} <span aria-hidden="true">→</span></a>)}</div> : null}
            <a className="text-link" href={contactPageAvailable ? "/contact" : "#contact"}>सेवा के बारे में पूछें <span aria-hidden="true">→</span></a>
          </div></div>
        </section>
      ) : null}

      {campaigns.length ? (
        <CampaignsSection campaigns={campaigns} locale={locale} hasContact={contactPageAvailable} />
      ) : null}

      <footer id="contact">
        <div className="footer-brand"><span className="brand-mark">ॐ</span><span><strong>{config?.hero.title ?? "जैन मंदिर"}</strong><small>{config?.about.title ?? "मंदिर परिचय"}</small></span></div>
        <p>अहिंसा परमो धर्मः</p>
        {contactAddress ? <span className="footer-contact">{contactAddress}</span> : null}
        {contactPhone ? <a href={`tel:${contactPhone}`}>कॉल करें ↗</a> : null}
        {contactWhatsApp ? <a href={`https://wa.me/${contactWhatsApp}`} target="_blank" rel="noreferrer">WhatsApp ↗</a> : null}
        {contactEmail ? <a href={`mailto:${contactEmail}`}>संपर्क करें ↗</a> : null}
        {contactMapUrl ? <a href={contactMapUrl} target="_blank" rel="noreferrer">मैप देखें ↗</a> : null}
        {contactPageAvailable ? <Link className="footer-contact-page-link" href="/contact">सभी संपर्क विवरण देखें <span aria-hidden="true">↗</span></Link> : null}
        <small className="copyright">© {new Date().getFullYear()} {config?.hero.title ?? "जैन मंदिर"} · JCP</small>
      </footer>
      <MobileBottomNav config={config} active="home" />
    </main>
    </>
  );
}
