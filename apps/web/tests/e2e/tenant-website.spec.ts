import { expect, test } from "@playwright/test";

test("resolves the correct tenant website from each hostname", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Alpha Temple", level: 1 })).toBeVisible();
  await expect(page.getByText("Introduction for Alpha.")).toBeVisible();

  await page.goto("http://tenant-b.localhost:3000/");
  await expect(page.getByRole("heading", { name: "Beta Temple", level: 1 })).toBeVisible();
  await expect(page.getByText("Introduction for Beta.")).toBeVisible();
  await expect(page.getByText("Introduction for Alpha.")).toHaveCount(0);
});


test("renders tenant announcement bar with locale override and hostname isolation", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".announcement")).toHaveText("Alpha tenant announcement");

  await page.locator(".website-language-select").selectOption("mr");
  await expect(page.locator(".announcement")).toHaveText("Alpha Marathi announcement");

  await page.goto("http://tenant-b.localhost:3000/");
  await expect(page.locator(".announcement")).toHaveText("Beta tenant announcement");
});


test("hides disabled module links and redirects disabled hero targets to temple introduction", async ({ page }) => {
  const response = await page.goto("http://tenant-disabled.localhost:3000/");
  expect(response?.status()).toBe(200);

  const navigation = page.getByRole("navigation", { name: "मुख्य नेविगेशन" });
  await expect(navigation.getByRole("link", { name: "Events" })).toHaveCount(0);
  await expect(navigation.getByRole("link", { name: "Seva" })).toHaveCount(0);

  await expect(page.locator(".header-cta")).toHaveAttribute("href", "/contact");
  await expect(page.locator(".header-cta")).toContainText("संपर्क करें");
  await expect(page.locator(".hero-actions .button-primary")).toHaveAttribute("href", "#about");
  await expect(page.locator(".hero-actions .button-quiet")).toHaveCount(0);
  await expect(page.locator('.quick-links a[href="#events"]')).toHaveCount(0);
  await expect(page.locator('.quick-links a[href="#seva"]')).toHaveCount(0);
  await expect(page.locator("#events")).toHaveCount(0);
  await expect(page.locator("#seva")).toHaveCount(0);
  await expect(page.locator("#contact")).toHaveCount(1);
});

test("filters stale navigation targets when optional public modules are unavailable", async ({ page }) => {
  const response = await page.goto("http://tenant-unavailable-links.localhost:3000/");
  expect(response?.status()).toBe(200);

  const navigation = page.getByRole("navigation", { name: "मुख्य नेविगेशन" });
  for (const label of [
    "Temple directory",
    "Temple directory page",
    "Contact page",
    "Campaign section",
    "Campaign page",
    "Darshan page",
  ]) {
    await expect(navigation.getByRole("link", { name: label })).toHaveCount(0);
  }
  await expect(navigation.getByRole("link", { name: "Contact anchor" })).toHaveAttribute("href", "#contact");
  await expect(page.locator(".header-cta")).toHaveCount(0);
  await expect(page.locator("#temples")).toHaveCount(0);

  const contactResponse = await page.request.get("http://tenant-unavailable-links.localhost:3000/contact");
  expect(contactResponse.status()).toBe(404);
  const darshanResponse = await page.request.get("http://tenant-unavailable-links.localhost:3000/darshan");
  expect(darshanResponse.status()).toBe(404);
});

test("keeps event detail routes within the resolved tenant", async ({ page }) => {
  await page.goto("/events");
  await expect(page.getByRole("heading", { name: "Alpha Events", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "प्रकाशित कार्यक्रम", level: 2 })).toBeVisible();
  await page.getByRole("link", { name: "Alpha Annual Event" }).click();
  await expect(page.getByRole("heading", { name: "Alpha Annual Event", level: 1 })).toBeVisible();

  const response = await page.goto("http://tenant-b.localhost:3000/events/alpha-event");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Alpha Annual Event" })).toHaveCount(0);
});

test("shows tenant-scoped active campaigns without exposing payment actions", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Alpha Temple Renovation", level: 3 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Alpha Paused Campaign" })).toHaveCount(0);

  await page.getByRole("link", { name: "सभी अभियान देखें" }).click();
  await expect(page.getByRole("heading", { name: "मंदिर अभियान", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Alpha Temple Renovation", level: 2 })).toBeVisible();
  await expect(page.getByText("Alpha Paused Campaign")).toHaveCount(0);
  await expect(page.getByText(/ऑनलाइन भुगतान/)).toBeVisible();
  await expect(page.getByRole("link", { name: "मंदिर से संपर्क करें" })).toHaveAttribute("href", "/contact");
  await expect(page.locator("form")).toHaveCount(0);
  await expect(page.locator('a[href^="upi:"]')).toHaveCount(0);

  await page.goto("http://tenant-b.localhost:3000/campaigns");
  await expect(page.getByRole("heading", { name: "Beta Annakshetra", level: 2 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Alpha Temple Renovation" })).toHaveCount(0);

  const emptyCampaigns = await page.goto("http://tenant-empty.localhost:3000/campaigns");
  expect(emptyCampaigns?.status()).toBe(404);
});

test("renders tenant-configured darshan details and hides the route without published information", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("link", { name: "सभी जानकारी देखें" })).toHaveAttribute("href", "/darshan");

  const response = await page.goto("/darshan");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "दर्शन एवं मंदिर समय", level: 1 })).toBeVisible();
  await expect(page.getByText("Fixture-only timing")).toBeVisible();

  const mobileNavigation = page.getByRole("navigation", { name: "मुख्य मोबाइल नेविगेशन" });
  const darshanLink = mobileNavigation.getByRole("link", { name: "दर्शन" });
  await expect(darshanLink).toHaveAttribute("href", "/darshan");
  await expect(darshanLink).toHaveAttribute("aria-current", "page");

  const betaDarshan = await page.request.get("http://tenant-b.localhost:3000/darshan");
  expect(betaDarshan.status()).toBe(404);
  const emptyDarshan = await page.request.get("http://tenant-empty.localhost:3000/darshan");
  expect(emptyDarshan.status()).toBe(404);

  await page.goto("http://tenant-empty.localhost:3000/");
  const emptyNavigation = page.getByRole("navigation", { name: "मुख्य मोबाइल नेविगेशन" });
  await expect(emptyNavigation.getByRole("link", { name: "दर्शन" })).toHaveCount(0);
});

test("uses layout-safe Next Image rendering for tenant gallery media", async ({ page }) => {
  await page.goto("/gallery");
  const image = page.locator(".gallery-image-frame img").first();
  await expect(image).toHaveAttribute("data-nimg", "fill");
  await expect(image).toHaveAttribute("loading", "lazy");
  await expect(image).toHaveAttribute("alt", "A photograph from Alpha");
  await expect(page.locator(".gallery-image-frame")).toHaveCSS("aspect-ratio", "4 / 3");
});

test("renders public team profiles with tenant isolation, locale fallback and optional visibility", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Alpha Team", level: 2 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Alpha Trustee", level: 3 })).toBeVisible();
  await expect(page.getByText("Temple trustee")).toBeVisible();
  await expect(page.getByRole("img", { name: "Portrait of Alpha Trustee" })).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "मुख्य नेविगेशन" }).getByRole("link", { name: "Team" }),
  ).toHaveAttribute("href", "#team");

  await page.locator(".website-language-select").selectOption("mr");
  await expect(page.getByRole("heading", { name: "Alpha Marathi Team", level: 2 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Alpha Marathi Trustee", level: 3 })).toBeVisible();

  await page.goto("http://tenant-b.localhost:3000/");
  await expect(page.getByRole("heading", { name: "Beta Team", level: 2 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Beta Coordinator", level: 3 })).toBeVisible();
  await expect(page.getByText("Alpha Trustee")).toHaveCount(0);
  await expect(page.getByText("Alpha Marathi Trustee")).toHaveCount(0);

  await page.goto("http://tenant-empty.localhost:3000/");
  await expect(page.locator("#team")).toHaveCount(0);
  await expect(
    page.getByRole("navigation", { name: "मुख्य नेविगेशन" }).getByRole("link", { name: /Team/ }),
  ).toHaveCount(0);

  await page.goto("http://tenant-unavailable-links.localhost:3000/");
  await expect(
    page.getByRole("navigation", { name: "मुख्य नेविगेशन" }).getByRole("link", { name: "Team page" }),
  ).toHaveCount(0);
});

test("renders tenant-configured gallery and seva routes", async ({ page }) => {
  await page.goto("/gallery");
  await expect(page.getByRole("heading", { name: "Alpha Gallery", level: 1 })).toBeVisible();
  await expect(page.getByRole("img", { name: "A photograph from Alpha" })).toBeVisible();
  await expect(page.getByText("Alpha Photo")).toBeVisible();

  await page.goto("/seva");
  await expect(page.getByRole("heading", { name: "Alpha Seva", level: 1 })).toBeVisible();
  await expect(page.getByText("Volunteer with Alpha")).toBeVisible();
});

test("renders published contact details and accessible mobile navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/contact");

  await expect(page.getByRole("heading", { name: "संपर्क करें", level: 1 })).toBeVisible();
  await expect(page.getByText("Alpha Jinalay Road, Pune")).toBeVisible();

  await expect(page.getByRole("link", { name: /फोन/ })).toHaveAttribute("href", "tel:+911234567890");
  await expect(page.getByRole("link", { name: /WhatsApp/ })).toHaveAttribute(
    "href",
    "https://wa.me/911234567890",
  );
  await expect(page.getByRole("link", { name: /ईमेल/ })).toHaveAttribute(
    "href",
    "mailto:alpha@temple.example",
  );
  await expect(page.getByRole("link", { name: "मानचित्र पर देखें" })).toHaveAttribute(
    "href",
    "https://maps.example.test/alpha",
  );

  const mobileNavigation = page.getByRole("navigation", { name: "मुख्य मोबाइल नेविगेशन" });
  await expect(mobileNavigation).toBeVisible();
  await expect(mobileNavigation.getByRole("link", { name: "संपर्क" })).toHaveAttribute("href", "/contact");
  await expect(mobileNavigation.getByRole("link", { name: "संपर्क" })).toHaveAttribute("aria-current", "page");

  const unconfiguredContact = await page.goto("http://tenant-empty.localhost:3000/contact");
  expect(unconfiguredContact?.status()).toBe(404);
});

test("filters the public temple directory by city", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("navigation", { name: "मुख्य नेविगेशन" }).getByRole("link", { name: "Temple directory page" }),
  ).toHaveAttribute("href", "#temples");
  const search = page.getByRole("searchbox", { name: "मंदिर, शहर या क्षेत्र खोजें" });
  await search.fill("Pune");

  await expect(page.getByRole("heading", { name: "Temple Alpha", level: 3 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Temple Beta", level: 3 })).toHaveCount(0);
  await expect(page.getByText("1 मंदिर मिले")).toBeVisible();
});

test("generates tenant-specific metadata, sitemap and robots routes", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "Alpha Temple");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "http://tenant-a.localhost:3000",
  );

  const alphaSitemap = await page.request.get("http://tenant-a.localhost:3000/sitemap.xml");
  expect(alphaSitemap.ok()).toBeTruthy();
  const alphaXml = await alphaSitemap.text();
  expect(alphaXml).toContain("/events/alpha-event");
  expect(alphaXml).toContain("/contact");
  expect(alphaXml).toContain("/darshan");
  expect(alphaXml).not.toContain("beta-event");

  const betaSitemap = await page.request.get("http://tenant-b.localhost:3000/sitemap.xml");
  expect(betaSitemap.ok()).toBeTruthy();
  const betaXml = await betaSitemap.text();
  expect(betaXml).toContain("/events/beta-event");
  expect(betaXml).toContain("/contact");
  expect(betaXml).not.toContain("/darshan");
  expect(betaXml).not.toContain("alpha-event");

  const emptySitemap = await page.request.get("http://tenant-empty.localhost:3000/sitemap.xml");
  expect(emptySitemap.ok()).toBeTruthy();
  const emptyXml = await emptySitemap.text();
  expect(emptyXml).not.toContain("/contact");
  expect(emptyXml).not.toContain("/darshan");

  const robots = await page.request.get("http://tenant-a.localhost:3000/robots.txt");
  expect(robots.ok()).toBeTruthy();
  expect(await robots.text()).toContain("http://tenant-a.localhost:3000/sitemap.xml");
});

test("uses a tenant-safe recovery link only for a resolved tenant", async ({ page }) => {
  const tenantMissingRoute = await page.goto("http://tenant-a.localhost:3000/not-published");
  expect(tenantMissingRoute?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "यह पृष्ठ उपलब्ध नहीं है" })).toBeVisible();
  await expect(page.getByRole("link", { name: /मुख्य पृष्ठ पर लौटें/ })).toHaveAttribute("href", "/");

  const unknownHostResponse = await page.goto("http://unknown.localhost:3000/");
  expect(unknownHostResponse?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "यह पृष्ठ उपलब्ध नहीं है" })).toBeVisible();
  await expect(page.getByRole("link", { name: /मुख्य पृष्ठ पर लौटें/ })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Alpha Temple" })).toHaveCount(0);

  const mismatchedResponse = await page.goto("http://mismatch.localhost:3000/");
  expect(mismatchedResponse?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "यह पृष्ठ उपलब्ध नहीं है" })).toBeVisible();
  await expect(page.getByRole("link", { name: /मुख्य पृष्ठ पर लौटें/ })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Alpha Temple" })).toHaveCount(0);
});


test("rejects backslash-based external paths in tenant navigation and content actions", async ({ page }) => {
  await page.goto("http://tenant-invalid.localhost:3000/");

  await expect(page.locator(".hero-actions .button-primary")).toHaveAttribute("href", "#about");
  await expect(
    page.getByRole("navigation", { name: "मुख्य नेविगेशन" }).getByRole("link", { name: "Unsafe path" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("navigation", { name: "मुख्य नेविगेशन" }).getByRole("link", { name: "Credential URL" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("navigation", { name: "मुख्य नेविगेशन" }).getByRole("link", { name: "Control character URL" }),
  ).toHaveCount(0);
  await expect(page.locator(".quick-info-grid a.quick-info-card")).toHaveCount(0);

  await page.goto("http://tenant-invalid.localhost:3000/events/invalid-event");
  await expect(page.locator(".event-detail-actions a.button-primary")).toHaveCount(0);

  await page.goto("http://tenant-invalid.localhost:3000/darshan");
  await expect(page.locator(".quick-info-grid a.quick-info-card")).toHaveCount(0);
});

test("filters invalid contact actions on the seva page", async ({ page }) => {
  await page.goto("http://tenant-invalid.localhost:3000/seva");

  const actions = page.locator(".seva-page-contact-actions");
  await expect(actions.locator('a[href^="tel:"]')).toHaveCount(0);
  await expect(actions.locator('a[href^="https://wa.me/"]')).toHaveCount(0);
  await expect(page.locator(".seva-page-card")).toHaveAttribute("href", "/#contact");
  await expect(actions.locator('a[href^="mailto:"]')).toHaveCount(0);
  await expect(actions.locator('a[href^="javascript:"]')).toHaveCount(0);
  await expect(actions.getByRole("link", { name: /संपर्क विवरण/ })).toHaveAttribute("href", "/#contact");
});


test("provides a keyboard skip link on every public route", async ({ page }) => {
  const routes = ["/", "/events", "/events/alpha-event", "/gallery", "/seva", "/contact"];

  for (const route of routes) {
    await page.goto(route);
    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "मुख्य सामग्री पर जाएँ" });
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toHaveAttribute("href", "#main-content");
  }

  await page.keyboard.press("Enter");
  await expect(page.locator("#main-content")).toBeFocused();
});


test("selects only tenant-enabled locales and renders reviewed localized content", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  const selector = page.getByRole("combobox", { name: "Website language" });
  await expect(selector).toBeVisible();
  await expect(selector.locator("option")).toHaveCount(4);
  await expect(selector.locator('option[value="gu"]')).toHaveCount(1);

  await selector.selectOption("mr");
  await expect(page.locator("html")).toHaveAttribute("lang", "mr");
  await expect(page.getByRole("heading", { name: "Alpha Temple Marathi", level: 1 })).toBeVisible();
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    "content",
    "Alpha Temple Marathi",
  );
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute("content", "mr_IN");
  await expect(page.getByText("Alpha's reviewed Marathi introduction.")).toBeVisible();
  await expect(page.getByText("Alpha base subtitle")).toBeVisible();

  await page.goto("/events");
  await expect(page.getByRole("heading", { name: "Alpha Marathi Events", level: 1 })).toBeVisible();
  await page.getByRole("link", { name: "Alpha Marathi Event" }).click();
  await expect(page.getByRole("heading", { name: "Alpha Marathi Event", level: 1 })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "mr");

  await page.goto("/gallery");
  await expect(page.getByRole("heading", { name: "Alpha Marathi Gallery", level: 1 })).toBeVisible();
  await expect(page.getByRole("img", { name: "Alpha temple photograph in Marathi" })).toBeVisible();

  await page.goto("/seva");
  await expect(page.getByRole("heading", { name: "Alpha Marathi Seva", level: 1 })).toBeVisible();
  await expect(page.getByText("Alpha Marathi Service")).toBeVisible();

  const alphaCookies = await page.context().cookies("http://tenant-a.localhost:3000/");
  expect(alphaCookies.find((cookie) => cookie.name === "jcp_locale")?.value).toBe("mr");

  // The selector writes a host-only cookie: another tenant keeps its own locale.
  await page.goto("http://tenant-b.localhost:3000/");
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(page.getByRole("heading", { name: "Beta Temple", level: 1 })).toBeVisible();

  // A tampered or no-longer-enabled locale is rejected by the server.
  await page.context().addCookies([{
    name: "jcp_locale",
    value: "es",
    url: "http://tenant-a.localhost:3000",
    sameSite: "Lax",
  }]);
  await page.goto("http://tenant-a.localhost:3000/");
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(page.getByRole("heading", { name: "Alpha Temple", level: 1 })).toBeVisible();
});

test("falls back to base tenant copy for enabled locales without translations", async ({ page }) => {
  await page.goto("/");
  const selector = page.getByRole("combobox", { name: "Website language" });

  await selector.selectOption("en");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute("content", "en_IN");
  await expect(page.getByRole("heading", { name: "Alpha Temple", level: 1 })).toBeVisible();
  await expect(page.getByText("Introduction for Alpha.")).toBeVisible();

  await selector.selectOption("gu");
  await expect(page.locator("html")).toHaveAttribute("lang", "gu");
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute("content", "gu_IN");
  await expect(page.getByRole("heading", { name: "Alpha Temple", level: 1 })).toBeVisible();
  await expect(page.getByText("Introduction for Alpha.")).toBeVisible();
});

test("rejects a locale preference that is not enabled for the current tenant", async ({ page }) => {
  await page.context().addCookies([{
    name: "jcp_locale",
    value: "mr",
    url: "http://tenant-b.localhost:3000",
    sameSite: "Lax",
  }]);

  await page.goto("http://tenant-b.localhost:3000/");
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(page.getByRole("heading", { name: "Beta Temple", level: 1 })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Website language" })).toHaveCount(0);
});

test("ignores client-supplied x-forwarded-host for tenant content and canonical URLs", async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-host": "tenant-b.localhost" });
  const response = await page.goto("http://tenant-a.localhost:3000/");

  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Alpha Temple", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Beta Temple", level: 1 })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Alpha Temple Renovation", level: 3 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Beta Annakshetra" })).toHaveCount(0);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "http://tenant-a.localhost:3000",
  );

  const sitemap = await page.request.get("http://tenant-a.localhost:3000/sitemap.xml", {
    headers: { "x-forwarded-host": "tenant-b.localhost" },
  });
  expect(sitemap.ok()).toBeTruthy();
  const xml = await sitemap.text();
  expect(xml).toContain("/events/alpha-event");
  expect(xml).not.toContain("beta-event");

  const robots = await page.request.get("http://tenant-a.localhost:3000/robots.txt", {
    headers: { "x-forwarded-host": "tenant-b.localhost" },
  });
  expect(robots.ok()).toBeTruthy();
  expect(await robots.text()).toContain("http://tenant-a.localhost:3000/sitemap.xml");
});

test("keeps every public route within the viewport across phone, tablet and desktop widths", async ({ page }) => {
  const routes = ["/", "/events", "/events/alpha-event", "/gallery", "/seva", "/contact"];
  const widths = [320, 390, 768, 1024, 1440];

  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      const response = await page.goto(route);
      expect(response?.status(), route + " at " + width + "px").toBe(200);

      const hasHorizontalOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(hasHorizontalOverflow, route + " horizontally overflows at " + width + "px").toBe(false);

      const mobileNavigation = page.locator(".mobile-bottom-nav");
      if (width <= 680) {
        await expect(mobileNavigation, route + " mobile navigation at " + width + "px").toBeVisible();
      } else {
        await expect(mobileNavigation, route + " desktop navigation at " + width + "px").toBeHidden();
      }
    }
  }

  for (const [width, expectedVisible] of [[680, true], [681, false]]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const mobileNavigation = page.locator(".mobile-bottom-nav");
    if (expectedVisible) {
      await expect(mobileNavigation).toBeVisible();
    } else {
      await expect(mobileNavigation).toBeHidden();
    }
  }
});

test("audits baseline semantic accessibility across public routes", async ({ page }) => {
  const routes = ["/", "/events", "/events/alpha-event", "/gallery", "/seva", "/contact"];

  for (const route of routes) {
    const response = await page.goto(route);
    expect(response?.status(), route).toBe(200);

    const issues = await page.evaluate(() => {
      const findings: string[] = [];
      const mainLandmarks = document.querySelectorAll("main");
      if (mainLandmarks.length !== 1) findings.push("expected exactly one main landmark");

      const main = mainLandmarks[0];
      if (main?.querySelectorAll("h1").length !== 1) findings.push("expected exactly one primary heading");

      if (!document.documentElement.getAttribute("lang")?.trim()) {
        findings.push("document language is missing");
      }

      const accessibleName = (element: Element): string => {
        const labelledBy = element.getAttribute("aria-labelledby")
          ?.split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent?.trim() ?? "")
          .join(" ");
        const imageAlt = Array.from(element.querySelectorAll("img[alt]"))
          .map((image) => image.getAttribute("alt") ?? "")
          .join(" ");
        return [
          element.getAttribute("aria-label") ?? "",
          labelledBy ?? "",
          element.getAttribute("title") ?? "",
          element.textContent ?? "",
          imageAlt,
        ].join(" ").trim();
      };

      for (const image of Array.from(document.images)) {
        if (!image.hasAttribute("alt")) findings.push("image is missing an alt attribute");
      }

      for (const link of Array.from(document.querySelectorAll("a[href]"))) {
        if (!accessibleName(link)) findings.push("link has no accessible name");
      }

      for (const button of Array.from(document.querySelectorAll("button"))) {
        if (!accessibleName(button)) findings.push("button has no accessible name");
      }

      for (const navigation of Array.from(document.querySelectorAll("nav"))) {
        if (!accessibleName(navigation)) findings.push("navigation landmark has no accessible name");
      }

      for (const control of Array.from(document.querySelectorAll(
        'input:not([type="hidden"]), select, textarea',
      ))) {
        const labels = "labels" in control ? (control as HTMLInputElement).labels : null;
        if (!labels?.length && !accessibleName(control)) {
          findings.push("form control has no accessible name");
        }
      }

      const ids = Array.from(document.querySelectorAll("[id]"))
        .map((element) => element.id);
      if (new Set(ids).size !== ids.length) findings.push("duplicate element IDs found");

      let previousHeadingLevel = 0;
      for (const heading of Array.from(document.querySelectorAll("h1, h2, h3, h4, h5, h6"))) {
        const level = Number(heading.tagName.slice(1));
        if (previousHeadingLevel && level > previousHeadingLevel + 1) {
          findings.push("heading levels skip from h" + previousHeadingLevel + " to h" + level);
        }
        previousHeadingLevel = level;
      }

      return findings;
    });

    expect(issues, route + " semantic accessibility findings").toEqual([]);
  }
});
