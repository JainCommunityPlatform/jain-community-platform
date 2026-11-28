import type { WebsiteLocale } from "./website";

export interface DarshanCopy {
  eyebrow: string;
  title: string;
  description: string;
  viewAll: string;
  action: string;
  home: string;
  skip: string;
}

export const darshanGlyphs: Record<string, string> = {
  today: "◷",
  timings: "◴",
  program: "✳",
  location: "⌖",
};

const copyByLocale: Record<WebsiteLocale, DarshanCopy> = {
  hi: {
    eyebrow: "दर्शन एवं समय",
    title: "दर्शन एवं मंदिर समय",
    description: "मंदिर द्वारा प्रकाशित दर्शन समय, कार्यक्रम और आवश्यक जानकारी देखें।",
    viewAll: "सभी जानकारी देखें",
    action: "जानकारी देखें",
    home: "मुख्य पृष्ठ पर लौटें",
    skip: "मुख्य सामग्री पर जाएँ",
  },
  mr: {
    eyebrow: "दर्शन आणि वेळ",
    title: "दर्शन व मंदिर वेळा",
    description: "मंदिराने प्रकाशित केलेली दर्शन वेळ, कार्यक्रम आणि आवश्यक माहिती पाहा.",
    viewAll: "सर्व माहिती पहा",
    action: "माहिती पहा",
    home: "मुख्य पृष्ठावर परत जा",
    skip: "मुख्य मजकुराकडे जा",
  },
  en: {
    eyebrow: "Darshan & timings",
    title: "Darshan and temple timings",
    description: "View the timings, programs and information published by the temple.",
    viewAll: "View all temple information",
    action: "View details",
    home: "Back to home",
    skip: "Skip to main content",
  },
  gu: {
    eyebrow: "દર્શન અને સમય",
    title: "દર્શન અને મંદિર સમય",
    description: "મંદિર દ્વારા પ્રકાશિત દર્શન સમય, કાર્યક્રમ અને જરૂરી માહિતી જુઓ.",
    viewAll: "બધી માહિતી જુઓ",
    action: "વિગતો જુઓ",
    home: "મુખ્ય પૃષ્ઠ પર પાછા જાઓ",
    skip: "મુખ્ય સામગ્રી પર જાઓ",
  },
};

export function getDarshanCopy(locale: WebsiteLocale): DarshanCopy {
  return copyByLocale[locale] ?? copyByLocale.hi;
}
