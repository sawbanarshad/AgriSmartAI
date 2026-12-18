import type { LanguageCode } from '../types/agri.ts';

export const TRANSLATIONS: Record<
  LanguageCode,
  {
    brand: string;
    navOverview: string;
    navHowItWorks: string;
    navCropGuide: string;
    navDashboard: string;
    navFarmerAssistant: string;
    navRecommend: string;
    navWeather: string;
    navExplorer: string;
    navCompare: string;
    navProfitability: string;
    navSeasonalPlanner: string;
    navHistory: string;
    navModelInsights: string;
    navSettings: string;
    heroHeadline: string;
    heroSupport: string;
    ctaGetRecs: string;
    ctaExploreDash: string;
    ctaRunDemo: string;
    howItWorksTitle: string;
    step1Title: string;
    step1Desc: string;
    step2Title: string;
    step2Desc: string;
    step3Title: string;
    step3Desc: string;
    welcomePrefix: string;
    noLocationSelected: string;
    summaryTemp: string;
    summaryHumidity: string;
    summaryRainfall: string;
    summaryPh: string;
    summarySeason: string;
    summaryLatestCrop: string;
    notEntered: string;
    weatherOverview: string;
    soilHealthOverview: string;
    recommendedCrops: string;
    viewDetails: string;
    analyzeAndRecommend: string;
    yourSmartRecs: string;
    whyThisCrop: string;
    compareCrops: string;
    saveRecommendation: string;
    editFarmDetails: string;
    startNewAnalysis: string;
    loadDemoValues: string;
    advisoryNotice: string;
    unitKgHa: string;
    unitTemp: string;
    unitPct: string;
    unitMm: string;
  }
> = {
  en: {
    brand: 'AgriSmart AI',
    navOverview: 'Overview',
    navHowItWorks: 'How It Works',
    navCropGuide: 'Crop Guide',
    navDashboard: 'Dashboard',
    navFarmerAssistant: 'AgriSmart Assistant',
    navRecommend: 'Crop Recommendation',
    navWeather: 'Weather',
    navExplorer: 'Crop Explorer',
    navCompare: 'Compare Crops',
    navProfitability: 'Profitability',
    navSeasonalPlanner: 'Seasonal Profit Planner',
    navHistory: 'Recommendation History',
    navModelInsights: 'Model Evaluation',
    navSettings: 'Settings',
    heroHeadline: 'Grow Smarter with AI-Powered Crop Recommendations',
    heroSupport:
      'Discover the crops best suited to your soil, weather, and local farming conditions.',
    ctaGetRecs: 'Get Crop Recommendations',
    ctaExploreDash: 'Explore Dashboard',
    ctaRunDemo: 'Run Demo',
    howItWorksTitle: 'How It Works',
    step1Title: '01. Enter farming details',
    step1Desc:
      'Provide your farm location, growing season, soil NPK & pH values, and water availability.',
    step2Title: '02. Analyze growing conditions',
    step2Desc:
      'Our Random Forest model and agronomic rule checks evaluate soil, rainfall, and temperature fit.',
    step3Title: '03. View suitable crops',
    step3Desc:
      'Review ranked crop options with transparent explanations, limitations, and comparison tools.',
    welcomePrefix: 'Farm Workspace',
    noLocationSelected: 'No farm location configured yet',
    summaryTemp: 'Current Temperature',
    summaryHumidity: 'Relative Humidity',
    summaryRainfall: 'Rainfall Input',
    summaryPh: 'Soil pH',
    summarySeason: 'Growing Season',
    summaryLatestCrop: 'Latest Recommended Crop',
    notEntered: 'Not entered yet',
    weatherOverview: 'Weather Overview',
    soilHealthOverview: 'Soil Health Overview',
    recommendedCrops: 'Recommended Crops',
    viewDetails: 'View Details',
    analyzeAndRecommend: 'Analyze and Recommend Crops',
    yourSmartRecs: 'Your Smart Crop Recommendations',
    whyThisCrop: 'Why This Crop?',
    compareCrops: 'Compare Crops',
    saveRecommendation: 'Save Recommendation',
    editFarmDetails: 'Edit Farm Details',
    startNewAnalysis: 'Start New Analysis',
    loadDemoValues: 'Load Hackathon Demo Values',
    advisoryNotice:
      'Final crop decisions should always consider local agricultural extension advice and field conditions.',
    unitKgHa: 'kg/ha',
    unitTemp: '°C',
    unitPct: '%',
    unitMm: 'mm',
  },
  hi: {
    brand: 'AgriSmart AI',
    navOverview: 'अवलोकन',
    navHowItWorks: 'कार्यप्रणाली',
    navCropGuide: 'फसल मार्गदर्शिका',
    navDashboard: 'डैशबोर्ड',
    navFarmerAssistant: 'किसान सहायक',
    navRecommend: 'फसल अनुशंसा',
    navWeather: 'मौसम',
    navExplorer: 'फसल एक्सप्लोरर',
    navCompare: 'फसल तुलना',
    navProfitability: 'लाभप्रदता',
    navSeasonalPlanner: 'मौसमी लाभ योजनाकार',
    navHistory: 'अनुशंसा इतिहास',
    navModelInsights: 'मॉडल मूल्यांकन',
    navSettings: 'सेटिंग्स',
    heroHeadline: 'AI-संचालित फसल अनुशंसाओं के साथ बेहतर खेती करें',
    heroSupport:
      'अपनी मिट्टी, मौसम और स्थानीय कृषि परिस्थितियों के लिए सबसे उपयुक्त फसलों की पहचान करें।',
    ctaGetRecs: 'फसल अनुशंसा प्राप्त करें',
    ctaExploreDash: 'डैशबोर्ड देखें',
    ctaRunDemo: 'डेमो चलाएं',
    howItWorksTitle: 'यह कैसे काम करता है',
    step1Title: '01. खेती का विवरण दर्ज करें',
    step1Desc:
      'खेत का स्थान, बुवाई का मौसम, मिट्टी के NPK व pH मान और सिंचाई की उपलब्धता दर्ज करें।',
    step2Title: '02. परिस्थितियों का विश्लेषण करें',
    step2Desc:
      'हमारा Random Forest मॉडल और कृषि नियम मिट्टी, वर्षा और तापमान की अनुकूलता जांचते हैं।',
    step3Title: '03. उपयुक्त फसलें देखें',
    step3Desc:
      'स्पष्ट कारणों, सीमाओं और तुलना चार्ट के साथ शीर्ष उपयुक्त फसलों की रैंकिंग देखें।',
    welcomePrefix: 'खेत कार्यक्षेत्र',
    noLocationSelected: 'अभी तक कोई खेत स्थान नहीं चुना गया',
    summaryTemp: 'वर्तमान तापमान',
    summaryHumidity: 'सापेक्ष आर्द्रता',
    summaryRainfall: 'वर्षा विवरण',
    summaryPh: 'मिट्टी का pH',
    summarySeason: 'बुवाई मौसम',
    summaryLatestCrop: 'नवीनतम अनुशंसित फसल',
    notEntered: 'अभी दर्ज नहीं',
    weatherOverview: 'मौसम अवलोकन',
    soilHealthOverview: 'मिट्टी स्वास्थ्य अवलोकन',
    recommendedCrops: 'अनुशंसित फसलें',
    viewDetails: 'विवरण देखें',
    analyzeAndRecommend: 'विश्लेषण करें और फसल सुझाएं',
    yourSmartRecs: 'आपकी स्मार्ट फसल अनुशंसाएं',
    whyThisCrop: 'यह फसल क्यों?',
    compareCrops: 'फसलों की तुलना करें',
    saveRecommendation: 'अनुशंसा सहेजें',
    editFarmDetails: 'विवरण संपादित करें',
    startNewAnalysis: 'नया विश्लेषण शुरू करें',
    loadDemoValues: 'हैकाथॉन डेमो मान लोड करें',
    advisoryNotice:
      'अंतिम फसल निर्णय हमेशा स्थानीय कृषि विशेषज्ञों की सलाह और खेत की वास्तविक स्थिति के अनुसार लें।',
    unitKgHa: 'किग्रा/हेक्टेयर',
    unitTemp: '°C',
    unitPct: '%',
    unitMm: 'मिमी',
  },
};
