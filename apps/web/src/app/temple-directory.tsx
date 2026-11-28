"use client";

import { useMemo, useState } from "react";

import type { PublicTemple } from "@/lib/website";
import { templeWebsiteHref } from "@/lib/website";

interface TempleDirectoryProps {
  temples: PublicTemple[];
  title: string;
  subtitle?: string;
  showSearch: boolean;
  limit: number;
}

export function TempleDirectory({
  temples,
  title,
  subtitle,
  showSearch,
  limit,
}: TempleDirectoryProps) {
  const [query, setQuery] = useState("");
  const visibleTemples = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    const filtered = normalized
      ? temples.filter((temple) =>
          [temple.name, temple.city, temple.state, temple.address]
            .filter(Boolean)
            .some((value) => value!.toLocaleLowerCase().includes(normalized)),
        )
      : temples;
    return filtered.slice(0, Math.min(Math.max(limit, 1), 12));
  }, [limit, query, temples]);

  if (temples.length === 0) return null;

  return (
    <section className="directory-section section-wrap" id="temples" aria-labelledby="directory-title">
      <div className="directory-intro">
        <p className="section-kicker">जैन मंदिरों का परिवार <span>✳</span></p>
        <h2 id="directory-title">{title}</h2>
        {subtitle ? <p className="directory-subtitle">{subtitle}</p> : null}
        {showSearch ? (
          <label className="directory-search">
            <span className="sr-only">मंदिर, शहर या क्षेत्र खोजें</span>
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="मंदिर का नाम, शहर या क्षेत्र खोजें..."
            />
          </label>
        ) : null}
        <p className="directory-count" aria-live="polite">
          {visibleTemples.length} मंदिर {query.trim() ? "मिले" : "सूची में"}
        </p>
      </div>
      <div className="directory-results">
        {visibleTemples.length ? (
          <div className="directory-grid">
            {visibleTemples.map((temple) => {
              const href = templeWebsiteHref(temple.hostname);
              const content = (
                <>
                  <div className="directory-image">
                    {temple.primaryImageUrl ? (
                      // Public tenant media is served from Firebase Storage; dimensions are fixed by CSS.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={temple.primaryImageUrl} alt="" loading="lazy" />
                    ) : (
                      <span aria-hidden="true">ॐ</span>
                    )}
                  </div>
                  <div className="directory-card-copy">
                    <h3>{temple.name}</h3>
                    <p>{[temple.city, temple.state].filter(Boolean).join(", ") || temple.address || "जैन मंदिर"}</p>
                    {href ? <span className="directory-link">मंदिर देखें <span aria-hidden="true">↗</span></span> : null}
                  </div>
                </>
              );

              return href ? (
                <a className="directory-card" href={href} key={temple.id} target="_blank" rel="noreferrer">
                  {content}
                </a>
              ) : (
                <article className="directory-card" key={temple.id}>{content}</article>
              );
            })}
          </div>
        ) : (
          <p className="directory-empty">इस खोज से मेल खाता कोई मंदिर नहीं मिला। दूसरा नाम या शहर खोजें।</p>
        )}
      </div>
    </section>
  );
}
