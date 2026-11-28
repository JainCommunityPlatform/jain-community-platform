import { createServer } from "node:http";

const tenantHosts = new Map([
  ["tenant-a.localhost", "tenant-alpha"],
  ["tenant-b.localhost", "tenant-beta"],
  ["mismatch.localhost", "tenant-mismatch"],
  ["tenant-empty.localhost", "tenant-empty"],
  ["tenant-invalid.localhost", "tenant-invalid"],
  ["tenant-disabled.localhost", "tenant-disabled"],
  ["tenant-unavailable-links.localhost", "tenant-unavailable-links"],
]);

function createSiteConfig(tenantId, name, slug, includeContact = true) {
  return {
    tenantId,
    version: 1,
    theme: {
      primary: "#8b3f24",
      secondary: "#426b50",
      background: "#fbf7ef",
      surface: "#fffdf8",
      accent: "#c79b45",
    },
    header: {
      navItems: [
        { label: "About", target: "#about" },
        { label: "Events", target: "/events" },
        { label: "Gallery", target: "/gallery" },
        { label: "Seva", target: "/seva" },
      ],
      languages: ["hi"],
    },
    hero: {
      title: `${name} Temple`,
      description: `Public website for ${name}.`,
      ctaLabel: "About this temple",
      ctaTarget: "#about",
    },
    quickInfo: [],
    about: {
      title: `${name} About`,
      body: `Introduction for ${name}.`,
    },
    templeDirectory: {
      enabled: true,
      title: "Find a temple",
      subtitle: "Search public temple listings.",
      showSearch: true,
      limit: 10,
    },
    events: {
      enabled: true,
      title: `${name} Events`,
      items: [{
        id: `${slug}-event`,
        title: `${name} Annual Event`,
        dateLabel: "15 December",
        description: `Event details for ${name}.`,
      }],
    },
    gallery: {
      enabled: true,
      title: `${name} Gallery`,
      items: [{
        id: `${slug}-photo`,
        title: `${name} Photo`,
        imageUrl: `https://images.example.test/${slug}.jpg`,
        alt: `A photograph from ${name}`,
      }],
    },
    seva: {
      enabled: true,
      title: `${name} Seva`,
      items: [{
        id: `${slug}-seva`,
        icon: "self_improvement",
        label: `Volunteer with ${name}`,
        subtitle: `Service opportunities at ${name}.`,
        target: "/#contact",
      }],
    },
    team: {
      enabled: false,
      title: `${name} Team`,
      items: [],
    },
    contact: includeContact ? {
      address: `${name} Jinalay Road, Pune`,
      phone: "+91 (1234) 567890",
      whatsapp: "+91-1234-567890",
      email: `${slug}@temple.example`,
      mapUrl: `https://maps.example.test/${slug}`,
    } : {},
    footer: {
      tagline: `Serving the ${name} community.`,
    },
  };
}

const invalidContactSite = createSiteConfig("tenant-invalid", "Invalid Contact", "invalid");
invalidContactSite.contact = {
  address: 12345,
  phone: "call 1234567890",
  whatsapp: "abc911234567890",
  email: "not-an-email",
  mapUrl: 12345,
};
const unsafeTenantPath = "/\\attacker.example/path";
invalidContactSite.hero.ctaTarget = unsafeTenantPath;
invalidContactSite.header.navItems.push({ label: "Unsafe path", target: unsafeTenantPath });
invalidContactSite.header.navItems.push({
  label: "Credential URL",
  target: "https://user:pass@attacker.example/path",
});
invalidContactSite.header.navItems.push({
  label: "Control character URL",
  target: "/events/\r\n//attacker.example",
});
invalidContactSite.events.items[0].ctaUrl = unsafeTenantPath;
invalidContactSite.seva.items[0].target = unsafeTenantPath;
invalidContactSite.quickInfo = [{
  type: "program",
  title: "Fixture action",
  value: "Fixture-only content",
  actionUrl: unsafeTenantPath,
}];

const alphaSite = createSiteConfig("tenant-alpha", "Alpha", "alpha");
alphaSite.header.navItems.push({ label: "Temple directory page", target: "/temples" });
alphaSite.header.languages = ["hi", "mr", "en", "gu"];
alphaSite.team = {
  enabled: true,
  title: "Alpha Team",
  items: [{
    id: "alpha-member",
    name: "Alpha Trustee",
    role: "Temple trustee",
    bio: "Public profile for Alpha Temple.",
    imageUrl: "https://images.example.test/alpha-member.jpg",
    imageAlt: "Portrait of Alpha Trustee",
  }],
};
alphaSite.header.navItems.push({ label: "Team", target: "#team" });
alphaSite.quickInfo = [
  {
    type: "timings",
    title: "Fixture Darshan Slot",
    value: "Fixture-only timing",
    secondary: "Mock data only; not a real temple schedule.",
  },
  {
    type: "program",
    title: "Fixture Program",
    value: "Fixture-only program",
  },
];
alphaSite.hero.subtitle = "Alpha base subtitle";
alphaSite.hero.eyebrow = "Alpha tenant announcement";
alphaSite.localizedContent = {
  mr: {
    header: {
      navItems: {
        "#about": "मंदिर परिचय",
        "/events": "कार्यक्रम",
      },
    },
    hero: {
      title: "Alpha Temple Marathi",
      eyebrow: "Alpha Marathi announcement",
      description: "Alpha temple introduction in Marathi.",
    },
    about: {
      title: "Alpha Marathi About",
      body: "Alpha's reviewed Marathi introduction.",
    },
    events: {
      title: "Alpha Marathi Events",
      items: {
        "alpha-event": {
          title: "Alpha Marathi Event",
          description: "Reviewed Marathi event details.",
        },
      },
    },
    gallery: {
      title: "Alpha Marathi Gallery",
      items: {
        "alpha-photo": {
          title: "Alpha Marathi Photo",
          alt: "Alpha temple photograph in Marathi",
        },
      },
    },
    seva: {
      title: "Alpha Marathi Seva",
      items: {
        "alpha-seva": {
          label: "Alpha Marathi Service",
          subtitle: "Reviewed Marathi service details.",
        },
      },
    },
    team: {
      title: "Alpha Marathi Team",
      items: {
        "alpha-member": {
          name: "Alpha Marathi Trustee",
          role: "विश्वस्त",
          bio: "मराठीतील परीक्षण केलेला परिचय.",
        },
      },
    },
    footer: {
      tagline: "Alpha community in Marathi.",
    },
  },
};

const betaSite = createSiteConfig("tenant-beta", "Beta", "beta");
betaSite.hero.eyebrow = "Beta tenant announcement";
betaSite.team = {
  enabled: true,
  title: "Beta Team",
  items: [{ id: "beta-member", name: "Beta Coordinator", role: "Coordinator" }],
};
betaSite.header.navItems.push({ label: "Team", target: "#team" });

const emptySite = createSiteConfig("tenant-empty", "Empty", "empty", false);
delete emptySite.quickInfo;

const disabledModulesSite = createSiteConfig("tenant-disabled", "Disabled Modules", "disabled");
disabledModulesSite.events.enabled = false;
disabledModulesSite.seva.enabled = false;
disabledModulesSite.hero.ctaTarget = "#events";

const unavailableLinksSite = createSiteConfig("tenant-unavailable-links", "Unavailable Links", "unavailable", false);
unavailableLinksSite.templeDirectory.enabled = false;
unavailableLinksSite.seva.enabled = false;
unavailableLinksSite.quickInfo = [];
unavailableLinksSite.header.navItems.push(
  { label: "Temple directory", target: "#temples" },
  { label: "Temple directory page", target: "/temples" },
  { label: "Contact page", target: "/contact" },
  { label: "Campaign section", target: "#campaigns" },
  { label: "Campaign page", target: "/campaigns" },
  { label: "Darshan page", target: "/darshan" },
  { label: "Team page", target: "/team" },
  { label: "Contact anchor", target: "#contact" },
);

const sites = new Map([
  ["tenant-alpha", alphaSite],
  ["tenant-beta", betaSite],
  ["tenant-empty", emptySite],
  ["tenant-invalid", invalidContactSite],
  ["tenant-disabled", disabledModulesSite],
  ["tenant-unavailable-links", unavailableLinksSite],
]);

const publicCampaigns = new Map([
  ["tenant-alpha", [
    {
      id: "alpha-renovation",
      name: "Alpha Temple Renovation",
      description: "Support the published renovation campaign.",
      targetAmountPaise: 150000000,
      currency: "INR",
      status: "ACTIVE",
      createdAt: "2026-11-01T00:00:00.000Z",
    },
    {
      id: "alpha-paused",
      name: "Alpha Paused Campaign",
      description: "This campaign is not active.",
      targetAmountPaise: 25000000,
      currency: "INR",
      status: "PAUSED",
      createdAt: "2026-10-01T00:00:00.000Z",
    },
  ]],
  ["tenant-beta", [
    {
      id: "beta-annakshetra",
      name: "Beta Annakshetra",
      description: "Published community meal campaign.",
      targetAmountPaise: 75000000,
      currency: "INR",
      status: "ACTIVE",
      createdAt: "2026-11-02T00:00:00.000Z",
    },
  ]],
  ["tenant-empty", []],
  ["tenant-invalid", []],
  ["tenant-disabled", []],
  ["tenant-unavailable-links", []],
]);

const publicTemples = [
  {
    id: "tenant-alpha",
    slug: "alpha",
    name: "Temple Alpha",
    hostname: "tenant-a.localhost",
    city: "Pune",
    state: "Maharashtra",
  },
  {
    id: "tenant-beta",
    slug: "beta",
    name: "Temple Beta",
    hostname: "tenant-b.localhost",
    city: "Jaipur",
    state: "Rajasthan",
  },
];

function sendJson(response, status, payload) {
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  response.end(JSON.stringify(payload));
}

const server = createServer((request, response) => {
  const url = new URL(request.url ?? "/", "http://127.0.0.1");

  if (request.method !== "GET") {
    sendJson(response, 405, { message: "Method not allowed" });
    return;
  }

  if (url.pathname === "/health") {
    sendJson(response, 200, { ok: true });
    return;
  }

  // Mirror the NestJS global API prefix so browser tests use the same base URL
  // contract as the Cloudflare Worker runtime.
  const apiPath = url.pathname.startsWith("/api/") ? url.pathname.slice(4) : "";

  if (apiPath === "/tenant/resolve") {
    const hostname = (url.searchParams.get("hostname") ?? "").toLowerCase();
    const tenantId = tenantHosts.get(hostname);
    if (!tenantId) {
      sendJson(response, 404, { message: "Tenant not found" });
      return;
    }
    sendJson(response, 200, { id: tenantId });
    return;
  }

  if (apiPath === "/website/site") {
    const hostname = url.searchParams.get("hostname")?.toLowerCase();
    const tenantId = hostname ? tenantHosts.get(hostname) : undefined;
    if (!tenantId) {
      sendJson(response, 404, { message: "Tenant website not found" });
      return;
    }

    // Deliberately return a mismatched tenant for this fixture to verify fail-closed behavior.
    if (tenantId === "tenant-mismatch") {
      sendJson(response, 200, sites.get("tenant-alpha"));
      return;
    }

    const config = sites.get(tenantId);
    if (!config) {
      sendJson(response, 404, { message: "Website not found" });
      return;
    }
    sendJson(response, 200, config);
    return;
  }

  if (apiPath === "/directory/temples") {
    sendJson(response, 200, publicTemples);
    return;
  }

  if (apiPath === "/giving/campaigns") {
    const hostname = url.searchParams.get("hostname")?.toLowerCase();
    const tenantId = hostname ? tenantHosts.get(hostname) : undefined;
    if (!tenantId) {
      sendJson(response, 404, { message: "Tenant campaigns not found" });
      return;
    }
    sendJson(response, 200, publicCampaigns.get(tenantId) ?? []);
    return;
  }

  sendJson(response, 404, { message: "Not found" });
});

const port = Number(process.env.MOCK_API_PORT ?? 4318);
server.listen(port, "127.0.0.1");
