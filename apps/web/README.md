# JCP Public Website

Standalone public-facing website for tenant domains such as `badebabakharadi.com`.

## Stack

- Next.js App Router + TypeScript + React
- Independent app in `apps/web`; this is **not Flutter Web**
- Uses the JCP API for tenant-resolved website content
- Cloudflare Workers deployment through the OpenNext adapter

The landing page resolves the incoming hostname through the JCP tenant resolver, then loads the matching tenant website configuration. It fails closed when API resolution fails so a different tenant's content is not shown.

## Local development

From this directory:

```bash
npm install
npm run dev
npm run lint
npm run build
```

## Response security headers

The public website sends `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, a restrictive `Permissions-Policy` for camera/microphone/geolocation, and `X-Permitted-Cross-Domain-Policies: none` on tenant pages and discovery routes. HSTS and framing restrictions remain edge/product-policy decisions and are not enabled by this app until the custom-domain HTTPS and embedding requirements are confirmed.

## Browser smoke tests

The Playwright suite runs the production Next.js server against a deterministic local JCP API fixture. It does not require a live Firebase project, tenant records or production API credentials.

From this directory, after building the app:

```bash
npx playwright install chromium
npm run test:e2e
```

The tests cover hostname-based tenant isolation, fail-closed behavior for unknown or mismatched tenants, event details, gallery and seva routes, directory search, and tenant-specific metadata/sitemap/robots output.

## Tenant runtime preflight

Before a tenant hostname is attached to the Worker, run the read-only API preflight with the same server-side API base URL configured for the Worker:

```bash
JCP_API_BASE_URL="https://<your-jcp-api-host>/api" \
JCP_TENANT_HOSTNAME="badebabakharadi.com" \
npm run preflight:tenant
```

Optionally set `JCP_EXPECTED_TENANT_ID` when the expected tenant ID is known. The command verifies that the API resolves the hostname as an active, DNS-verified tenant and that the public website configuration returned for that tenant has the same tenant ID and a non-empty hero title. It prints no API response body or credentials.

The preflight is read-only: it does not create or update tenant records, change DNS, publish content or deploy the Worker. HTTP API URLs are accepted only for localhost development; remote API endpoints must use HTTPS. Its deterministic tests run in CI with `npm run test:preflight`.

## Cloudflare development and deployment

The app is configured for Cloudflare Workers using `@opennextjs/cloudflare`. OpenNext adapts the existing Next.js application for the Workers runtime; do not use a static export because tenant resolution depends on the incoming request hostname and server-side API calls.

```bash
npm install
npm run preview
npm run deploy
```

Before deploying, configure `JCP_API_BASE_URL` as a Worker runtime variable/secret in Cloudflare:

- `JCP_API_BASE_URL`: server-only JCP API base URL including the `/api` prefix, e.g. `https://<your-jcp-api-host>/api`.

Canonical metadata, Open Graph previews, `/sitemap.xml` and `/robots.txt` derive their origin from the validated incoming tenant hostname. Do not set a shared first-tenant canonical URL as a global build variable.

For GitHub Actions deployment, add repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, then set the repository Actions variable `CLOUDFLARE_DEPLOY_ENABLED=true`. Until that variable is enabled, pull requests still run validation but production deployment is skipped. The deploy script passes Wrangler's `--keep-vars` option so runtime variables and secrets configured in the Cloudflare dashboard are retained across subsequent GitHub Actions deployments.

Do not put service-account secrets or privileged Firebase credentials in `NEXT_PUBLIC_*` variables. The public website only needs the API's public tenant-resolution and website-read endpoints.

## Tenant content readiness audit

`npm run preflight:tenant` also reports a read-only content inventory after hostname resolution: about/hero-image configuration, configured darshan entry count, enabled event/gallery/seva counts, active public campaign count, public contact fields, configured languages and gallery alt-text gaps. It queries the same verified-host public campaign read used by the website. If that optional endpoint is unavailable, the preflight reports the inventory as unavailable without failing core tenant resolution. Optional content warnings are non-blocking; the command never edits Firestore or publishes content. Review the warnings with the tenant administrator before launch.

## Local Cloudflare Worker smoke test

The Cloudflare validation workflow runs the built Worker locally with Wrangler and a mock JCP API. It verifies tenant A/B routing, page rendering, locale selection, canonical/sitemap/robots origins, security headers and fail-closed behavior for unknown hosts. This is a local preview only: it does not authenticate to Cloudflare, deploy a Worker or change a custom domain. Run it manually with `npm run cf:build` followed by `npm run test:worker-smoke`.

## Domain setup

Keep the domain registered at GoDaddy and add the domain as a zone in Cloudflare. After Cloudflare imports and verifies the DNS records, update the domain's nameservers at GoDaddy to the two nameservers assigned by Cloudflare. Do not delete or replace existing MX, SPF, DKIM, DMARC, or other mail-related records during the DNS migration.

Attach `badebabakharadi.com` to the deployed Worker as a Custom Domain. Configure `www.badebabakharadi.com` as a redirect to the canonical root domain (or attach it separately and add an application-level redirect). Cloudflare Custom Domains are exact-hostname matches.

## Runtime and tenant safety

- `JCP_API_BASE_URL` must include `/api`.
- The Worker resolves the request hostname using `/tenant/resolve`, then reads `/website/site` with the resolved tenant ID.
- If hostname resolution fails, the app returns not-found rather than displaying another tenant's content.
- Custom tenant hostnames must be verified through the JCP tenant onboarding process before they are served.
- Keep API and Firebase privileged credentials out of browser-visible environment variables.

## Current product boundary

The current public experience is a responsive, Hindi-first temple landing page with configurable hero, introduction, quick information, events, gallery, seva and contact sections. The temple illustration is a placeholder until approved photography is configured. Events are configuration cards, and transaction-grade donations must use the approved JCP giving workflow before launch.

## Tenant content routes

- `/` renders the tenant's configured temple homepage.
- `/events` lists the tenant's configured events.
- `/events/[eventId]` renders one event from that same tenant configuration.
- `/gallery` renders the tenant's full configured gallery; the homepage shows a preview.
- `/seva` lists the tenant's configured service opportunities and contact options; it does not create a payment flow.
- `/contact` is published only when the tenant has at least one valid public contact detail; phone, WhatsApp, email and map links are validated before rendering.

These routes resolve the incoming hostname server-side and use the existing tenant website configuration. Disabled event or gallery sections are not exposed as public routes. Event and gallery pages do not accept tenant IDs from query parameters or client input.


Unknown or mismatched tenant hostnames render a tenant-neutral 404 page. The not-found message body intentionally avoids tenant-specific branding, contact details or published content. A homepage recovery link appears only after the current tenant hostname resolves successfully.


All public routes, including the tenant-neutral 404 page, expose a keyboard-visible skip-to-content link before repeated site navigation.
