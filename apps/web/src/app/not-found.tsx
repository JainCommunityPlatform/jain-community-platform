import Link from "next/link";

import { getWebsitePageData } from "@/lib/website";

export default async function NotFound() {
  const { config } = await getWebsitePageData();

  return (
    <>
      <a className="skip-link" href="#main-content">मुख्य सामग्री पर जाएँ</a>
      <main className="not-found-page">
      <section className="not-found-card" id="main-content" tabIndex={-1} aria-labelledby="not-found-title">
        <p className="not-found-code">404 · पृष्ठ नहीं मिला</p>
        <h1 id="not-found-title">यह पृष्ठ उपलब्ध नहीं है</h1>
        <p>
          इस पते पर कोई प्रकाशित जानकारी नहीं मिली। कृपया पता जाँचें या मंदिर के
          व्यवस्थापक से सही वेबसाइट लिंक प्राप्त करें।
        </p>
        {config ? (
          <Link className="button-primary" href="/">
            मुख्य पृष्ठ पर लौटें <span aria-hidden="true">↗</span>
          </Link>
        ) : null}
      </section>
    </main>
    </>
  );
}
