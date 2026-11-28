import Link from "next/link";

import { getPublicPageCopy } from "@/lib/public-page-copy";
import { getWebsitePageData } from "@/lib/website";

export default async function NotFound() {
  const { config, locale } = await getWebsitePageData();
  const copy = getPublicPageCopy(locale);

  return (
    <>
      <a className="skip-link" href="#main-content">{copy.skipToMain}</a>
      <main className="not-found-page">
      <section className="not-found-card" id="main-content" tabIndex={-1} aria-labelledby="not-found-title">
        <p className="not-found-code">{copy.notFoundCode}</p>
        <h1 id="not-found-title">{copy.notFoundTitle}</h1>
        <p>
          {copy.notFoundDescription}
        </p>
        {config ? (
          <Link className="button-primary" href="/">
            {copy.returnHome} <span aria-hidden="true">↗</span>
          </Link>
        ) : null}
      </section>
    </main>
    </>
  );
}
