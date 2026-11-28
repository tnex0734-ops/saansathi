import type { AppLanguage } from "@/types/household";

export interface UIStrings {
  appName: string;
  tagline: string;
  navToday: string;
  navAsk: string;
  navHomeAir: string;
  navImpact: string;
  navCommunity: string;
  navFamily: string;
  navSettings: string;
  demoBannerTitle: string;
  demoBannerSub: string;
  officialAqiUnavailable: string;
  modelledForecastBadge: string;
  stationObservationBadge: string;
  staleBadge: string;
  demoBadge: string;
  todayGreeting: string;
  whatThisMeansTitle: string;
  yourDayAdjustedTitle: string;
  whySeeingThis: string;
  markDone: string;
  loggedBadge: string;
  askTitle: string;
  askSubtitle: string;
  homeAirTitle: string;
  homeAirSubtitle: string;
  impactTitle: string;
  impactSubtitle: string;
  communityTitle: string;
  communitySubtitle: string;
  settingsTitle: string;
  settingsSubtitle: string;
  familyTitle: string;
  familySubtitle: string;
  changeLocation: string;
  refreshData: string;
}

const EN: UIStrings = {
  appName: "Saansathi",
  tagline: "Your family’s everyday guide to cleaner air.",
  navToday: "Today",
  navAsk: "Ask",
  navHomeAir: "Home Air",
  navImpact: "Impact",
  navCommunity: "Community",
  navFamily: "My Family",
  navSettings: "Settings & Sources",
  demoBannerTitle: "DEMO DATA — NOT LIVE",
  demoBannerSub:
    "You are viewing a clearly labelled simulated scenario for demonstration and safety testing. Switch back to live data in Settings or the top bar.",
  officialAqiUnavailable: "Official CPCB AQI unavailable",
  modelledForecastBadge: "Modelled forecast",
  stationObservationBadge: "Station observation",
  staleBadge: "Stale data",
  demoBadge: "Demo fixture",
  todayGreeting: "Daily Air Plan",
  whatThisMeansTitle: "What this means for your family",
  yourDayAdjustedTitle: "Your day, adjusted",
  whySeeingThis: "Why am I seeing this?",
  markDone: "Mark done",
  loggedBadge: "Logged",
  askTitle: "Ask Saansathi",
  askSubtitle:
    "Plain-language guidance grounded in your current air context and approved safety evidence.",
  homeAirTitle: "Home Air",
  homeAirSubtitle:
    "Source control first, cleaner-air ventilation when feasible, and supplemental filtration.",
  impactTitle: "Family Impact",
  impactSubtitle:
    "Honest behaviour proxies you chose to log—never invented health scores or emissions guesses.",
  communityTitle: "Community Actions",
  communitySubtitle:
    "Small, practical neighbourhood steps you can log alongside clearly labelled demo benchmarks.",
  settingsTitle: "Settings & Sources",
  settingsSubtitle:
    "Location, language, live provider provenance, local privacy, and data reset controls.",
  familyTitle: "My Family Routine",
  familySubtitle:
    "Tell Saansathi your daily timings and home setup—no names or medical diagnoses required.",
  changeLocation: "Change location",
  refreshData: "Refresh",
};

const HI: UIStrings = {
  appName: "साँससाथी",
  tagline: "आपके परिवार के लिए साफ़ हवा की रोज़मर्रा की मार्गदर्शिका।",
  navToday: "आज",
  navAsk: "पूछें",
  navHomeAir: "घर की हवा",
  navImpact: "प्रभाव",
  navCommunity: "समुदाय",
  navFamily: "मेरा परिवार",
  navSettings: "सेटिंग्स व स्रोत",
  demoBannerTitle: "DEMO DATA — NOT LIVE (डेमो डेटा — लाइव नहीं)",
  demoBannerSub:
    "आप सुरक्षा जाँच और प्रदर्शन के लिए एक सिम्युलेटेड परिदृश्य देख रहे हैं। सेटिंग्स या ऊपर बार से लाइव डेटा पर लौटें।",
  officialAqiUnavailable: "आधिकारिक CPCB AQI उपलब्ध नहीं",
  modelledForecastBadge: "मॉडल पूर्वानुमान",
  stationObservationBadge: "स्टेशन माप",
  staleBadge: "पुराना डेटा",
  demoBadge: "डेमो फ़िक्स्चर",
  todayGreeting: "आज की वायु योजना",
  whatThisMeansTitle: "आपके परिवार के लिए इसका क्या अर्थ है",
  yourDayAdjustedTitle: "आपका दिन, हवा के अनुसार",
  whySeeingThis: "यह सलाह क्यों दिख रही है?",
  markDone: "पूर्ण चिह्नित करें",
  loggedBadge: "दर्ज",
  askTitle: "साँससाथी से पूछें",
  askSubtitle:
    "आपके वर्तमान डेटा और प्रमाण-आधारित सुरक्षा नियमों पर आधारित सरल उत्तर।",
  homeAirTitle: "घर की हवा",
  homeAirSubtitle:
    "पहले धुआँ स्रोत कम करें, फिर सुरक्षित वेंटिलेशन और सहायक फ़िल्टरेशन अपनाएँ।",
  impactTitle: "परिवार का प्रभाव",
  impactSubtitle:
    "केवल आपके द्वारा दर्ज व्यवहार-आधारित गणनाएँ—कोई काल्पनिक स्वास्थ्य या उत्सर्जन दावा नहीं।",
  communityTitle: "सामुदायिक कदम",
  communitySubtitle:
    "आस-पड़ोस के छोटे, व्यावहारिक कदम—डेमो संख्याएँ स्पष्ट रूप से चिह्नित हैं।",
  settingsTitle: "सेटिंग्स और स्रोत",
  settingsSubtitle:
    "स्थान, भाषा, डेटा स्रोत स्थिति, गोपनीयता और डेटा रीसेट नियंत्रण।",
  familyTitle: "परिवार की दिनचर्या",
  familySubtitle:
    "दैनिक समय और घर की जानकारी चुनें—नाम या बीमारी का विवरण नहीं मांगा जाता।",
  changeLocation: "स्थान बदलें",
  refreshData: "रीफ़्रेश",
};

export function getStrings(language: AppLanguage): UIStrings {
  return language === "hi" ? HI : EN;
}
