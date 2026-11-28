import { expect, test } from "@playwright/test";

test("sends baseline security headers on tenant pages and discovery routes", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);

  const expected = {
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
    "permissions-policy": "camera=(), microphone=(), geolocation=()",
    "x-permitted-cross-domain-policies": "none",
  };

  for (const [name, value] of Object.entries(expected)) {
    expect(response?.headers()[name], name).toBe(value);
  }

  const sitemap = await page.request.get("http://tenant-a.localhost:3000/sitemap.xml");
  expect(sitemap.ok()).toBeTruthy();
  for (const [name, value] of Object.entries(expected)) {
    expect(sitemap.headers()[name], "sitemap " + name).toBe(value);
  }

  const robots = await page.request.get("http://tenant-a.localhost:3000/robots.txt");
  expect(robots.ok()).toBeTruthy();
  for (const [name, value] of Object.entries(expected)) {
    expect(robots.headers()[name], "robots " + name).toBe(value);
  }
});
