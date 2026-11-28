import Link from "next/link";

import { getPublicPageCopy } from "@/lib/public-page-copy";
import { hasPublicContactDetails, type WebsiteLocale, type WebsiteSiteConfig } from "@/lib/website";

type MobileNavItem = {
  id: string;
  label: string;
  href: string;
  icon: string;
};

interface MobileBottomNavProps {
  config: WebsiteSiteConfig | null;
  active: string;
  locale: WebsiteLocale;
}

function navigationLabel(
  config: WebsiteSiteConfig | null,
  targets: string[],
  fallback: string,
): string {
  return config?.header.navItems.find((item) => targets.includes(item.target))?.label ?? fallback;
}

export function MobileBottomNav({ config, active, locale }: MobileBottomNavProps) {
  const copy = getPublicPageCopy(locale);
  const showEvents = config?.events.enabled ?? true;
  const showDarshan = Boolean(config?.quickInfo?.length);
  const showGallery = config?.gallery.enabled ?? false;
  const showSeva = config?.seva.enabled ?? true;

  const primary: MobileNavItem | undefined = showEvents
    ? { id: "events", label: navigationLabel(config, ["/events", "#events"], copy.navEvents), href: "/events", icon: "▦" }
    : showGallery
      ? { id: "gallery", label: navigationLabel(config, ["/gallery", "#gallery"], copy.navGallery), href: "/gallery", icon: "▧" }
      : showSeva
        ? { id: "seva", label: navigationLabel(config, ["/seva", "#seva"], copy.navSeva), href: "/seva", icon: "✳" }
        : undefined;

  const secondary: MobileNavItem | undefined = active === "gallery" && showGallery && primary?.id !== "gallery"
    ? { id: "gallery", label: navigationLabel(config, ["/gallery", "#gallery"], copy.navGallery), href: "/gallery", icon: "▧" }
    : active === "seva" && showSeva && primary?.id !== "seva"
      ? { id: "seva", label: navigationLabel(config, ["/seva", "#seva"], copy.navSeva), href: "/seva", icon: "✳" }
      : showDarshan
        ? { id: "darshan", label: navigationLabel(config, ["/darshan", "#darshan"], copy.navDarshan), href: "/darshan", icon: "◷" }
        : showGallery && primary?.id !== "gallery"
          ? { id: "gallery", label: navigationLabel(config, ["/gallery", "#gallery"], copy.navGallery), href: "/gallery", icon: "▧" }
          : showSeva && primary?.id !== "seva"
            ? { id: "seva", label: navigationLabel(config, ["/seva", "#seva"], copy.navSeva), href: "/seva", icon: "✳" }
            : undefined;

  const contactHref = hasPublicContactDetails(config?.contact) ? "/contact" : "/#contact";
  const items: MobileNavItem[] = [
    { id: "home", label: navigationLabel(config, ["/"], copy.navHome), href: "/", icon: "⌂" },
    { id: "temple", label: navigationLabel(config, ["#about", "#temple"], copy.navTemple), href: "/#about", icon: "ॐ" },
    ...(primary ? [primary] : []),
    ...(secondary ? [secondary] : []),
    { id: "contact", label: navigationLabel(config, ["#contact", "/contact"], copy.navContact), href: contactHref, icon: "⌖" },
  ].slice(0, 5);

  return (
    <nav className="mobile-bottom-nav" aria-label={copy.navAria}>
      {items.map((item) => (
        <Link
          className="mobile-bottom-nav-item"
          href={item.href}
          key={item.id}
          aria-current={active === item.id ? "page" : undefined}
        >
          <span className="mobile-bottom-nav-icon" aria-hidden="true">{item.icon}</span>
          <span className="mobile-bottom-nav-label">{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}
