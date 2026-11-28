import type { WebsiteLocale } from "./website";

export interface PublicPageCopy {
  skipToMain: string;
  languageLabel: string;
  homeAria: string;
  backHome: string;
  allEvents: string;
  eventsTitleFallback: string;
  eventsEyebrow: string;
  eventsIntro: string;
  publishedEvents: string;
  noEvents: string;
  eventFallbackDescription: string;
  eventCta: string;
  otherEvents: string;
  breadcrumbHome: string;
  breadcrumbEvents: string;
  breadcrumbLabel: string;
  galleryTitleFallback: string;
  galleryEyebrow: string;
  galleryIntro: string;
  photoCount: (count: number) => string;
  noPhotos: string;
  sevaTitleFallback: string;
  sevaEyebrow: string;
  sevaIntro: string;
  noSeva: string;
  learnMore: string;
  connect: string;
  sevaContactTitle: string;
  sevaContactIntro: string;
  call: string;
  whatsapp: string;
  email: string;
  viewMap: string;
  contactDetails: string;
  contactEyebrow: string;
  contactTitle: string;
  contactIntro: string;
  address: string;
  phone: string;
  sendMessage: string;
  map: string;
  notFoundCode: string;
  notFoundTitle: string;
  notFoundDescription: string;
  returnHome: string;
  navAria: string;
  navHome: string;
  navTemple: string;
  navEvents: string;
  navGallery: string;
  navSeva: string;
  navDarshan: string;
  navContact: string;
}

const copyByLocale: Record<WebsiteLocale, PublicPageCopy> = {
  hi: {
    skipToMain: "मुख्य सामग्री पर जाएँ",
    languageLabel: "वेबसाइट की भाषा",
    homeAria: "मंदिर होम",
    backHome: "मुख्य पृष्ठ पर लौटें",
    allEvents: "सभी कार्यक्रम",
    eventsTitleFallback: "कार्यक्रम एवं आयोजन",
    eventsEyebrow: "समाज और जिनशासन",
    eventsIntro: "मंदिर और समाज के आगामी आयोजनों की जानकारी यहाँ देखें। किसी कार्यक्रम से जुड़ने के लिए उसका विवरण खोलें।",
    publishedEvents: "प्रकाशित कार्यक्रम",
    noEvents: "अभी कोई कार्यक्रम प्रकाशित नहीं है। कृपया कुछ समय बाद फिर देखें।",
    eventFallbackDescription: "मंदिर एवं समाज के प्रकाशित कार्यक्रम की जानकारी।",
    eventCta: "कार्यक्रम से जुड़ें",
    otherEvents: "अन्य कार्यक्रम देखें",
    breadcrumbHome: "मुख्य पृष्ठ",
    breadcrumbEvents: "कार्यक्रम",
    breadcrumbLabel: "पृष्ठ मार्ग",
    breadcrumbLabel: "पृष्ठ मार्ग",
    breadcrumbLabel: "पृष्ठ पथ",
    galleryTitleFallback: "मंदिर गैलरी",
    galleryEyebrow: "दर्शन और स्मृतियाँ",
    galleryIntro: "मंदिर, धार्मिक आयोजनों और समाज की गतिविधियों की झलकियाँ।",
    photoCount: (count) => `${count} तस्वीरें`,
    noPhotos: "अभी कोई तस्वीर प्रकाशित नहीं है। कृपया कुछ समय बाद फिर देखें।",
    sevaTitleFallback: "सेवा एवं सहयोग",
    sevaEyebrow: "सेवा, समर्पण और सहभागिता",
    sevaIntro: "मंदिर और समाज के सेवा कार्यों में अपनी रुचि और सहभागिता दर्ज करें। प्रत्येक अवसर के बारे में अधिक जानकारी के लिए संबंधित विकल्प चुनें।",
    noSeva: "अभी कोई सेवा अवसर प्रकाशित नहीं है। अधिक जानकारी के लिए मंदिर से संपर्क करें।",
    learnMore: "जानकारी देखें",
    connect: "हमसे जुड़ें",
    sevaContactTitle: "सेवा के बारे में जानना चाहते हैं?",
    sevaContactIntro: "सेवा अवसरों, समय और सहभागिता की जानकारी के लिए मंदिर से सीधे संपर्क करें।",
    call: "कॉल करें",
    whatsapp: "WhatsApp",
    email: "ईमेल",
    viewMap: "मैप देखें",
    contactDetails: "संपर्क विवरण",
    contactEyebrow: "मंदिर से जुड़ें",
    contactTitle: "संपर्क करें",
    contactIntro: "मंदिर से संबंधित जानकारी, दर्शन और सेवा के अवसरों के लिए नीचे दिए गए प्रकाशित संपर्क विकल्पों का उपयोग करें।",
    address: "मंदिर का पता",
    phone: "फोन",
    sendMessage: "संदेश भेजें",
    map: "मानचित्र पर देखें",
    notFoundCode: "404 · पृष्ठ नहीं मिला",
    notFoundTitle: "यह पृष्ठ उपलब्ध नहीं है",
    notFoundDescription: "इस पते पर कोई प्रकाशित जानकारी नहीं मिली। कृपया पता जाँचें या मंदिर के व्यवस्थापक से सही वेबसाइट लिंक प्राप्त करें।",
    returnHome: "मुख्य पृष्ठ पर लौटें",
    navAria: "मुख्य मोबाइल नेविगेशन",
    navHome: "होम",
    navTemple: "मंदिर",
    navEvents: "कार्यक्रम",
    navGallery: "गैलरी",
    navSeva: "सेवा",
    navDarshan: "दर्शन",
    navContact: "संपर्क",
  },
  mr: {
    skipToMain: "मुख्य मजकुराकडे जा",
    languageLabel: "वेबसाइटची भाषा",
    homeAria: "मंदिराचे मुख्य पृष्ठ",
    backHome: "मुख्य पृष्ठावर परत जा",
    allEvents: "सर्व कार्यक्रम",
    eventsTitleFallback: "कार्यक्रम आणि आयोजन",
    eventsEyebrow: "समाज आणि जिनशासन",
    eventsIntro: "मंदिर आणि समाजातील आगामी कार्यक्रमांची माहिती येथे पाहा. सहभागी होण्यासाठी कार्यक्रमाचे तपशील उघडा.",
    publishedEvents: "प्रकाशित कार्यक्रम",
    noEvents: "सध्या कोणताही कार्यक्रम प्रकाशित नाही. कृपया नंतर पुन्हा पाहा.",
    eventFallbackDescription: "मंदिर आणि समाजाने प्रकाशित केलेल्या कार्यक्रमाची माहिती.",
    eventCta: "कार्यक्रमात सहभागी व्हा",
    otherEvents: "इतर कार्यक्रम पहा",
    breadcrumbHome: "मुख्य पृष्ठ",
    breadcrumbEvents: "कार्यक्रम",
    galleryTitleFallback: "मंदिर छायाचित्र दालन",
    galleryEyebrow: "दर्शन आणि आठवणी",
    galleryIntro: "मंदिर, धार्मिक कार्यक्रम आणि समाजातील उपक्रमांची झलक.",
    photoCount: (count) => `${count} छायाचित्रे`,
    noPhotos: "सध्या कोणतेही छायाचित्र प्रकाशित नाही. कृपया नंतर पुन्हा पाहा.",
    sevaTitleFallback: "सेवा आणि सहकार्य",
    sevaEyebrow: "सेवा, समर्पण आणि सहभाग",
    sevaIntro: "मंदिर आणि समाजाच्या सेवा उपक्रमांमध्ये आपली रुची नोंदवा. अधिक माहितीसाठी संबंधित पर्याय निवडा.",
    noSeva: "सध्या कोणतीही सेवा संधी प्रकाशित नाही. अधिक माहितीसाठी मंदिराशी संपर्क साधा.",
    learnMore: "माहिती पहा",
    connect: "आमच्याशी संपर्क साधा",
    sevaContactTitle: "सेवेबद्दल अधिक जाणून घ्यायचे आहे?",
    sevaContactIntro: "सेवा संधी, वेळा आणि सहभागाबद्दल मंदिराशी थेट संपर्क साधा.",
    call: "कॉल करा",
    whatsapp: "WhatsApp",
    email: "ईमेल",
    viewMap: "नकाशा पहा",
    contactDetails: "संपर्क तपशील",
    contactEyebrow: "मंदिराशी संपर्क",
    contactTitle: "संपर्क करा",
    contactIntro: "मंदिराविषयी माहिती, दर्शन आणि सेवा संधींसाठी खाली दिलेल्या प्रकाशित संपर्क पर्यायांचा वापर करा.",
    address: "मंदिराचा पत्ता",
    phone: "फोन",
    sendMessage: "संदेश पाठवा",
    map: "नकाशावर पहा",
    notFoundCode: "404 · पृष्ठ सापडले नाही",
    notFoundTitle: "हे पृष्ठ उपलब्ध नाही",
    notFoundDescription: "या पत्त्यावर प्रकाशित माहिती आढळली नाही. कृपया पत्ता तपासा किंवा मंदिर व्यवस्थापकाकडून योग्य दुवा मिळवा.",
    returnHome: "मुख्य पृष्ठावर परत जा",
    navAria: "मुख्य मोबाइल नेव्हिगेशन",
    navHome: "मुख्य",
    navTemple: "मंदिर",
    navEvents: "कार्यक्रम",
    navGallery: "गॅलरी",
    navSeva: "सेवा",
    navDarshan: "दर्शन",
    navContact: "संपर्क",
  },
  en: {
    skipToMain: "Skip to main content",
    languageLabel: "Website language",
    homeAria: "Temple home",
    backHome: "Back to home",
    allEvents: "All events",
    eventsTitleFallback: "Events and gatherings",
    eventsEyebrow: "Community & Jain heritage",
    eventsIntro: "Browse upcoming temple and community events. Open an event for details and participation information.",
    publishedEvents: "Published events",
    noEvents: "No events have been published yet. Please check again later.",
    eventFallbackDescription: "Details of an event published by the temple and community.",
    eventCta: "Join this event",
    otherEvents: "View other events",
    breadcrumbHome: "Home",
    breadcrumbEvents: "Events",
    breadcrumbLabel: "Breadcrumb",
    galleryTitleFallback: "Temple gallery",
    galleryEyebrow: "Darshan & memories",
    galleryIntro: "A glimpse of the temple, religious events and community activities.",
    photoCount: (count) => `${count} photos`,
    noPhotos: "No photos have been published yet. Please check again later.",
    sevaTitleFallback: "Seva and support",
    sevaEyebrow: "Seva, dedication & participation",
    sevaIntro: "Explore service opportunities published by the temple and community. Open an opportunity for details.",
    noSeva: "No seva opportunities are published yet. Contact the temple for more information.",
    learnMore: "View details",
    connect: "Connect with us",
    sevaContactTitle: "Want to know more about seva?",
    sevaContactIntro: "Contact the temple directly for details about service opportunities, timings and participation.",
    call: "Call",
    whatsapp: "WhatsApp",
    email: "Email",
    viewMap: "View map",
    contactDetails: "Contact details",
    contactEyebrow: "Contact the temple",
    contactTitle: "Contact us",
    contactIntro: "For temple information, darshan and seva opportunities, use the published contact options below.",
    address: "Temple address",
    phone: "Phone",
    sendMessage: "Send a message",
    map: "View on map",
    notFoundCode: "404 · Page not found",
    notFoundTitle: "This page is unavailable",
    notFoundDescription: "No published information was found at this address. Check the URL or ask the temple administrator for the correct website link.",
    returnHome: "Back to home",
    navAria: "Main mobile navigation",
    navHome: "Home",
    navTemple: "Temple",
    navEvents: "Events",
    navGallery: "Gallery",
    navSeva: "Seva",
    navDarshan: "Darshan",
    navContact: "Contact",
  },
  gu: {
    skipToMain: "મુખ્ય સામગ્રી પર જાઓ",
    languageLabel: "વેબસાઇટની ભાષા",
    homeAria: "મંદિરનું મુખ્ય પૃષ્ઠ",
    backHome: "મુખ્ય પૃષ્ઠ પર પાછા જાઓ",
    allEvents: "બધા કાર્યક્રમો",
    eventsTitleFallback: "કાર્યક્રમો અને આયોજન",
    eventsEyebrow: "સમાજ અને જિનશાસન",
    eventsIntro: "મંદિર અને સમાજના આગામી કાર્યક્રમોની માહિતી અહીં જુઓ. ભાગ લેવા માટે કાર્યક્રમની વિગતો ખોલો.",
    publishedEvents: "પ્રકાશિત કાર્યક્રમો",
    noEvents: "હજુ કોઈ કાર્યક્રમ પ્રકાશિત થયો નથી. કૃપા કરીને પછી ફરી જુઓ.",
    eventFallbackDescription: "મંદિર અને સમાજ દ્વારા પ્રકાશિત કાર્યક્રમની માહિતી.",
    eventCta: "કાર્યક્રમમાં જોડાઓ",
    otherEvents: "અન્ય કાર્યક્રમો જુઓ",
    breadcrumbHome: "મુખ્ય પૃષ્ઠ",
    breadcrumbEvents: "કાર્યક્રમો",
    breadcrumbLabel: "પૃષ્ઠ માર્ગ",
    galleryTitleFallback: "મંદિર ગેલેરી",
    galleryEyebrow: "દર્શન અને યાદો",
    galleryIntro: "મંદિર, ધાર્મિક કાર્યક્રમો અને સમાજની પ્રવૃત્તિઓની ઝલક.",
    photoCount: (count) => `${count} તસવીરો`,
    noPhotos: "હજુ કોઈ તસવીર પ્રકાશિત નથી. કૃપા કરીને પછી ફરી જુઓ.",
    sevaTitleFallback: "સેવા અને સહયોગ",
    sevaEyebrow: "સેવા, સમર્પણ અને સહભાગિતા",
    sevaIntro: "મંદિર અને સમાજની સેવા પ્રવૃત્તિઓમાં તમારી રુચિ નોંધાવો. વધુ માહિતી માટે સંબંધિત વિકલ્પ પસંદ કરો.",
    noSeva: "હજુ કોઈ સેવા અવસર પ્રકાશિત નથી. વધુ માહિતી માટે મંદિરનો સંપર્ક કરો.",
    learnMore: "વિગતો જુઓ",
    connect: "અમારો સંપર્ક કરો",
    sevaContactTitle: "સેવા વિશે વધુ જાણવા માંગો છો?",
    sevaContactIntro: "સેવા અવસર, સમય અને સહભાગિતા વિશે માહિતી માટે મંદિરનો સીધો સંપર્ક કરો.",
    call: "કૉલ કરો",
    whatsapp: "WhatsApp",
    email: "ઈમેલ",
    viewMap: "નકશો જુઓ",
    contactDetails: "સંપર્ક વિગતો",
    contactEyebrow: "મંદિરનો સંપર્ક",
    contactTitle: "સંપર્ક કરો",
    contactIntro: "મંદિરની માહિતી, દર્શન અને સેવા અવસર માટે નીચે આપેલા પ્રકાશિત સંપર્ક વિકલ્પોનો ઉપયોગ કરો.",
    address: "મંદિરનું સરનામું",
    phone: "ફોન",
    sendMessage: "સંદેશ મોકલો",
    map: "નકશામાં જુઓ",
    notFoundCode: "404 · પૃષ્ઠ મળ્યું નથી",
    notFoundTitle: "આ પૃષ્ઠ ઉપલબ્ધ નથી",
    notFoundDescription: "આ સરનામે કોઈ પ્રકાશિત માહિતી મળી નથી. કૃપા કરીને સરનામું તપાસો અથવા મંદિર વ્યવસ્થાપક પાસેથી સાચી વેબસાઇટ લિંક મેળવો.",
    returnHome: "મુખ્ય પૃષ્ઠ પર પાછા જાઓ",
    navAria: "મુખ્ય મોબાઇલ નેવિગેશન",
    navHome: "હોમ",
    navTemple: "મંદિર",
    navEvents: "કાર્યક્રમો",
    navGallery: "ગેલેરી",
    navSeva: "સેવા",
    navDarshan: "દર્શન",
    navContact: "સંપર્ક",
  },
};

export function getPublicPageCopy(locale: WebsiteLocale): PublicPageCopy {
  return copyByLocale[locale] ?? copyByLocale.hi;
}
