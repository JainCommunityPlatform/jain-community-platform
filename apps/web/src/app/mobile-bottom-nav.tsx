import Link from "next/link";

import { hasPublicContactDetails, type WebsiteSiteConfig } from "@/lib/website";

type MobileNavItem = {
  id: string;
  label: string;
  href: string;
  icon: string;
};

interface MobileBottomNavProps {
  config: WebsiteSiteConfig | null;
  active: string;
}

function navigationLabel(
  config: WebsiteSiteConfig | null,
  targets: string[],
  fallback: string,
): string {
  return config?.header.navItems.find((item) => targets.includes(item.target))?.label ?? fallback;
}

export function MobileBottomNav({ config, active }: MobileBottomNavProps) {
  const showEvents = config?.events.enabled ?? true;
  const showDarshan = Boolean(config?.quickInfo?.length);
  const showGallery = config?.gallery.enabled ?? false;
  const showSeva = config?.seva.enabled ?? true;

  const primary: MobileNavItem | undefined = showEvents
    ? { id: "events", label: navigationLabel(config, ["/events", "#events"], "कार्यक्रम"), href: "/events", icon: "▦" }
    : showGallery
      ? { id: "gallery", label: navigationLabel(config, ["/gallery", "#gallery"], "गैलरी"), href: "/gallery", icon: "▧" }
      : showSeva
        ? { id: "seva", label: navigationLabel(config, ["/seva", "#seva"], "सेवा"), href: "/seva", icon: "✳" }
        : undefined;

  const secondary: MobileNavItem | undefined = active === "gallery" && showGallery && primary?.id !== "gallery"
    ? { id: "gallery", label: navigationLabel(config, ["/gallery", "#gallery"], "गैलरी"), href: "/gallery", icon: "▧" }
    : active === "seva" && showSeva && primary?.id !== "seva"
      ? { id: "seva", label: navigationLabel(config, ["/seva", "#seva"], "सेवा"), href: "/seva", icon: "✳" }
      : showDarshan
        ? { id: "darshan", label: navigationLabel(config, ["/darshan", "#darshan"], "दर्शन"), href: "/darshan", icon: "◷" }
        : showGallery && primary?.id !== "gallery"
          ? { id: "gallery", label: navigationLabel(config, ["/gallery", "#gallery"], "गैलरी"), href: "/gallery", icon: "▧" }
          : showSeva && primary?.id !== "seva"
            ? { id: "seva", label: navigationLabel(config, ["/seva", "#seva"], "सेवा"), href: "/seva", icon: "✳" }
            : undefined;

  const contactHref = hasPublicContactDetails(config?.contact) ? "/contact" : "/#contact";
  const items: MobileNavItem[] = [
    { id: "home", label: navigationLabel(config, ["/"], "होम"), href: "/", icon: "⌂" },
    { id: "temple", label: navigationLabel(config, ["#about", "#temple"], "मंदिर"), href: "/#about", icon: "ॐ" },
    ...(primary ? [primary] : []),
    ...(secondary ? [secondary] : []),
    { id: "contact", label: navigationLabel(config, ["#contact", "/contact"], "संपर्क"), href: contactHref, icon: "⌖" },
  ].slice(0, 5);

  return (
    <nav className="mobile-bottom-nav" aria-label="मुख्य मोबाइल नेविगेशन">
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
