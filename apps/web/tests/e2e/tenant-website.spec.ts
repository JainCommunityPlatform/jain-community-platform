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

test("keeps event detail routes within the resolved tenant", async ({ page }) => {
  await page.goto("/events");
  await expect(page.getByRole("heading", { name: "Alpha Events", level: 1 })).toBeVisible();
  await page.getByRole("link", { name: "Alpha Annual Event" }).click();
  await expect(page.getByRole("heading", { name: "Alpha Annual Event", level: 1 })).toBeVisible();

  const response = await page.goto("http://tenant-b.localhost:3000/events/alpha-event");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Alpha Annual Event" })).toHaveCount(0);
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

test("filters the public temple directory by city", async ({ page }) => {
  await page.goto("/");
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
    "http://tenant-a.localhost:3000/",
  );

  const alphaSitemap = await page.request.get("http://tenant-a.localhost:3000/sitemap.xml");
  expect(alphaSitemap.ok()).toBeTruthy();
  const alphaXml = await alphaSitemap.text();
  expect(alphaXml).toContain("/events/alpha-event");
  expect(alphaXml).not.toContain("beta-event");

  const betaSitemap = await page.request.get("http://tenant-b.localhost:3000/sitemap.xml");
  expect(betaSitemap.ok()).toBeTruthy();
  const betaXml = await betaSitemap.text();
  expect(betaXml).toContain("/events/beta-event");
  expect(betaXml).not.toContain("alpha-event");

  const robots = await page.request.get("http://tenant-a.localhost:3000/robots.txt");
  expect(robots.ok()).toBeTruthy();
  expect(await robots.text()).toContain("http://tenant-a.localhost:3000/sitemap.xml");
});

test("fails closed for unknown hosts and mismatched tenant configuration", async ({ page }) => {
  const unknownHostResponse = await page.goto("http://unknown.localhost:3000/");
  expect(unknownHostResponse?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Alpha Temple" })).toHaveCount(0);

  const mismatchedResponse = await page.goto("http://mismatch.localhost:3000/");
  expect(mismatchedResponse?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Alpha Temple" })).toHaveCount(0);
});
