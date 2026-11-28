"use client";

import { useRouter } from "next/navigation";

type WebsiteLocale = "hi" | "mr" | "en" | "gu";

const localeLabels: Record<WebsiteLocale, string> = {
  hi: "हिन्दी",
  mr: "मराठी",
  en: "English",
  gu: "ગુજરાતી",
};

interface WebsiteLanguageSelectorProps {
  locales: WebsiteLocale[];
  activeLocale: WebsiteLocale;
  label?: string;
}

export function WebsiteLanguageSelector({
  locales,
  activeLocale,
  label = "Website language",
}: WebsiteLanguageSelectorProps) {
  const router = useRouter();
  const available = [...new Set(locales)].filter((locale) => locale in localeLabels);
  if (available.length < 2) return null;

  const selectedLocale = available.includes(activeLocale)
    ? activeLocale
    : available[0];

  function changeLocale(nextLocale: string) {
    if (!available.includes(nextLocale as WebsiteLocale)) return;

    // A host-only cookie keeps language preferences isolated between tenant
    // subdomains. The server validates it against this tenant's enabled locales.
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie =
      "jcp_locale=" +
      encodeURIComponent(nextLocale) +
      "; Path=/; Max-Age=31536000; SameSite=Lax" +
      secure;
    router.refresh();
  }

  return (
    <label className="website-language-selector">
      <span className="sr-only">{label}</span>
      <select
        className="website-language-select"
        aria-label={label}
        title={label}
        value={selectedLocale}
        onChange={(event) => changeLocale(event.currentTarget.value)}
      >
        {available.map((locale) => (
          <option value={locale} key={locale}>
            {localeLabels[locale]}
          </option>
        ))}
      </select>
    </label>
  );
}
