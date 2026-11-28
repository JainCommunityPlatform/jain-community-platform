export interface WebsiteNavItem {
  label: string;
  target: string;
}

export interface WebsiteQuickInfo {
  type: 'today' | 'timings' | 'program' | 'location';
  title: string;
  value: string;
  secondary?: string;
  actionUrl?: string;
}

export interface WebsiteEventCard {
  id: string;
  badge?: string;
  title: string;
  dateLabel?: string;
  description?: string;
  imageUrl?: string;
  ctaLabel?: string;
  ctaUrl?: string;
}

export interface WebsiteGalleryItem {
  id: string;
  title?: string;
  imageUrl: string;
  alt?: string;
}

export interface WebsiteSevaItem {
  id: string;
  icon: string;
  label: string;
  subtitle?: string;
  target?: string;
}

/** Public profile fields only; tenant access memberships are never exposed here. */
export interface WebsiteTeamMember {
  id: string;
  name: string;
  role: string;
  bio?: string;
  imageUrl?: string;
  imageAlt?: string;
}

export interface WebsiteTeamSection {
  enabled: boolean;
  title: string;
  items: WebsiteTeamMember[];
}

export interface WebsiteSiteConfig {
  tenantId: string;
  version: number;
  theme: {
    primary: string;
    secondary: string;
    background: string;
    surface: string;
    accent: string;
  };
  header: {
    logoUrl?: string;
    navItems: WebsiteNavItem[];
    languages: string[];
  };
  hero: {
    eyebrow?: string;
    title: string;
    subtitle?: string;
    description?: string;
    imageUrl?: string;
    ctaLabel?: string;
    ctaTarget?: string;
  };
  quickInfo: WebsiteQuickInfo[];
  about: {
    title: string;
    body: string;
    imageUrl?: string;
    ctaLabel?: string;
    ctaTarget?: string;
  };
  templeDirectory: {
    enabled: boolean;
    title: string;
    subtitle?: string;
    showSearch: boolean;
    limit: number;
  };
  events: {
    enabled: boolean;
    title: string;
    items: WebsiteEventCard[];
  };
  gallery: {
    enabled: boolean;
    title: string;
    items: WebsiteGalleryItem[];
  };
  seva: {
    enabled: boolean;
    title: string;
    items: WebsiteSevaItem[];
  };
  team: WebsiteTeamSection;
  contact: {
    address?: string;
    phone?: string;
    whatsapp?: string;
    email?: string;
    mapUrl?: string;
  };
  footer: {
    tagline?: string;
  };
  localizedContent?: WebsiteLocalizedContentMap;
}

export type WebsiteLocale = 'hi' | 'mr' | 'en' | 'gu';

/**
 * Optional tenant-authored translations. Item overrides are keyed by the
 * stable item ID so locale updates never depend on array order.
 */
export interface WebsiteLocalizedContent {
  header?: { navItems?: Record<string, string> };
  hero?: Partial<Pick<WebsiteSiteConfig['hero'], 'eyebrow' | 'title' | 'subtitle' | 'description' | 'ctaLabel'>>;
  about?: Partial<Pick<WebsiteSiteConfig['about'], 'title' | 'body' | 'ctaLabel'>>;
  templeDirectory?: Partial<Pick<WebsiteSiteConfig['templeDirectory'], 'title' | 'subtitle'>>;
  events?: {
    title?: string;
    items?: Record<string, Partial<Pick<WebsiteEventCard, 'badge' | 'title' | 'dateLabel' | 'description' | 'ctaLabel'>>>;
  };
  gallery?: {
    title?: string;
    items?: Record<string, Partial<Pick<WebsiteGalleryItem, 'title' | 'alt'>>>;
  };
  seva?: {
    title?: string;
    items?: Record<string, Partial<Pick<WebsiteSevaItem, 'label' | 'subtitle'>>>;
  };
  team?: {
    title?: string;
    items?: Record<string, Partial<Pick<WebsiteTeamMember, 'name' | 'role' | 'bio' | 'imageAlt'>>>;
  };
  footer?: { tagline?: string };
}

export type WebsiteLocalizedContentMap = Partial<Record<WebsiteLocale, WebsiteLocalizedContent>>;

export function defaultWebsiteConfig(tenantId: string, name: string): WebsiteSiteConfig {
  return {
    tenantId,
    version: 1,
    theme: {
      primary: '#F57C00',
      secondary: '#8B2E1B',
      background: '#FFF4DE',
      surface: '#FFFDF8',
      accent: '#E65100',
    },
    header: {
      navItems: [
        { label: 'Home', target: '/' },
        { label: 'मंदिर', target: '#about' },
        { label: 'कार्यक्रम', target: '#events' },
        { label: 'गैलरी', target: '/gallery' },
        { label: 'सेवा', target: '#seva' },
        { label: 'संपर्क', target: '#contact' },
      ],
      languages: ['हिन्दी', 'मराठी', 'English'],
    },
    hero: {
      eyebrow: '॥ जय जिनेन्द्र ॥',
      title: name,
      subtitle: 'शांति, श्रद्धा और सेवा का संगम',
      description: 'अपने मंदिर की जानकारी, दर्शन, कार्यक्रम और सेवा एक ही स्थान पर पाएं।',
      ctaLabel: 'मंदिर के बारे में',
      ctaTarget: '#about',
    },
    // Tenant-specific timings, announcements and location details must be published by an administrator.
    quickInfo: [],
    about: {
      title: 'मंदिर परिचय',
      body: 'मंदिर के इतिहास, आराध्य देव और समुदाय के बारे में जानकारी यहां प्रकाशित करें।',
      ctaLabel: 'मंदिर के बारे में',
      ctaTarget: '#about',
    },
    templeDirectory: {
      enabled: true,
      title: 'मंदिर खोजें',
      subtitle: 'अपने आसपास के जैन मंदिर खोजें और उनकी जानकारी देखें।',
      showSearch: true,
      limit: 6,
    },
    events: {
      enabled: true,
      title: 'चालू एवं आगामी कार्यक्रम',
      items: [],
    },
    gallery: {
      enabled: true,
      title: 'हमारे मंदिर की एक झलक',
      items: [],
    },
    seva: {
      enabled: true,
      title: 'सेवा में सहभागी बनें',
      // Do not imply a temple offers a specific service until it is configured and verified.
      items: [],
    },
    // Public team profiles are opt-in and remain empty until approved by the tenant.
    team: {
      enabled: false,
      title: 'मंदिर की टीम',
      items: [],
    },
    contact: {},
    footer: {
      tagline: 'Warm, devotional and rich in Jain heritage.',
    },
  };
}
