export interface PublicGivingCampaign {
  id: string;
  name: string;
  description?: string;
  targetAmountPaise?: number;
  currency?: string;
  status: "ACTIVE";
}

const campaignCopy = {
  hi: {
    nav: "अभियान",
    eyebrow: "सामूहिक सहयोग",
    title: "मंदिर अभियान",
    sectionTitle: "मंदिर के सक्रिय अभियान",
    description: "मंदिर द्वारा प्रकाशित सक्रिय अभियानों की जानकारी देखें।",
    active: "सक्रिय अभियान",
    target: "लक्ष्य",
    viewAll: "सभी अभियान देखें",
    disclaimer: "इस पृष्ठ पर ऑनलाइन भुगतान या प्रतिज्ञा दर्ज नहीं की जाती। योगदान संबंधी जानकारी के लिए मंदिर से संपर्क करें।",
    contact: "मंदिर से संपर्क करें",
    backHome: "मुख्य पृष्ठ पर लौटें",
    skipToContent: "मुख्य सामग्री पर जाएँ",
  },
  mr: {
    nav: "उपक्रम",
    eyebrow: "सामूहिक सहभाग",
    title: "मंदिर उपक्रम",
    sectionTitle: "मंदिराचे सक्रिय उपक्रम",
    description: "मंदिराने प्रकाशित केलेल्या सक्रिय उपक्रमांची माहिती पहा.",
    active: "सक्रिय उपक्रम",
    target: "लक्ष्य",
    viewAll: "सर्व उपक्रम पहा",
    disclaimer: "या पृष्ठावर ऑनलाइन देयक किंवा प्रतिज्ञा नोंदवली जात नाही. योगदानाच्या माहितीसाठी मंदिराशी संपर्क साधा.",
    contact: "मंदिराशी संपर्क साधा",
    backHome: "मुख्य पृष्ठावर परत जा",
    skipToContent: "मुख्य मजकुराकडे जा",
  },
  en: {
    nav: "Campaigns",
    eyebrow: "Community support",
    title: "Temple campaigns",
    sectionTitle: "Active temple campaigns",
    description: "Explore active campaigns published by this temple.",
    active: "Active campaign",
    target: "Target",
    viewAll: "View all campaigns",
    disclaimer: "This page does not accept online payments or pledges. Contact the temple for contribution details.",
    contact: "Contact the temple",
    backHome: "Back to home",
    skipToContent: "Skip to main content",
  },
  gu: {
    nav: "અભિયાન",
    eyebrow: "સામૂહિક સહયોગ",
    title: "મંદિર અભિયાન",
    sectionTitle: "મંદિરના સક્રિય અભિયાન",
    description: "મંદિર દ્વારા પ્રકાશિત સક્રિય અભિયાનની માહિતી જુઓ.",
    active: "સક્રિય અભિયાન",
    target: "લક્ષ્ય",
    viewAll: "બધા અભિયાન જુઓ",
    disclaimer: "આ પૃષ્ઠ પર ઑનલાઇન ચુકવણી અથવા પ્રતિજ્ઞા નોંધાતી નથી. યોગદાનની માહિતી માટે મંદિરનો સંપર્ક કરો.",
    contact: "મંદિરનો સંપર્ક કરો",
    backHome: "મુખ્ય પૃષ્ઠ પર પાછા જાઓ",
    skipToContent: "મુખ્ય સામગ્રી પર જાઓ",
  },
} as const;

export function getCampaignCopy(locale: string) {
  return campaignCopy[locale as keyof typeof campaignCopy] ?? campaignCopy.hi;
}

export function formatCampaignTarget(
  campaign: PublicGivingCampaign,
  locale: string,
): string | null {
  if (!campaign.targetAmountPaise || !campaign.currency) return null;
  const numberLocales: Record<string, string> = {
    hi: "hi-IN",
    mr: "mr-IN",
    en: "en-IN",
    gu: "gu-IN",
  };
  const numberLocale = numberLocales[locale] ?? "hi-IN";

  try {
    return new Intl.NumberFormat(numberLocale, {
      style: "currency",
      currency: campaign.currency,
    }).format(campaign.targetAmountPaise / 100);
  } catch {
    return null;
  }
}

function isValidTenantHostname(value: string): boolean {
  const hostname = value.trim().toLowerCase().replace(/\.$/, "");
  if (!hostname || hostname.length > 253) return false;
  return hostname.split(".").every((label) =>
    label.length > 0 &&
    label.length <= 63 &&
    /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label),
  );
}

export async function getPublicGivingCampaigns(
  hostname: string | null | undefined,
): Promise<PublicGivingCampaign[]> {
  const apiBase = process.env.JCP_API_BASE_URL?.trim().replace(/\/+$/, "");
  const requestedHostname = typeof hostname === "string"
    ? hostname.trim().toLowerCase().replace(/\.$/, "")
    : "";
  if (!apiBase || !isValidTenantHostname(requestedHostname)) return [];

  try {
    const parsed = new URL(apiBase);
    if (
      parsed.pathname.replace(/\/+$/, "") !== "/api" ||
      parsed.username ||
      parsed.password
    ) {
      return [];
    }
  } catch {
    return [];
  }

  try {
    const response = await fetch(
      apiBase + "/giving/campaigns?hostname=" + encodeURIComponent(requestedHostname),
      {
        headers: { accept: "application/json" },
        cache: "no-store",
      },
    );
    if (!response.ok) return [];

    const payload: unknown = await response.json();
    if (!Array.isArray(payload)) return [];

    return payload.flatMap((value): PublicGivingCampaign[] => {
      if (!value || typeof value !== "object") return [];
      const record = value as Record<string, unknown>;
      if (
        record.status !== "ACTIVE" ||
        typeof record.id !== "string" ||
        !record.id.trim() ||
        typeof record.name !== "string" ||
        !record.name.trim()
      ) {
        return [];
      }

      const targetAmountPaise =
        Number.isSafeInteger(record.targetAmountPaise) &&
        Number(record.targetAmountPaise) > 0
          ? Number(record.targetAmountPaise)
          : undefined;
      const currency =
        typeof record.currency === "string" && /^[A-Z]{3}$/.test(record.currency)
          ? record.currency
          : undefined;

      return [{
        id: record.id.trim(),
        name: record.name.trim(),
        ...(typeof record.description === "string" && record.description.trim()
          ? { description: record.description.trim() }
          : {}),
        ...(targetAmountPaise && currency ? { targetAmountPaise, currency } : {}),
        status: "ACTIVE",
      }];
    });
  } catch {
    return [];
  }
}
