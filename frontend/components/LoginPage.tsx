"use client";

import React, { useState, useEffect } from "react";
import {
  ArrowRight,
  AlertCircle,
  PhoneCall,
  ExternalLink,
  ChevronDown,
  CheckCircle2,
  Lock,
  Loader2,
  Search,
  Sparkles,
  Compass
} from "lucide-react";
import { Language, useLanguage } from "../lib/i18n";
import { loginUser } from "../lib/api";
import { signInWithGoogleAuth, sendPhoneOtp, verifyPhoneOtp } from "../lib/firebase";

interface LoginPageProps {
  onLoginSuccess: (user: any, targetTab?: string) => void;
  onCancel?: () => void;
  theme?: "light" | "dark";
  onToggleTheme?: () => void;
  language?: Language;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  onLoginSuccess,
  onCancel,
  theme: propTheme,
  onToggleTheme,
  language: propLanguage,
}) => {
  const context = useLanguage();
  const language = propLanguage || context?.language || "en";
  const setLanguage = context?.setLanguage || (() => {});
  const isHi = language === "hi";

  const [localTheme, setLocalTheme] = useState<"light" | "dark">("light");
  const [activeTab, setActiveTab] = useState<"ROLES" | "ALL_PAGES" | "PHONE_OTP" | "GMAIL" | "EMAIL">("ROLES");
  const [isLangOpen, setIsLangOpen] = useState(false);
  const [pageSearch, setPageSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");

  // Form states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("demo123");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Phone OTP States
  const [phoneNumber, setPhoneNumber] = useState("+91 98710 24000");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [verificationId, setVerificationId] = useState<string | null>(null);
  const [otpSuccessMessage, setOtpSuccessMessage] = useState<string | null>(null);
  const [selectedOtpRole, setSelectedOtpRole] = useState<string>("DONOR");

  // Sync theme with prop or localStorage
  useEffect(() => {
    if (propTheme) {
      setLocalTheme(propTheme);
      document.documentElement.classList.toggle("dark", propTheme === "dark");
    } else if (typeof window !== "undefined") {
      const saved = localStorage.getItem("apna_aahar_theme") as "light" | "dark" | null;
      const next = saved === "dark" ? "dark" : "light";
      setLocalTheme(next);
      document.documentElement.classList.toggle("dark", next === "dark");
    }
  }, [propTheme]);

  const handleToggleTheme = () => {
    if (onToggleTheme) {
      onToggleTheme();
      setLocalTheme((prev) => (prev === "light" ? "dark" : "light"));
    } else {
      const next = localTheme === "light" ? "dark" : "light";
      setLocalTheme(next);
      localStorage.setItem("apna_aahar_theme", next);
      document.documentElement.classList.toggle("dark", next === "dark");
    }
  };

  // Role accounts matching exact reference visual data & labels
  const roleAccounts = [
    {
      role: "ADMIN",
      tag: isHi ? "केंद्रीय संचालन व्यवस्थापक" : "CENTRAL OPERATIONS ADMIN",
      tagBg: "bg-[#FEF3D6] dark:bg-[#3D2E14]",
      tagText: "text-[#B45309] dark:text-[#FBBF24]",
      cardBg: "bg-[#FFFDF7] dark:bg-[#1C1914]",
      cardBorder: "border-[#F6E9C9] dark:border-[#3E3420]",
      name: isHi ? "आरव शर्मा (संचालन प्रमुख)" : "Aarav Sharma (Operations Lead)",
      org: isHi ? "केंद्रीय रसोई परिचालन केंद्र" : "Central Kitchen Operations",
      desc: isHi
        ? "पूर्ण कमान कंसोल, मिलान इंजन, लाइव बैच रजिस्ट्री, और सीएसआर ऑडिट।"
        : "Full operations console, matching engine, live batch registry, and CSR audit.",
      email: "aarav.ops@aapkaaahar.in",
    },
    {
      role: "DONOR",
      tag: isHi ? "खाद्य विक्रेता / पार्टी आयोजक" : "FOOD SELLER / PARTY ORGANIZER",
      tagBg: "bg-[#FDE8EE] dark:bg-[#3D1A27]",
      tagText: "text-[#C2185B] dark:text-[#F472B6]",
      cardBg: "bg-[#FDF9FA] dark:bg-[#201419]",
      cardBorder: "border-[#F9DCE3] dark:border-[#421D2C]",
      name: "Vikramaditya Singhania",
      org: isHi ? "ग्रैंड क्रिस्टल बैंक्वेट एवं कन्वेंशन" : "Grand Crystal Banquet & Convention",
      desc: isHi
        ? "एक-संदेश अधिशेष रिपोर्टिंग, उपस्थिति ड्रॉपआउट एमएल प्रिडिक्टर, और आईओटी कैमरे।"
        : "One-message surplus reporting, attendance dropout ML predictor, and IoT cameras.",
      email: "banquet@crystalgrand.in",
    },
    {
      role: "RECEIVER",
      tag: isHi ? "सत्यापित एनजीओ प्राप्तकर्ता" : "VERIFIED NGO RECEIVER",
      tagBg: "bg-[#E3F7E8] dark:bg-[#183622]",
      tagText: "text-[#15803D] dark:text-[#4ADE80]",
      cardBg: "bg-[#F8FDF9] dark:bg-[#132016]",
      cardBorder: "border-[#D5F2DC] dark:border-[#1E3E26]",
      name: "Sunita Deshmukh",
      org: isHi ? "आहार मित्र फाउंडेशन (एनजीओ ए)" : "Aahar Mitra Foundation (NGO A)",
      desc: isHi
        ? "लाइव भुखमरी मांग प्रबंधन, 5–20 किमी वॉटरफॉल दावे, और क्यूआर पासपोर्ट स्कैन।"
        : "Live hunger demand management, 5–20km waterfall claims, and QR passport scan.",
      email: "sunita@aaharmitra.org",
    },
    {
      role: "VOLUNTEER",
      tag: isHi ? "रैपिड कूरियर चालक" : "RAPID COURIER DRIVER",
      tagBg: "bg-[#E1EFFE] dark:bg-[#182C48]",
      tagText: "text-[#1D4ED8] dark:text-[#60A5FA]",
      cardBg: "bg-[#F8FAFD] dark:bg-[#131C28]",
      cardBorder: "border-[#D5E6FA] dark:border-[#1E3452]",
      name: "Rahul Sharma",
      org: isHi ? "रैपिड स्वयंसेवक कूरियर बेड़ा" : "Rapid Volunteer Courier Fleet",
      desc: isHi
        ? "5-चरणीय सत्यापित मार्ग वेपॉइंट, जीपीएस ट्रैकर, और optical handover QR scan."
        : "5-step verified route waypoints, GPS tracker, and optical handover QR scan.",
      email: "rahul.rescue@aahar.org",
    },
  ];

  // All 30 connected modules and functional pages across the platform
  const allConnectedPages = [
    {
      id: "overview",
      name: isHi ? "कमांड टॉवर अवलोकन" : "Operations Command Overview",
      category: "Operations",
      role: "ADMIN",
      desc: isHi ? "इंटरएक्टिव लाइव मैप, वास्तविक समय अलर्ट, और 24-घंटे का परिचालन मेट्रिक्स।" : "Interactive live operational map, real-time alerts, and 24-hour command metrics.",
      badge: "Core Ops",
      accent: "border-emerald-500/20 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5",
    },
    {
      id: "batches",
      name: isHi ? "लाइव खाद्य बैच" : "Live Food Batches",
      category: "Operations",
      role: "ADMIN",
      desc: isHi ? "बैच रजिस्ट्री, पोषण विश्लेषण, थर्मो-सेंसरी लाइव डेटा और लाइफस्पैन टाइमर।" : "Real-time surplus batch registry, nutritional profiling, sensor alerts, and shelf life.",
      badge: "Registry",
      accent: "border-amber-500/20 text-amber-600 dark:text-amber-400 bg-amber-500/5",
    },
    {
      id: "report",
      name: isHi ? "अधिशेष भोजन रिपोर्ट करें" : "Report Food Surplus",
      category: "Operations",
      role: "DONOR",
      desc: isHi ? "संस्थानों, होटलों और बैंक्वेट्स के लिए स्मार्ट 1-क्लिक अधिशेष दान फॉर्म।" : "Fast intake form for banquets, kitchens, and donors with smart time decay.",
      badge: "Donor Intake",
      accent: "border-rose-500/20 text-rose-600 dark:text-rose-400 bg-rose-500/5",
    },
    {
      id: "dispatch",
      name: isHi ? "रीयल-टाइम डिस्पैच ट्रैकर" : "Real-Time Dispatch Tracker",
      category: "Logistics",
      role: "VOLUNTEER",
      desc: isHi ? "लाइव कूरियर रूटिंग, जीपीएस वेपॉइंट्स, रनर असाइनमेंट और डुअल क्यूआर हैंडओवर।" : "Live GPS runner tracking, geofenced waypoints, runner assignment, and dual QR handover.",
      badge: "Transit",
      accent: "border-blue-500/20 text-blue-600 dark:text-blue-400 bg-blue-500/5",
    },
    {
      id: "matching",
      name: isHi ? "7-फैक्टर एल्गोरिथम मिलान" : "Algorithmic Receiver Matching",
      category: "AI & Allocation",
      role: "ADMIN",
      desc: isHi ? "दूरी, क्षमता, आहार, थर्मल विंडो और तत्परता पर आधारित स्वचालित 7-कारक स्कोरिंग।" : "7-factor weighted scoring for optimal shelter matching & priority allocation.",
      badge: "ML Engine",
      accent: "border-purple-500/20 text-purple-600 dark:text-purple-400 bg-purple-500/5",
    },
    {
      id: "receivers",
      name: isHi ? "सत्यापित एनजीओ और शेल्टर" : "Verified Receivers & NGOs",
      category: "Receivers",
      role: "RECEIVER",
      desc: isHi ? "एनजीओ डायरेक्टरी, वास्तविक मांग लॉग, 5-20 किमी टियर वाटरफॉल और क्षमता।" : "NGO directory, live beneficiary headcounts, storage capabilities, and claim queues.",
      badge: "Shelters",
      accent: "border-teal-500/20 text-teal-600 dark:text-teal-400 bg-teal-500/5",
    },
    {
      id: "ivr",
      name: isHi ? "आईवीआर स्वचालित फोन डिस्पैच" : "IVR Phone Dispatch Simulator",
      category: "Logistics",
      role: "ADMIN",
      desc: isHi ? "ड्राइवरों और एनजीओ के लिए टेलीकॉम कॉल सिमुलेशन, डीटीएमएफ कीपैड और आवाज घोषणा।" : "Interactive telecom voice dispatch dialer with DTMF key inputs (1-Accept, 2-Decline, 9-Hold).",
      badge: "Telecom Voice",
      accent: "border-indigo-500/20 text-indigo-600 dark:text-indigo-400 bg-indigo-500/5",
    },
    {
      id: "voice",
      name: isHi ? "एआई वॉयस असिस्टेंट" : "Hands-Free Voice Assistant",
      category: "AI & Allocation",
      role: "ADMIN",
      desc: isHi ? "वॉयस-नियंत्रित कमांड टॉवर, लाइव वेवफॉर्म और हैंड्स-फ्री नेविगेशन व स्टेटस क्वेरी।" : "Speech recognition & dynamic audio waveform synthesis for hands-free kitchen ops.",
      badge: "Voice AI",
      accent: "border-cyan-500/20 text-cyan-600 dark:text-cyan-400 bg-cyan-500/5",
    },
    {
      id: "iot",
      name: isHi ? "आईओटी सेंसर टेलीमेट्री स्टेशन" : "IoT Sensor Telemetry Station",
      category: "Hardware / IoT",
      role: "ADMIN",
      desc: isHi ? "डलास DS18B20 तापमान, DHT22 आर्द्रता, HX711 वजन और MQ-4 गैस सेंसर लाइव।" : "Live telemetry from Dallas DS18B20 OneWire, DHT22 humidity, HX711 scales & MQ sensors.",
      badge: "Hardware",
      accent: "border-emerald-500/20 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5",
    },
    {
      id: "vision",
      name: isHi ? "एआई विजन ताजगी निरीक्षण" : "AI Vision Freshness Inspection",
      category: "AI & Allocation",
      role: "ADMIN",
      desc: isHi ? "मशीन विजन गुणवत्ता स्कोरिंग, डिस्कलरेशन डिटेक्शन और ताजगी क्लासिफिकेशन।" : "Real-time visual spoilage detection, texture analysis, and freshness categorization.",
      badge: "Vision ML",
      accent: "border-pink-500/20 text-pink-600 dark:text-pink-400 bg-pink-500/5",
    },
    {
      id: "prediction",
      name: isHi ? "उपस्थिति एवं अपव्यय पूर्वानुमान" : "Attendance & Spoilage Prediction",
      category: "AI & Allocation",
      role: "DONOR",
      desc: isHi ? "इवेंट में उपस्थिति ड्रॉपआउट और भोजन अपव्यय का अग्रिम एमएल पूर्वानुमान।" : "Random Forest & XGBoost model predicting attendance dropouts and surplus risk.",
      badge: "Predictive",
      accent: "border-orange-500/20 text-orange-600 dark:text-orange-400 bg-orange-500/5",
    },
    {
      id: "cvrp",
      name: isHi ? "सीवीआरपी मल्टी-ड्रॉप रूटिंग" : "CVRP Multi-Drop Route Engine",
      category: "Logistics",
      role: "VOLUNTEER",
      desc: isHi ? "कैपेसिटेटेड वाहन रूटिंग, तापमान बाधाएं और बहु-गंतव्य क्लस्टर डिलीवरी।" : "Capacitated vehicle routing optimization with thermal holding time windows.",
      badge: "Routing",
      accent: "border-sky-500/20 text-sky-600 dark:text-sky-400 bg-sky-500/5",
    },
    {
      id: "clusters",
      name: isHi ? "भौगोलिक क्लस्टर वॉटरफॉल" : "Geographic Cluster Cascade",
      category: "Logistics",
      role: "ADMIN",
      desc: isHi ? "5 किमी, 10 किमी, 15 किमी, 20 किमी त्रिज्या टियर वॉटरफॉल और ऑटो-एस्केलेशन।" : "Geofence cascade engine with 4-tier ring escalation to prevent food spoilage.",
      badge: "Cascade",
      accent: "border-blue-500/20 text-blue-600 dark:text-blue-400 bg-blue-500/5",
    },
    {
      id: "passport",
      name: isHi ? "डिजिटल खाद्य सुरक्षा पासपोर्ट" : "Digital Food Safety Passport",
      category: "Compliance",
      role: "ADMIN",
      desc: isHi ? "क्रिप्टोग्राफिक बैच हैश, एफएसएसएआई प्रमाणन, कोल्ड-चेन ऑडिट और क्यूआर कोड।" : "Immutable batch ledger, FSSAI quality verification, thermal log, and QR provenance.",
      badge: "FSSAI Audit",
      accent: "border-violet-500/20 text-violet-600 dark:text-violet-400 bg-violet-500/5",
    },
    {
      id: "esg",
      name: isHi ? "ईएसजी प्रभाव एवं कार्बन लेजर" : "ESG Impact & Carbon Ledger",
      category: "Compliance",
      role: "ADMIN",
      desc: isHi ? "स्कोप्-1, 2, 3 कार्बन बचत, बचाए गए भोजन का मीथेन ऑफ़सेट और सीएसआर रिपोर्ट।" : "GHG protocol calculations, Scope-3 avoided emissions, water saved & BRSR exports.",
      badge: "Sustainability",
      accent: "border-emerald-500/20 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5",
    },
    {
      id: "circular",
      name: isHi ? "परिपत्र द्वितीयक बाज़ार" : "Circular Secondary Marketplace",
      category: "Kitchen & FPU",
      role: "ADMIN",
      desc: isHi ? "अति-अधिशेष भोजन को सुरक्षित पशु आहार, बायो-कंपोस्ट और बायो-गैस में परिवर्तित करना।" : "Secondary market routing for animal feed, biogas conversion, and industrial composting.",
      badge: "Upcycling",
      accent: "border-lime-500/20 text-lime-600 dark:text-lime-400 bg-lime-500/5",
    },
    {
      id: "planner",
      name: isHi ? "रेसिपी एवं उत्पादन योजनाकार" : "Recipe & Production Planner",
      category: "Kitchen & FPU",
      role: "DONOR",
      desc: isHi ? "सामग्री अनुपात अनुकूलन, बैच आकार योजना और संस्थागत रसोई अपव्यय नियंत्रण।" : "Ingredient ratio optimizer, portion sizing calculator, and prep waste minimization.",
      badge: "Kitchen Ops",
      accent: "border-yellow-500/20 text-yellow-600 dark:text-yellow-400 bg-yellow-500/5",
    },
    {
      id: "fpu",
      name: isHi ? "खाद्य प्रसंस्करण इकाई (FPU)" : "Food Processing Unit (FPU)",
      category: "Kitchen & FPU",
      role: "ADMIN",
      desc: isHi ? "मशीन ओईई, डाउनटाइम प्रिडिक्शन, बैच स्टरलाइजेशन और शेल्फ-लाइफ एक्सटेंशन।" : "Industrial processing OEE, machine downtime telemetry, dehydration, and canning lines.",
      badge: "Processing",
      accent: "border-orange-500/20 text-orange-600 dark:text-orange-400 bg-orange-500/5",
    },
    {
      id: "analytics",
      name: isHi ? "परिचालन विश्लेषण कमांड" : "Operations & Analytics Command",
      category: "Operations",
      role: "ADMIN",
      desc: isHi ? "ऐतिहासिक प्रवृत्तियां, समय-वार अधिशेष पैटर्न, एनजीओ पूर्ति दर और प्रदर्शन मेट्रिक्स।" : "Longitudinal food recovery velocity, regional redistribution heatmaps, and KPIs.",
      badge: "Analytics",
      accent: "border-sky-500/20 text-sky-600 dark:text-sky-400 bg-sky-500/5",
    },
    {
      id: "integrations",
      name: isHi ? "हार्डवेयर एवं सिस्टम एकीकरण" : "System & Hardware Integrations",
      category: "Hardware / IoT",
      role: "ADMIN",
      desc: isHi ? "ईएसपी32 एज एआई टेलीमेट्री, मॉस्किटो एमक्यूटीटी ब्रोकर, होम असिस्टेंट और वेबहुक।" : "MQTT broker bridge, ESP32 Edge AI telemetry, Home Assistant webhooks, and REST API.",
      badge: "IoT Bridge",
      accent: "border-slate-500/20 text-slate-600 dark:text-slate-400 bg-slate-500/5",
    },
    {
      id: "events",
      name: isHi ? "संस्थागत कार्यक्रम कैलेंडर" : "Institutional Events Calendar",
      category: "Operations",
      role: "DONOR",
      desc: isHi ? "बैंक्वेट बुकिंग, अनुमानित अतिथि संख्या और अग्रिम भोजन आवंटन शेड्यूलिंग।" : "Institutional banquet schedules, expected headcount, and scheduled intake windows.",
      badge: "Schedules",
      accent: "border-amber-500/20 text-amber-600 dark:text-amber-400 bg-amber-500/5",
    },
    {
      id: "restaurants",
      name: isHi ? "वाणिज्यिक एवं रेस्तरां पोर्टल" : "Commercial & Restaurant Portal",
      category: "Operations",
      role: "DONOR",
      desc: isHi ? "होटल, कैफे और वाणिज्यिक रसोई के लिए शाम के अधिशेष का तत्काल डिस्काउंट या दान।" : "Commercial kitchen surplus logging, end-of-day flash distribution, and tax receipts.",
      badge: "Commercial",
      accent: "border-emerald-500/20 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5",
    },
    {
      id: "dashboard",
      name: isHi ? "एसआईएच कार्यकारी कमांड टॉवर" : "SIH Executive Operations Command",
      category: "SIH Executive Suite",
      role: "ADMIN",
      desc: isHi ? "स्मार्ट इंडिया हैकाथॉन व्यापक डैशबोर्ड - समग्र आपूर्ति श्रृंखला नियंत्रण।" : "End-to-end hackathon command board tracking institutional kitchen metrics.",
      badge: "SIH Suite",
      accent: "border-rose-500/20 text-rose-600 dark:text-rose-400 bg-rose-500/5",
    },
    {
      id: "demand",
      name: isHi ? "एसआईएच मांग पूर्वानुमान" : "SIH Demand Forecasting",
      category: "SIH Executive Suite",
      role: "ADMIN",
      desc: isHi ? "समय-श्रृंखला भोजन मांग मॉडल, मौसमी और शैक्षणिक कैलेंडर समायोजन।" : "Time-series predictive kitchen forecasting incorporating holiday and climate variables.",
      badge: "SIH Suite",
      accent: "border-purple-500/20 text-purple-600 dark:text-purple-400 bg-purple-500/5",
    },
    {
      id: "inventory",
      name: isHi ? "एसआईएच कच्चा माल एवं अपव्यय ऑडिट" : "SIH Raw Material & 5-Tier Waste",
      category: "SIH Executive Suite",
      role: "ADMIN",
      desc: isHi ? "कच्चे माल का नुकसान, भंडारण क्षरण और 5-स्तरीय अपव्यय वर्गीकरण।" : "Ingredient shrinkage tracking, storage shelf losses, and 5-tier audit reports.",
      badge: "SIH Suite",
      accent: "border-amber-500/20 text-amber-600 dark:text-amber-400 bg-amber-500/5",
    },
    {
      id: "quality",
      name: isHi ? "एसआईएच गुणवत्ता एवं एफएसएसएआई होल्डिंग" : "SIH Food Quality & Holding (FSSAI)",
      category: "SIH Executive Suite",
      role: "ADMIN",
      desc: isHi ? "गर्म व ठंडे खाद्य पदार्थों के लिए तापमान अनुपालन और स्वच्छता स्कोरिंग।" : "Critical control point temperature telemetry and FSSAI regulation adherence.",
      badge: "SIH Suite",
      accent: "border-teal-500/20 text-teal-600 dark:text-teal-400 bg-teal-500/5",
    },
    {
      id: "redistribution",
      name: isHi ? "एसआईएच अधिशेष पूल और लॉजिस्टिक्स" : "SIH Pooled Logistics & Redistribution",
      category: "SIH Executive Suite",
      role: "ADMIN",
      desc: isHi ? "संस्थागत रसोई और शेल्टरों के बीच संयुक्त लॉजिस्टिक्स और रूट शेयरिंग।" : "Multi-depot aggregated pickup pooling with cold-chain verified transport.",
      badge: "SIH Suite",
      accent: "border-blue-500/20 text-blue-600 dark:text-blue-400 bg-blue-500/5",
    },
    {
      id: "sustainability",
      name: isHi ? "एसआईएच ईएसजी अनुपालन लेजर" : "SIH ESG Compliance & Ledger",
      category: "SIH Executive Suite",
      role: "ADMIN",
      desc: isHi ? "संस्थागत अपशिष्ट न्यूनीकरण मीथेन बचत और पर्यावरण अनुपालन।" : "Corporate ESG accounting, verified CO2e abatements, and water footprint ledger.",
      badge: "SIH Suite",
      accent: "border-emerald-500/20 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5",
    },
    {
      id: "reports",
      name: isHi ? "एसआईएच संस्थागत ऑडिट रिपोर्ट" : "SIH Institutional Audit Reports",
      category: "SIH Executive Suite",
      role: "ADMIN",
      desc: isHi ? "सरकारी और संस्थागत रसोई के लिए निर्यात योग्य विस्तृत पीडीएफ/सीएसवी ऑडिट।" : "Regulatory export dossiers, FSSAI compliance sheets, and quarterly waste reviews.",
      badge: "SIH Suite",
      accent: "border-indigo-500/20 text-indigo-600 dark:text-indigo-400 bg-indigo-500/5",
    },
    {
      id: "admin",
      name: isHi ? "एसआईएच शासन एवं भूमिका प्रशासन" : "SIH Governance & Administration",
      category: "SIH Executive Suite",
      role: "ADMIN",
      desc: isHi ? "उपयोगकर्ता अनुमतियां, सिस्टम नीतियां, लॉग और सुरक्षा विन्यास।" : "RBAC policy controls, cryptographic audit trail, and multi-tenant security logs.",
      badge: "SIH Suite",
      accent: "border-slate-500/20 text-slate-600 dark:text-slate-400 bg-slate-500/5",
    },
  ];

  const handleExecuteLogin = async (loginEmail: string, role?: string, targetTab?: string) => {
    try {
      setIsLoading(true);
      setErrorMessage(null);
      const res = await loginUser(loginEmail, role);
      onLoginSuccess(res, targetTab);
    } catch {
      // Demo fallback so demo access is instantaneous
      const matched = roleAccounts.find((a) => a.email === loginEmail || a.role === role) || {
        id: "usr-01",
        email: loginEmail,
        name:
          role === "DONOR"
            ? "Vikramaditya Singhania"
            : role === "RECEIVER"
            ? "Sunita Deshmukh"
            : role === "VOLUNTEER"
            ? "Rahul Sharma"
            : "Aarav Sharma",
        role: role || "ADMIN",
        organization: "Central Kitchen Operations",
      };
      onLoginSuccess(matched, targetTab);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setIsLoading(true);
      setErrorMessage(null);
      const googleProfile = await signInWithGoogleAuth();
      const res = await loginUser(googleProfile.email, "DONOR");
      onLoginSuccess({
        ...res,
        name: googleProfile.name,
        email: googleProfile.email,
        authProvider: "google",
      });
    } catch (e: any) {
      setErrorMessage(e.message || "Google authentication failed");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendPhoneOtp = async () => {
    try {
      setIsLoading(true);
      setErrorMessage(null);
      const res = await sendPhoneOtp(phoneNumber);
      setVerificationId(res.verificationId);
      setOtpSent(true);
      setOtpSuccessMessage(res.message);
    } catch (e: any) {
      setErrorMessage(e.message || "Failed to dispatch SMS OTP");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyPhoneOtp = async () => {
    try {
      setIsLoading(true);
      setErrorMessage(null);
      const userProfile = await verifyPhoneOtp(
        verificationId || "demo-vid",
        otpCode,
        phoneNumber,
        selectedOtpRole
      );
      const res = await loginUser(userProfile.email, selectedOtpRole);
      onLoginSuccess({
        ...res,
        ...userProfile,
      });
    } catch (e: any) {
      setErrorMessage(e.message || "Invalid OTP verification code");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setErrorMessage("Please enter an email address");
      return;
    }
    handleExecuteLogin(email, "ADMIN");
  };

  return (
    <div
      className={`min-h-screen font-['Inter',sans-serif] transition-colors duration-150 ${
        localTheme === "dark" ? "dark bg-[#111113] text-[#F2F2F3]" : "bg-[#F7F6F3] text-[#191919]"
      }`}
    >
      {/* Import Caveat Script Font and Typography */}
      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Manrope:wght@600;700;800&family=Inter:wght@400;500;600;700&display=swap');
      `}</style>

      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 sm:py-5 flex flex-col min-h-screen justify-between gap-3.5">
        {/* =========================================================================
            HEADER NAVIGATION BAR
           ========================================================================= */}
        <header className="flex items-center justify-between gap-4 py-1">
          {/* Left: Brand Logo + Wordmark + Tagline */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0 border border-black/5 dark:border-white/10 bg-white dark:bg-neutral-800 shadow-2xs flex items-center justify-center">
              <img
                src="/logo.png"
                alt="Aapka Aahar"
                className="w-full h-full object-cover"
                onError={(e) => {
                  const target = e.currentTarget;
                  target.style.display = "none";
                  if (target.parentElement) {
                    target.parentElement.innerHTML = `
                      <svg viewBox="0 0 40 40" class="w-6 h-6" fill="none">
                        <circle cx="20" cy="14" r="5" fill="#E65100"/>
                        <circle cx="13" cy="22" r="4.5" fill="#2E7D32"/>
                        <circle cx="27" cy="22" r="4.5" fill="#00838F"/>
                        <path d="M12 30 C15 25, 25 25, 28 30 C25 34, 15 34, 12 30 Z" fill="#C2185B"/>
                      </svg>
                    `;
                  }
                }}
              />
            </div>
            <div>
              <div className="text-[19px] font-extrabold tracking-tight leading-none text-[#191919] dark:text-[#F2F2F3] font-['Manrope',sans-serif]">
                <span>Aapka </span>
                <span className="text-[#C2185B] dark:text-[#F472B6]">Aahar</span>
              </div>
              <div className="text-[10.5px] text-[#78716C] dark:text-[#A1A1AA] font-normal tracking-tight mt-0.5">
                Good food. Less waste. Brighter tomorrows.
              </div>
            </div>
          </div>

          {/* Center: Global Navigation Destination Links */}
          <nav className="hidden md:flex items-center gap-4 text-[10.5px] font-semibold tracking-[0.16em] text-[#57534E] dark:text-[#A1A1AA] uppercase select-none">
            <span>FOOD RESCUE</span>
            <span className="text-[#D6D3D1] dark:text-[#404040]">|</span>
            <span>PEOPLE</span>
            <span className="text-[#D6D3D1] dark:text-[#404040]">|</span>
            <span>IMPACT</span>
          </nav>

          {/* Right: Language Selector & Theme Switcher (Strictly Clean, NO Globe, NO Sun) */}
          <div className="flex items-center gap-2">
            {/* Language Selector: English ⌵ | हिंदी */}
            <div className="relative">
              <div className="flex items-center rounded-xl border border-[#E5E5E5] dark:border-[#303034] bg-white dark:bg-[#1B1B1D] px-2.5 py-1 text-xs font-medium text-[#191919] dark:text-[#F2F2F3] shadow-2xs">
                <button
                  type="button"
                  onClick={() => setIsLangOpen(!isLangOpen)}
                  className="flex items-center gap-1 hover:text-[#C2185B] dark:hover:text-[#F472B6] transition-colors"
                >
                  <span>{language === "hi" ? "हिन्दी" : "English"}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#78716C] dark:text-[#A1A1AA]" />
                </button>
                <span className="mx-2 text-[#D6D3D1] dark:text-[#404040]">|</span>
                <button
                  type="button"
                  onClick={() => setLanguage(language === "en" ? "hi" : "en")}
                  className={`hover:text-[#C2185B] dark:hover:text-[#F472B6] transition-colors ${
                    language === "hi" ? "font-bold text-[#C2185B] dark:text-[#F472B6]" : "text-[#78716C] dark:text-[#A1A1AA]"
                  }`}
                >
                  {language === "hi" ? "English" : "हिंदी"}
                </button>
              </div>

              {/* Dropdown Options */}
              {isLangOpen && (
                <div className="absolute right-0 mt-1 w-28 bg-white dark:bg-[#1B1B1D] border border-[#E2DEDC] dark:border-[#303034] rounded-xl shadow-lg py-1 z-30">
                  <button
                    type="button"
                    onClick={() => { setLanguage("en"); setIsLangOpen(false); }}
                    className={`w-full text-left px-3 py-1.5 text-xs ${language === "en" ? "font-bold text-[#C2185B] dark:text-[#F472B6]" : "text-[#191919] dark:text-[#F2F2F3] hover:bg-neutral-50 dark:hover:bg-neutral-800"}`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => { setLanguage("hi"); setIsLangOpen(false); }}
                    className={`w-full text-left px-3 py-1.5 text-xs ${language === "hi" ? "font-bold text-[#C2185B] dark:text-[#F472B6]" : "text-[#191919] dark:text-[#F2F2F3] hover:bg-neutral-50 dark:hover:bg-neutral-800"}`}
                  >
                    हिन्दी
                  </button>
                </div>
              )}
            </div>

            {/* Theme Switcher: Text pill without sun illustration (Exception 6) */}
            <button
              type="button"
              onClick={handleToggleTheme}
              className="flex items-center px-2.5 py-1 rounded-xl border border-[#E5E5E5] dark:border-[#303034] bg-white dark:bg-[#1B1B1D] text-[#191919] dark:text-[#F2F2F3] text-xs font-medium hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors shadow-2xs"
            >
              <span>{localTheme === "dark" ? "Dark Mode" : "Light Mode"}</span>
            </button>
          </div>
        </header>

        {/* =========================================================================
            HERO SECTION: Left Copy + Right Food Photography Composition
           ========================================================================= */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center py-1">
          {/* Left Column: Two-line heading with berry brand name & subtext */}
          <div className="lg:col-span-6 space-y-2.5">
            <div className="text-[11px] font-bold tracking-[0.14em] text-[#78716C] dark:text-[#A1A1AA] uppercase select-none">
              A MORE NOURISHED TOMORROW
            </div>

            <h1 className="font-['Manrope',sans-serif] font-extrabold text-[38px] sm:text-[46px] lg:text-[50px] tracking-[-0.035em] leading-[1.04]">
              <div className="text-[#191919] dark:text-[#F2F2F3]">
                {isHi ? "साइन इन करें" : "Sign in to"}
              </div>
              <div className="text-[#C2185B] dark:text-[#F472B6]">
                Aapka Aahar
              </div>
            </h1>

            <p className="text-[#57534E] dark:text-[#A8A29E] text-[14px] sm:text-[15px] leading-[1.45] max-w-lg font-normal">
              {isHi
                ? "खाद्य विक्रेताओं, सत्यापित गैर-सरकारी संगठनों, कूरियर स्वयंसेवकों और केंद्रीय संचालन हेतु भूमिका-आधारित पहुंच।"
                : "Role-segregated access for Food Sellers, Verified NGOs, Courier Volunteers, and Central Operations."}
            </p>
          </div>

          {/* Right Column: Composite Food Photo, Handwritten script & Peach Card */}
          <div className="lg:col-span-6 flex items-center justify-start lg:justify-end gap-3 sm:gap-4 relative">
            {/* Handwritten script message placed dynamically behind/beside photo */}
            <div
              className="hidden sm:block select-none relative -mr-1 z-10"
              style={{ transform: "rotate(-5deg)" }}
            >
              <div className="font-['Caveat',cursive] text-[26px] sm:text-[30px] lg:text-[32px] leading-[1.1] text-[#292524] dark:text-[#E7E5E4] text-right">
                Good food<br />
                finds a better<br />
                <span className="relative inline-block">
                  place.
                  {/* Subtle red hand-drawn underline */}
                  <svg
                    className="absolute -bottom-1 left-0 w-full h-2 text-[#C2185B] dark:text-[#F472B6]"
                    viewBox="0 0 100 10"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M 2 5 Q 50 11 98 4"
                      stroke="currentColor"
                      strokeWidth="2.8"
                      fill="transparent"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </div>
            </div>

            {/* Food photo composition with organic crop & decorative artwork */}
            <div className="relative shrink-0">
              {/* Decorative green botanical leaf branch above top right of photo */}
              <div className="absolute -top-6 -right-2 z-10 pointer-events-none">
                <svg className="w-9 h-12 text-[#86A789] dark:text-[#94B49F]" viewBox="0 0 44 56" fill="currentColor">
                  <path d="M22 54 C22 36 22 18 22 4" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
                  <path d="M22 28 C26 18 38 14 42 16 C42 26 34 34 22 28 Z" opacity="0.9" />
                  <path d="M22 18 C16 10 6 8 2 12 C4 20 12 24 22 18 Z" opacity="0.85" />
                </svg>
              </div>

              {/* Soft cream pill/blob behind bottom-left corner */}
              <div className="absolute -bottom-2 -left-2 w-14 h-14 rounded-[18px] bg-[#F5EFE6] dark:bg-[#2B251E] -z-10" />

              {/* Exact High-Res Food Photography Crop */}
              <div className="relative rounded-t-[26px] rounded-br-[26px] rounded-bl-[14px] overflow-hidden shadow-sm border border-white/60 dark:border-white/10 w-[190px] sm:w-[220px] lg:w-[235px] h-[145px] sm:h-[160px] lg:h-[168px] bg-[#EDE9E3]">
                <img
                  src="/hero-food.png"
                  alt="Wholesome catered food trays ready for rescue"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>


          </div>
        </section>

        {/* =========================================================================
            AUTHENTICATION METHOD STRIP (Clean Typography, NO Large Icons - Exception 3)
           ========================================================================= */}
        <div className="bg-white dark:bg-[#1B1B1D] border border-[#EBE8E4] dark:border-[#303034] rounded-[18px] p-1.5 shadow-[0_2px_10px_rgba(0,0,0,0.02)] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1.5">
          {[
            { id: "ROLES", label: isHi ? "1-क्लिक भूमिकाएं" : "1-Click Roles", sub: isHi ? "भूमिका द्वारा त्वरित पहुंच" : "Quick access by role" },
            { id: "ALL_PAGES", label: isHi ? "सभी 30+ पेज" : "All 30+ Pages", sub: isHi ? "सीधा किसी भी पेज पर जाएं" : "Direct access to all modules" },
            { id: "PHONE_OTP", label: isHi ? "फ़ोन सत्यापन" : "Phone verification", sub: isHi ? "मोबाइल नंबर से लॉगिन" : "Login with mobile number" },
            { id: "GMAIL", label: isHi ? "जीमेल प्रमाणन" : "Gmail Auth", sub: isHi ? "गूगल के साथ जारी रखें" : "Continue with Google" },
            { id: "EMAIL", label: isHi ? "एक्सेस कुंजी" : "Access Key", sub: isHi ? "अपनी एक्सेस कुंजी का उपयोग करें" : "Use your access key" },
          ].map((tab, idx) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`p-2.5 sm:p-3 rounded-[13px] text-left transition-all duration-150 flex flex-col justify-center ${
                  isActive
                    ? "bg-[#191919] text-white dark:bg-[#F2F2F3] dark:text-[#191919] shadow-sm"
                    : "bg-transparent text-[#191919] dark:text-[#F2F2F3] hover:bg-neutral-50 dark:hover:bg-neutral-800/60"
                } ${idx < 4 ? "lg:border-r lg:border-[#EBE8E4] dark:lg:border-[#303034]" : ""}`}
              >
                <div className={`text-[12.5px] sm:text-[13.5px] font-bold font-['Manrope',sans-serif] ${
                  isActive ? "text-white dark:text-[#191919]" : "text-[#191919] dark:text-[#F2F2F3]"
                }`}>
                  {tab.label}
                </div>
                <div className={`text-[10.5px] sm:text-[11.5px] mt-0.5 ${
                  isActive ? "text-[#A3A3A3] dark:text-[#525252]" : "text-[#78716C] dark:text-[#A1A1AA]"
                }`}>
                  {tab.sub}
                </div>
              </button>
            );
          })}
        </div>

        {/* Global Error Notice if any */}
        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* =========================================================================
            TAB 1: OPERATIONAL ROLE SELECTOR (2-Column, 4-Card Grid)
           ========================================================================= */}
        {activeTab === "ROLES" && (
          <div className="bg-white dark:bg-[#1B1B1D] border border-[#EBE8E4] dark:border-[#303034] rounded-[22px] p-5 sm:p-6 shadow-[0_2px_14px_rgba(0,0,0,0.02)]">
            {/* Header: Title + Instant Login Badge (NO lightning icon - Exception 2) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#EBE8E4] dark:border-[#303034] pb-3.5">
              <div>
                <h2 className="font-['Manrope',sans-serif] font-extrabold text-[20px] sm:text-[23px] text-[#191919] dark:text-[#F2F2F3] tracking-tight">
                  {isHi ? "अपनी परिचालन भूमिका चुनें" : "Select your operational role"}
                </h2>
                <p className="text-[#78716C] dark:text-[#A1A1AA] text-xs mt-0.5">
                  {isHi
                    ? "अपने समर्पित पोर्टल तक पहुंचने के लिए अपनी भूमिका चुनें।"
                    : "Choose your role to access your dedicated portal."}
                </p>
              </div>

              {/* Instant login pill badge without lightning icon */}
              <div className="self-start sm:self-auto bg-[#FDE8EF] dark:bg-[#341622] border border-[#FCD5E2] dark:border-[#4E2234] rounded-[12px] px-3.5 py-1.5">
                <div className="text-[11.5px] font-bold text-[#C2185B] dark:text-[#F472B6] leading-tight">
                  {isHi ? "त्वरित लॉगिन" : "Instant login"}
                </div>
                <div className="text-[10px] text-[#A85875] dark:text-[#FDA4AF] leading-tight mt-0.5">
                  {isHi ? "सेकंड में शुरू करें" : "Get started in seconds"}
                </div>
              </div>
            </div>

            {/* 2-Column, 4-Role Cards Grid (Reclaimed space, NO generic icons - Exception 1) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4 mt-4">
              {roleAccounts.map((acc) => (
                <div
                  key={acc.role}
                  data-role={acc.role}
                  className={`p-4 sm:p-5 rounded-[18px] border ${acc.cardBorder} ${acc.cardBg} hover:shadow-md transition-all duration-150 flex flex-col justify-between group cursor-pointer relative`}
                  onClick={() => handleExecuteLogin(acc.email, acc.role)}
                >

                  <div>
                    {/* Account Name */}
                    <h3 className="font-['Manrope',sans-serif] font-bold text-[17px] sm:text-[18px] text-[#191919] dark:text-[#F2F2F3] tracking-tight">
                      {acc.name}
                    </h3>

                    {/* Organisation Subtitle */}
                    <div className="text-[#78716C] dark:text-[#A1A1AA] text-[12px] font-medium mt-0.5">
                      {acc.org}
                    </div>

                    {/* Description Paragraph */}
                    <p className="text-[#57534E] dark:text-[#D4D4D8] text-[12.5px] sm:text-[13px] leading-relaxed mt-1.5 line-clamp-2">
                      {acc.desc}
                    </p>
                  </div>

                  {/* Card Bottom Row: Email on Left (NO envelope icon - Exception 4), Black Button on Right */}
                  <div className="pt-3 mt-3.5 border-t border-black/5 dark:border-white/5 flex items-center justify-between gap-2">
                    <span className="text-[12px] font-medium text-[#66605B] dark:text-[#A1A1AA] truncate">
                      {acc.email}
                    </span>

                    <button
                      type="button"
                      data-role-btn={acc.role}
                      disabled={isLoading}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleExecuteLogin(acc.email, acc.role);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#191919] text-white dark:bg-[#F2F2F3] dark:text-[#191919] text-xs font-semibold hover:opacity-90 active:scale-[0.98] transition-all shadow-2xs shrink-0"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Entering...</span>
                        </>
                      ) : (
                        <>
                          <span>{isHi ? "पोर्टल में प्रवेश करें" : "Enter portal"}</span>
                          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform duration-140" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Quick-Jump to Functional Modules & All Pages */}
            <div className="mt-5 pt-4 border-t border-[#EBE8E4] dark:border-[#303034]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-2.5">
                <span className="text-[12px] font-semibold text-[#191919] dark:text-[#F2F2F3] flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-[#C2185B] dark:text-[#F472B6]" />
                  <span>{isHi ? "सीधा मॉड्यूल पर जाएं:" : "Quick jump to specific module:"}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab("ALL_PAGES")}
                  className="text-xs font-bold text-[#C2185B] dark:text-[#F472B6] hover:underline inline-flex items-center gap-1 self-start sm:self-auto"
                >
                  <span>{isHi ? "सभी 30+ पेज देखें" : "View all 30+ connected pages"}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "overview", label: "Operations Map", role: "ADMIN" },
                  { id: "batches", label: "Live Batches", role: "ADMIN" },
                  { id: "ivr", label: "IVR Dispatch Dialer", role: "ADMIN" },
                  { id: "voice", label: "AI Voice Assistant", role: "ADMIN" },
                  { id: "matching", label: "7-Factor Matching", role: "ADMIN" },
                  { id: "iot", label: "IoT Telemetry Station", role: "ADMIN" },
                  { id: "esg", label: "ESG Carbon Ledger", role: "ADMIN" },
                  { id: "dashboard", label: "SIH Executive Suite", role: "ADMIN" },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      const acc = roleAccounts.find((a) => a.role === item.role) || roleAccounts[0];
                      handleExecuteLogin(acc.email, item.role, item.id);
                    }}
                    className="px-2.5 py-1 text-[11.5px] font-medium rounded-lg border border-[#EBE8E4] dark:border-[#303034] bg-[#F7F6F3] dark:bg-[#141416] hover:border-[#C2185B] dark:hover:border-[#F472B6] hover:text-[#C2185B] dark:hover:text-[#F472B6] transition-colors"
                  >
                    {item.label} →
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB: ALL CONNECTED PAGES (Complete 30+ Feature Directory)
           ========================================================================= */}
        {activeTab === "ALL_PAGES" && (
          <div className="bg-white dark:bg-[#1B1B1D] border border-[#EBE8E4] dark:border-[#303034] rounded-[22px] p-5 sm:p-7 shadow-[0_2px_14px_rgba(0,0,0,0.02)] space-y-4">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EBE8E4] dark:border-[#303034] pb-4">
              <div>
                <h2 className="font-['Manrope',sans-serif] font-extrabold text-[20px] sm:text-[23px] text-[#191919] dark:text-[#F2F2F3] tracking-tight">
                  {isHi ? "सभी 30+ कनेक्टेड मॉड्यूल एवं पेज" : "All 30+ Connected Platform Modules"}
                </h2>
                <p className="text-[#78716C] dark:text-[#A1A1AA] text-xs mt-0.5">
                  {isHi
                    ? "किसी भी पेज पर 1-क्लिक से सीधे जाएं — स्वचालित भूमिका प्रमाणीकरण के साथ।"
                    : "Jump directly into any module with one click — auto-authenticated with role permissions."}
                </p>
              </div>

              {/* Total count badge */}
              <div className="self-start sm:self-auto bg-[#FDE8EF] dark:bg-[#341622] border border-[#FCD5E2] dark:border-[#4E2234] rounded-[12px] px-3.5 py-1.5 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#C2185B] dark:text-[#F472B6]" />
                <span className="text-[11.5px] font-bold text-[#C2185B] dark:text-[#F472B6]">
                  {allConnectedPages.length} Modules Connected
                </span>
              </div>
            </div>

            {/* Filter Bar: Category Tabs & Search Bar */}
            <div className="flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between">
              {/* Category Pills */}
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "ALL", label: isHi ? "सभी (30)" : "All (30)" },
                  { id: "Operations", label: isHi ? "संचालन" : "Operations" },
                  { id: "AI & Allocation", label: isHi ? "एआई और मिलान" : "AI & ML" },
                  { id: "Logistics", label: isHi ? "लॉजिस्टिक्स व आईवीआर" : "Logistics & IVR" },
                  { id: "Hardware / IoT", label: isHi ? "आईओटी हार्डवेयर" : "Hardware & IoT" },
                  { id: "Kitchen & FPU", label: isHi ? "रसोई व एफपीयू" : "Kitchen & FPU" },
                  { id: "Compliance", label: isHi ? "ईएसजी व सुरक्षा" : "ESG & Safety" },
                  { id: "SIH Executive Suite", label: isHi ? "एसआईएच सुइट" : "SIH Suite" },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      selectedCategory === cat.id
                        ? "bg-[#191919] text-white dark:bg-[#F2F2F3] dark:text-[#191919]"
                        : "bg-[#F7F6F3] dark:bg-[#141416] text-[#78716C] dark:text-[#A1A1AA] hover:text-[#191919] dark:hover:text-[#F2F2F3]"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Real-time search box */}
              <div className="relative w-full md:w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#78716C] dark:text-[#A1A1AA]" />
                <input
                  type="text"
                  value={pageSearch}
                  onChange={(e) => setPageSearch(e.target.value)}
                  placeholder={isHi ? "मॉड्यूल खोजें..." : "Filter pages..."}
                  className="w-full bg-[#F7F6F3] dark:bg-[#141416] border border-[#EBE8E4] dark:border-[#303034] rounded-xl pl-8 pr-3 py-1.5 text-xs text-[#191919] dark:text-[#F2F2F3] focus:outline-none focus:border-[#191919] dark:focus:border-white"
                />
              </div>
            </div>

            {/* Modules Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
              {allConnectedPages
                .filter((p) => {
                  const matchCategory = selectedCategory === "ALL" || p.category === selectedCategory;
                  const q = pageSearch.toLowerCase().trim();
                  const matchQuery = !q || p.name.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q) || p.badge.toLowerCase().includes(q) || p.id.toLowerCase().includes(q);
                  return matchCategory && matchQuery;
                })
                .map((page) => {
                  return (
                    <div
                      key={page.id}
                      onClick={() => {
                        const acc = roleAccounts.find((a) => a.role === page.role) || roleAccounts[0];
                        handleExecuteLogin(acc.email, page.role, page.id);
                      }}
                      className="group p-4 rounded-[16px] border border-[#EBE8E4] dark:border-[#303034] bg-[#FFFDFB] dark:bg-[#151517] hover:border-[#C2185B]/40 dark:hover:border-[#F472B6]/40 hover:shadow-md transition-all duration-150 flex flex-col justify-between cursor-pointer relative"
                    >
                      <div>
                        {/* Top row: Badge & Role Tag */}
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className={`px-2 py-0.5 text-[10px] font-bold rounded-md uppercase tracking-wider border ${page.accent}`}>
                            {page.badge}
                          </span>
                          <span className="text-[10px] font-semibold text-[#78716C] dark:text-[#A1A1AA] uppercase tracking-wider">
                            {page.role}
                          </span>
                        </div>

                        {/* Title */}
                        <h3 className="font-['Manrope',sans-serif] font-bold text-[15px] text-[#191919] dark:text-[#F2F2F3] group-hover:text-[#C2185B] dark:group-hover:text-[#F472B6] transition-colors leading-snug">
                          {page.name}
                        </h3>

                        {/* Description */}
                        <p className="text-[#66605B] dark:text-[#A1A1AA] text-xs leading-relaxed mt-1.5 line-clamp-2">
                          {page.desc}
                        </p>
                      </div>

                      {/* Bottom action button */}
                      <div className="mt-3.5 pt-2.5 border-t border-black/5 dark:border-white/5 flex items-center justify-between text-xs font-semibold text-[#191919] dark:text-[#F2F2F3]">
                        <span className="text-[11px] text-[#78716C] dark:text-[#71717A] font-mono">
                          /{page.id}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[#C2185B] dark:text-[#F472B6] group-hover:translate-x-0.5 transition-transform duration-140">
                          <span>{isHi ? "खोलें" : "Launch"}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 2: PHONE VERIFICATION (SMS OTP)
           ========================================================================= */}
        {activeTab === "PHONE_OTP" && (
          <div className="bg-white dark:bg-[#1B1B1D] border border-[#EBE8E4] dark:border-[#303034] rounded-[22px] p-5 sm:p-7 shadow-[0_2px_14px_rgba(0,0,0,0.02)] space-y-4">
            <div className="border-b border-[#EBE8E4] dark:border-[#303034] pb-3.5">
              <h2 className="font-['Manrope',sans-serif] font-extrabold text-[20px] sm:text-[23px] text-[#191919] dark:text-[#F2F2F3] tracking-tight">
                {isHi ? "फ़ोन नंबर सत्यापन" : "Phone number verification"}
              </h2>
              <p className="text-[#78716C] dark:text-[#A1A1AA] text-xs mt-0.5">
                {isHi
                  ? "अपने भूमिका डैशबोर्ड में प्रवेश करने के लिए एसएमएस के माध्यम से 6-अंकीय ओटीपी प्राप्त करें।"
                  : "Receive a 6-digit OTP via SMS to directly enter your role dashboard."}
              </p>
            </div>

            {otpSuccessMessage && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{otpSuccessMessage}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
              <div>
                <label className="text-[#78716C] dark:text-[#A1A1AA] block text-xs mb-1 font-medium">
                  {isHi ? "सत्र भूमिका चुनें" : "Assign role for session"}
                </label>
                <select
                  value={selectedOtpRole}
                  onChange={(e) => setSelectedOtpRole(e.target.value)}
                  className="w-full bg-white dark:bg-[#1B1B1D] border border-[#E2DEDC] dark:border-[#303034] rounded-xl py-2 px-3 text-xs text-[#191919] dark:text-[#F2F2F3] focus:outline-none focus:border-[#191919] dark:focus:border-white"
                >
                  <option value="DONOR">Food donor (Vikramaditya Singhania)</option>
                  <option value="RECEIVER">Receiving organisation (Sunita Deshmukh)</option>
                  <option value="VOLUNTEER">Courier (Rahul Sharma)</option>
                  <option value="ADMIN">Administration (Aarav Sharma - Operations Lead)</option>
                </select>
              </div>

              <div>
                <label className="text-[#78716C] dark:text-[#A1A1AA] block text-xs mb-1 font-medium">
                  {isHi ? "मोबाइल नंबर" : "Mobile number"}
                </label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="w-full bg-white dark:bg-[#1B1B1D] border border-[#E2DEDC] dark:border-[#303034] rounded-xl py-2 px-3 text-xs text-[#191919] dark:text-[#F2F2F3] focus:outline-none focus:border-[#191919] dark:focus:border-white font-mono"
                />
              </div>
            </div>

            {!otpSent ? (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleSendPhoneOtp}
                  disabled={isLoading}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[11px] bg-[#191919] text-white dark:bg-[#F2F2F3] dark:text-[#191919] text-xs font-semibold hover:opacity-90 transition-opacity"
                >
                  {isLoading ? "Sending OTP..." : "Send OTP"}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="pt-1 space-y-3 max-w-md">
                <div>
                  <label className="text-[#78716C] dark:text-[#A1A1AA] block text-xs mb-1 font-medium">
                    {isHi ? "6-अंकीय ओटीपी दर्ज करें" : "Enter 6-digit verification code"}
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="123456"
                    className="w-full bg-white dark:bg-[#1B1B1D] border border-[#E2DEDC] dark:border-[#303034] rounded-xl py-2 px-3.5 text-center tracking-widest text-base font-mono font-bold"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleVerifyPhoneOtp}
                    disabled={isLoading}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[11px] bg-[#191919] text-white dark:bg-[#F2F2F3] dark:text-[#191919] text-xs font-semibold hover:opacity-90 transition-opacity"
                  >
                    {isLoading ? "Verifying..." : "Verify & Sign in"}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setOtpCode("");
                      setOtpSuccessMessage(null);
                      setErrorMessage(null);
                    }}
                    className="px-3.5 py-2.5 rounded-[11px] border border-[#E2DEDC] dark:border-[#303034] text-xs font-medium text-[#78716C] dark:text-[#A1A1AA] hover:text-[#191919] dark:hover:text-white"
                  >
                    {isHi ? "नंबर बदलें" : "Change number"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
            TAB 3: GMAIL AUTH (Google Sign In)
           ========================================================================= */}
        {activeTab === "GMAIL" && (
          <div className="bg-white dark:bg-[#1B1B1D] border border-[#EBE8E4] dark:border-[#303034] rounded-[22px] p-6 sm:p-8 shadow-[0_2px_14px_rgba(0,0,0,0.02)] text-center space-y-5">
            <div className="border-b border-[#EBE8E4] dark:border-[#303034] pb-3.5 max-w-lg mx-auto">
              <h2 className="font-['Manrope',sans-serif] font-extrabold text-[20px] sm:text-[23px] text-[#191919] dark:text-[#F2F2F3] tracking-tight">
                {isHi ? "Google के साथ साइन इन करें" : "Sign in with Google"}
              </h2>
              <p className="text-[#78716C] dark:text-[#A1A1AA] text-xs mt-0.5">
                {isHi
                  ? "अपने अधिकृत Google कार्यक्षेत्र खाते के साथ प्रमाणित करें।"
                  : "Authenticate directly with your authorized Google workspace account."}
              </p>
            </div>

            <div className="py-4 flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isLoading}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl border border-[#E2DEDC] dark:border-[#303034] bg-white dark:bg-[#1B1B1D] hover:bg-gray-50 dark:hover:bg-neutral-800 text-xs font-semibold transition-colors duration-120 shadow-2xs text-[#191919] dark:text-[#F2F2F3]"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"/>
                  <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.17 0 9.99 0 12s.45 3.83 1.25 5.42l4.03-3.15z"/>
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
                </svg>
                <span>{isLoading ? "Connecting to Google..." : "Continue with Google"}</span>
              </button>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 4: ACCESS KEY AUTHENTICATION
           ========================================================================= */}
        {activeTab === "EMAIL" && (
          <form
            onSubmit={handleFormSubmit}
            className="bg-white dark:bg-[#1B1B1D] border border-[#EBE8E4] dark:border-[#303034] rounded-[22px] p-5 sm:p-7 shadow-[0_2px_14px_rgba(0,0,0,0.02)] space-y-4"
          >
            <div className="border-b border-[#EBE8E4] dark:border-[#303034] pb-3.5">
              <h2 className="font-['Manrope',sans-serif] font-extrabold text-[20px] sm:text-[23px] text-[#191919] dark:text-[#F2F2F3] tracking-tight">
                {isHi ? "एक्सेस कुंजी प्रमाणन" : "Access key authentication"}
              </h2>
              <p className="text-[#78716C] dark:text-[#A1A1AA] text-xs mt-0.5">
                {isHi
                  ? "संस्थान ईमेल और जारी की गई एक्सेस कुंजी से साइन इन करें।"
                  : "Sign in using your institutional email and provisioned key."}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
              <div>
                <label className="text-[#78716C] dark:text-[#A1A1AA] block text-xs mb-1 font-medium">
                  {isHi ? "ईमेल पता" : "Email address"}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ops@aapkaaahar.in"
                  className="w-full bg-white dark:bg-[#1B1B1D] border border-[#E2DEDC] dark:border-[#303034] rounded-xl py-2 px-3 text-xs text-[#191919] dark:text-[#F2F2F3] focus:outline-none focus:border-[#191919] dark:focus:border-white"
                />
              </div>

              <div>
                <label className="text-[#78716C] dark:text-[#A1A1AA] block text-xs mb-1 font-medium">
                  {isHi ? "एक्सेस कुंजी" : "Access key"}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-white dark:bg-[#1B1B1D] border border-[#E2DEDC] dark:border-[#303034] rounded-xl py-2 px-3 text-xs text-[#191919] dark:text-[#F2F2F3] focus:outline-none focus:border-[#191919] dark:focus:border-white font-mono"
                />
              </div>
            </div>

            <div className="pt-1">
              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[11px] bg-[#191919] text-white dark:bg-[#F2F2F3] dark:text-[#191919] font-semibold text-xs transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {isLoading ? "Authenticating..." : "Sign in"}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        )}

        {/* =========================================================================
            FOOTER SUPPORT STRIP (Clean, NO Leaf Motif - Exception 7)
           ========================================================================= */}
        <footer className="bg-white dark:bg-[#1B1B1D] border border-[#EBE8E4] dark:border-[#303034] rounded-[18px] p-3 px-5 flex flex-wrap items-center justify-between gap-3 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
          {/* Left: 24/7 Operations Desk with live status green dot */}
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] inline-block shrink-0" />
            <div>
              <div className="font-bold text-xs text-[#191919] dark:text-[#F2F2F3] leading-tight">
                24/7 Operations Desk
              </div>
              <div className="text-[10.5px] text-[#78716C] dark:text-[#A1A1AA] leading-tight mt-0.5">
                We&apos;re here to help with access and support.
              </div>
            </div>
          </div>

          <div className="hidden lg:block w-px h-7 bg-[#EBE8E4] dark:bg-[#303034]" />

          {/* Center: Action Buttons (WhatsApp & Phone) */}
          <div className="flex items-center gap-2.5">
            {/* WhatsApp Contact */}
            <a
              href="https://wa.me/919871024000?text=Hello%20Aapka%20Aahar,%20I%20want%20to%20report%20food%20surplus"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl border border-[#E5E5E5] dark:border-[#303034] hover:bg-neutral-50 dark:hover:bg-neutral-800 text-[#191919] dark:text-[#F2F2F3] text-xs font-semibold transition-colors"
            >
              <svg className="w-3.5 h-3.5 fill-current text-[#25D366]" viewBox="0 0 24 24">
                <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
              </svg>
              <span>WhatsApp +91 98710 24000</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#78716C] dark:text-[#A1A1AA]" />
            </a>

            {/* Direct Phone Line */}
            <a
              href="tel:18002242724"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[#E5E5E5] dark:border-[#303034] hover:bg-neutral-50 dark:hover:bg-neutral-800 text-[#191919] dark:text-[#F2F2F3] text-xs font-semibold transition-colors"
            >
              <PhoneCall className="w-3.5 h-3.5 text-[#78716C] dark:text-[#A1A1AA]" />
              <span>1800-AAHAR-24</span>
            </a>
          </div>

          <div className="hidden lg:block w-px h-7 bg-[#EBE8E4] dark:bg-[#303034]" />

          {/* Right: Brand Motto (NO Leaf Motif - Exception 7) */}
          <div className="text-right text-[11px] text-[#78716C] dark:text-[#A1A1AA] leading-snug font-medium select-none">
            <div>Nourishing people.</div>
            <div>Reducing waste.</div>
            <div>Brighter tomorrows.</div>
          </div>
        </footer>
      </div>
    </div>
  );
};
