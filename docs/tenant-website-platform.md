# Multi-tenant Temple Website Platform

The JCP implementation uses one reusable temple website configuration backed by tenant-scoped data. The standalone Next.js application in `apps/web` renders public tenant domains, while the MyJinalay Android application remains Flutter. The website and mobile app consume the same configuration; the Next.js application is a separate deployment and does not depend on Flutter Web.

## Runtime model

This is implemented as a reusable platform capability; the reference tenant is data, not code, and its behavior is covered by backend and Flutter tests, including tenant-isolation and onboarding paths.

1. A platform administrator creates a tenant.
2. The tenant receives a stable ID and slug.
3. The platform administrator can provide a custom hostname or let JCP generate a subdomain from JCP_TENANT_BASE_DOMAIN.
4. The initial temple administrator is assigned immediately when a matching global user exists, otherwise an invitation is persisted and claimed when that user first authenticates.
5. Platform administrators can edit an existing tenant and add additional tenant administrators by user email.
6. A default website configuration is created automatically.
7. Temple administrators edit the website through the tenant-scoped admin portal.

Temple image uploads use Firebase Storage download tokens for public website media.
8. Images are uploaded through the backend and stored under a tenant-specific storage prefix.
9. Public web requests resolve the tenant from a verified hostname.
   - The incoming `Host` header is authoritative for tenant routing and canonical URLs. The app ignores client-supplied `X-Forwarded-Host`; reverse proxies must preserve the original request host.
10. Mobile requests select a tenant from the central directory and send the validated tenant ID as an explicit API context.
11. Both surfaces read and write the same tenant website configuration record.

The public website also sends baseline browser security headers (`nosniff`, strict-origin referrer policy, a restrictive permissions policy and no cross-domain policy files). HSTS and frame restrictions are deliberately left to the verified edge/domain policy rather than assumed by the app.

## Tenant isolation and platform administration

- Global identity is separate from tenant membership.
- Tenant context is resolved from the request hostname or a validated tenant selector.
- Protected mutations require the user's tenant membership and permission.
- Platform administration uses a global PLATFORM_ADMIN role and does not require a tenant membership.
- Website changes are audited.
- Custom hostnames are not publicly resolved until DNS TXT verification succeeds.
- Platform onboarding creates a unique tenant record, hostname mapping and default website configuration for each tenant. The Firestore emulator regression `apps/api/src/platform/platform.service.firestore-emulator-spec.ts` verifies that a second tenant gets its own hostname/config and cannot be selected through the first tenant's hostname; no website code is copied.

## Website configuration

The reusable configuration currently supports:

- theme colors and languages;
- logo, navigation and hero;
- quick information cards;
- temple introduction;
- central temple directory preview;
- event/activity cards;
- gallery;
- seva actions;
- an optional, tenant-authored public Team section with stable member IDs, names, roles, short biographies and accessible image descriptions;
- contact information and map handoff;
- section visibility and titles.

The public Team section is disabled and empty by default. It is separate from tenant membership/role administration: membership emails, phone numbers and internal permissions are never copied into public profiles. A tenant administrator must explicitly enable it and publish only approved names, roles, biographies and photographs.

The configuration is intentionally data-driven and shared across web and mobile. A tenant must not require a dedicated UI module or service. Homepage navigation omits stale targets for disabled modules and optional public routes without their required tenant data (for example, contact, darshan, campaigns and the temple directory). The footer contact anchor remains available as a stable page landmark. The header call-to-action uses enabled seva when available, otherwise the published contact page; it is omitted when neither destination exists.

## Localized content authoring

The tenant website editor exposes translation fields only for locales enabled in
`header.languages`: Hindi (`hi`), Marathi (`mr`), English (`en`) and Gujarati
(`gu`). Administrators author and review the text; the platform does not
automatically translate temple facts, timings, addresses, contacts or event
details.

The optional `localizedContent` map can contain overrides for hero, about,
temple-directory headings, navigation labels, events, gallery, seva and footer.
Event, gallery and seva item overrides are keyed by the stable item `id`, not
by list position. Base content remains unchanged and is the fallback when a
locale or translated field has not been supplied. The editor publishes these
overrides through the existing tenant-scoped website update endpoint; no
Firestore migration is required.

Public-site locale selection and localized rendering are implemented in
[PR #311](https://github.com/JainCommunityPlatform/jain-community-platform/pull/311).
The Flutter editor in this increment completes the tenant-admin authoring side.
The public site validates the host-only locale preference against the current
tenant's enabled locales and keeps canonical URLs tenant-host based.

The Cloudflare CI workflow also runs the built Worker locally with a mock API before any deployment decision. This validates the Workers adapter and tenant routing without Cloudflare credentials or production DNS changes.

The read-only tenant preflight reports content inventory and non-blocking warnings for empty enabled modules, missing about/hero image content, missing public contact details, missing gallery alt text and absent locale configuration. These are review prompts, not automatic content generation or Firestore writes.

Public website reads on the shared API use the original request hostname, not a caller-supplied tenant ID. `GET /website/site?hostname=<verified-host>` and `GET /giving/campaigns?hostname=<verified-host>` resolve the hostname through the backend `TenantService`; the controller executes the read only after a verified tenant is found. Existing no-query calls retain their middleware-resolved tenant-context behavior. Unknown or unverified hostnames return not-found. The public Worker must never use `x-jcp-tenant-id` as an authority for selecting tenant content.

Tenant-provided HTTPS media is rendered with Next Image in `unoptimized` mode until an approved CDN/image-loader policy exists. This avoids wildcard remote-host allowlists and server-side fetching of arbitrary tenant URLs. Fixed aspect-ratio containers prevent layout shifts, gallery/card images lazy-load, and the homepage hero image is prioritized. This improves loading behavior and removes raw `<img>` lint warnings, but does not resize or compress source media; selecting an approved image CDN/loader remains a separate performance decision.

## Deployment requirements

The CI pipeline is the validation gate for the reusable tenant capability and remains mandatory before merge. A dedicated website job installs dependencies, runs ESLint/type-checking and builds the standalone Next.js output. It runs on pull requests without triggering the Android publishing pipeline.

For generated tenant subdomains, configure:

- JCP_TENANT_BASE_DOMAIN;
- wildcard DNS for that domain;
- the web host/reverse proxy to route verified tenant hostnames to the standalone Next.js application;
- set server-only `JCP_API_BASE_URL` to the JCP API base URL including the `/api` prefix;
- the API to be reachable from the Next.js server. The Next.js server resolves the incoming hostname through `/tenant/resolve` and requests `/website/site?hostname=<verified-host>`; the backend independently resolves that hostname through `TenantService` before reading tenant configuration. Unknown or unverified hostnames return not-found; the website must not send or trust a caller-supplied tenant ID header;
- before attaching a custom hostname, run the read-only `apps/web` tenant runtime preflight with the same `JCP_API_BASE_URL` and intended `JCP_TENANT_HOSTNAME`. It confirms the API resolves an active, verified hostname and that the website configuration belongs to the resolved tenant; it does not change DNS, Firestore or deployment state;
- keep Android/Flutter CI and release workflows independent from the website build.

For image uploads, FIREBASE_STORAGE_BUCKET may be set explicitly. If it is omitted, the backend resolves the Firebase project's current default bucket (<project>.firebasestorage.app) and falls back to the legacy <project>.appspot.com bucket.

For the first platform administrator, configure FIREBASE_BOOTSTRAP_PLATFORM_ADMIN_SUBJECT with the authenticated Firebase subject that should receive PLATFORM_ADMIN.

## Deliberate boundary

The website's event cards are configuration content in this vertical slice. They can later be linked to the generic Events domain without changing tenant resolution, authorization or the website rendering contract.


## Optional localized content contract

The shared website configuration supports an optional `localizedContent` map keyed by stable locale codes: `hi`, `mr`, `en`, and `gu`. Existing base fields remain the default fallback and existing tenant documents do not require migration.

Localized section copy can override hero, about, directory, events, gallery, seva, Team, navigation labels and footer text. Event, gallery, seva and Team overrides are keyed by the existing stable item IDs rather than array positions. Images, route targets, contact details and other operational fields remain shared until a tenant-authored localization workflow explicitly supports them.

The API merges partial locale updates without replacing other locales or base content, and rejects unsupported locale keys. The Flutter repository forwards the optional field while continuing to omit server-owned fields. The tenant-admin editor and public language selector/rendering are implemented in [PR #310](https://github.com/JainCommunityPlatform/jain-community-platform/pull/310) and [PR #311](https://github.com/JainCommunityPlatform/jain-community-platform/pull/311). The selector offers only tenant-enabled locales, stores a host-only preference cookie, validates that preference against the resolved tenant, and falls back to base content when a translation is missing. No translation is generated automatically and no temple facts are inferred.

## Read-only public giving campaigns

The public tenant website may display active campaign summaries from the existing `GET /api/giving/campaigns?hostname=<verified-host>` read contract. The shared API resolves the supplied request hostname through `TenantService`; the website must pass the current request hostname and must never use a caller-supplied tenant ID header to select campaign data. Unknown or unverified hostnames fail closed. The public page is informational only: it does not accept pledges, initiate payments, expose UPI actions or change payment settings. The campaigns route is discoverable in the sitemap only while active campaigns are returned.


## Tenant content readiness audit

The read-only `apps/web/scripts/verify-tenant-runtime.mjs` preflight checks whether configured public content is actually renderable before launch. In addition to tenant/hostname isolation, it validates HTTPS image URLs, supported locale aliases, public contact fields, event IDs/titles and optional links, gallery image URLs and alt text, seva labels/links, and darshan titles/values/actions. It reports counts and field names only; it never prints contact values or changes Firestore data. Missing or malformed optional content is reported as a non-blocking `needs-review` status so the runtime contract can still be verified safely. The audit does not create translations, event registrations, pledges or payment actions.

## Darshan and schedule route

The public `/darshan` route is available only when a tenant has one or more configured `quickInfo` entries. It displays only those tenant-authored titles, values, optional secondary text and safe action links; it does not invent opening hours, darshan times or program details. The homepage provides a “view all” link, mobile navigation exposes the route only when configured data exists, and the tenant sitemap includes it under the same condition. Page interface labels are localized for Hindi, Marathi, English and Gujarati; tenant-provided operational facts remain unchanged unless the tenant supplies reviewed translations.
