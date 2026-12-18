import type { AdvisorLanguage } from '../types/advisor.ts';

export const ADVISOR_COPY: Record<
  AdvisorLanguage,
  {
    assistantName: string;
    greeting: string;
    startAssessment: string;
    useVoiceInput: string;
    selectLanguage: string;
    continuePrevious: string;
    tryDemo: string;
    analyzingTitle: string;
    planTitle: string;
    whySuitableTitle: string;
    back: string;
    skip: string;
    next: string;
    editAnswers: string;
    restart: string;
    viewRecommendations: string;
    downloadReport: string;
    readAloud: string;
    stopReading: string;
    micStart: string;
    micListening: string;
    micUnsupported: string;
    questions: {
      location: string;
      land: string;
      soil: string;
      ph: string;
      nutrientsTested: string;
      nutrientsValues: string;
      rainfall: string;
      weather: string;
      irrigation: string;
      rainfallDependence: string;
      waterSupply: string;
      startTiming: string;
      previousCrop: string;
      preferredCrop: string;
      goal: string;
      budget: string;
      sellingPrice: string;
    };
  }
> = {
  en: {
    assistantName: 'AgriSmart Farmer Assistant',
    greeting:
      'Namaste! I can help you find the best crop for your farm. I’ll ask a few simple questions about your land, weather, and farming goals.',
    startAssessment: 'Start Farm Assessment',
    useVoiceInput: 'Use Voice Input',
    selectLanguage: 'Select Language',
    continuePrevious: 'Continue Previous Assessment',
    tryDemo: 'Try Demo',
    analyzingTitle: 'Analyzing Your Farm',
    planTitle: 'Your Personalized Crop Plan',
    whySuitableTitle: 'Why This Crop Is Suitable for Your Farm',
    back: 'Back',
    skip: 'Skip Question',
    next: 'Continue',
    editAnswers: 'Edit Answers',
    restart: 'Restart Assessment',
    viewRecommendations: 'View Recommendations',
    downloadReport: 'Download Report',
    readAloud: 'Read Aloud',
    stopReading: 'Stop Audio',
    micStart: 'Speak Answer',
    micListening: 'Listening...',
    micUnsupported: 'Voice recognition is unavailable in this browser; please type or tap an option below.',
    questions: {
      location: 'Where is your farm located?',
      land: 'How much land do you have?',
      soil: 'What type of soil do you have?',
      ph: 'Do you know your soil pH?',
      nutrientsTested: 'Have you tested your soil for nutrients?',
      nutrientsValues: 'Please enter your soil test values for Nitrogen, Phosphorus, and Potassium (kg/ha).',
      rainfall: 'How much rainfall does your area usually receive during the growing season?',
      weather: 'What weather conditions are common in your area?',
      irrigation: 'Do you have irrigation facilities?',
      rainfallDependence: 'Since reliable irrigation is unavailable, how dependent is your crop on seasonal rainfall?',
      waterSupply: 'How much water can you provide?',
      startTiming: 'When do you want to start farming?',
      previousCrop: 'Which crop did you grow previously?',
      preferredCrop: 'Do you already have a preferred crop?',
      goal: 'What is your main farming goal?',
      budget: 'What is your approximate farming budget?',
      sellingPrice: 'Do you know the local selling price of your preferred crop?',
    },
  },
  hi: {
    assistantName: 'AgriSmart किसान सहायक',
    greeting:
      'नमस्ते! मैं आपके खेत के लिए सबसे अच्छी फसल चुनने में मदद कर सकता हूँ। मैं आपकी जमीन, मौसम और खेती के लक्ष्यों के बारे में कुछ आसान सवाल पूछूँगा।',
    startAssessment: 'खेत मूल्यांकन शुरू करें',
    useVoiceInput: 'आवाज़ से उत्तर दें',
    selectLanguage: 'भाषा चुनें',
    continuePrevious: 'पिछला मूल्यांकन जारी रखें',
    tryDemo: 'डेमो चलाएं',
    analyzingTitle: 'आपके खेत का विश्लेषण हो रहा है',
    planTitle: 'आपकी व्यक्तिगत फसल योजना',
    whySuitableTitle: 'यह फसल आपके खेत के लिए क्यों उपयुक्त है',
    back: 'पीछे',
    skip: 'सवाल छोड़ें',
    next: 'आगे बढ़ें',
    editAnswers: 'उत्तर बदलें',
    restart: 'फिर से शुरू करें',
    viewRecommendations: 'अनुशंसाएं देखें',
    downloadReport: 'रिपोर्ट डाउनलोड करें',
    readAloud: 'सुनें',
    stopReading: 'आवाज़ रोकें',
    micStart: 'बोलकर उत्तर दें',
    micListening: 'सुन रहे हैं...',
    micUnsupported: 'इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है; कृपया नीचे विकल्प चुनें या लिखें।',
    questions: {
      location: 'आपका खेत कहाँ स्थित है?',
      land: 'आपके पास कितनी खेती की जमीन है?',
      soil: 'आपके खेत की मिट्टी किस प्रकार की है?',
      ph: 'क्या आपको अपनी मिट्टी का pH मान पता है?',
      nutrientsTested: 'क्या आपने मिट्टी के पोषक तत्वों (NPK) की जांच कराई है?',
      nutrientsValues: 'कृपया नाइट्रोजन (N), फास्फोरस (P) और पोटाश (K) के मान (kg/ha) दर्ज करें।',
      rainfall: 'बुवाई के मौसम में आपके क्षेत्र में आमतौर पर कितनी बारिश होती है?',
      weather: 'आपके क्षेत्र में सामान्य मौसम कैसा रहता है?',
      irrigation: 'क्या आपके पास सिंचाई की सुविधा है?',
      rainfallDependence: 'सिंचाई न होने के कारण आपकी फसल वर्षा पर कितनी निर्भर है?',
      waterSupply: 'आप फसल को कितना पानी दे सकते हैं?',
      startTiming: 'आप खेती कब शुरू करना चाहते हैं?',
      previousCrop: 'पिछली बार आपने कौन-सी फसल उगाई थी?',
      preferredCrop: 'क्या आपके मन में पहले से कोई पसंदीदा फसल है?',
      goal: 'खेती से आपका मुख्य लक्ष्य क्या है?',
      budget: 'आपकी खेती का अनुमानित बजट कितना है?',
      sellingPrice: 'क्या आपको स्थानीय बाजार का बिक्री मूल्य पता है?',
    },
  },
  mr: {
    assistantName: 'AgriSmart शेतकरी सहाय्यक',
    greeting:
      'नमस्कार! मी तुमच्या शेतासाठी सर्वोत्तम पीक निवडण्यात मदत करू शकतो. मी तुमची जमीन, हवामान आणि उद्दिष्टांबद्दल काही सोपे प्रश्न विचारेन.',
    startAssessment: 'शेत मूल्यांकन सुरू करा',
    useVoiceInput: 'आवाजाद्वारे उत्तर द्या',
    selectLanguage: 'भाषा निवडा',
    continuePrevious: 'मागील मूल्यांकन सुरू ठेवा',
    tryDemo: 'डेमो पहा',
    analyzingTitle: 'तुमच्या शेताचे विश्लेषण सुरू आहे',
    planTitle: 'तुमचा वैयक्तिक पीक आराखडा',
    whySuitableTitle: 'हे पीक तुमच्या शेतासाठी का योग्य आहे',
    back: 'मागे',
    skip: 'प्रश्न वगळा',
    next: 'पुढे जा',
    editAnswers: 'उत्तरे बदला',
    restart: 'पुन्हा सुरू करा',
    viewRecommendations: 'शिफारसी पहा',
    downloadReport: 'अहवाल डाउनलोड करा',
    readAloud: 'ऐका',
    stopReading: 'आवाज थांबवा',
    micStart: 'बोलून उत्तर द्या',
    micListening: 'ऐकत आहे...',
    micUnsupported: 'या ब्राउझरमध्ये आवाज ओळख उपलब्ध नाही; कृपया खालील पर्याय निवडा किंवा टाइप करा.',
    questions: {
      location: 'तुमचे शेत कोठे आहे?',
      land: 'तुमच्याकडे किती शेतजमीन आहे?',
      soil: 'तुमच्या शेतातील मातीचा प्रकार कोणता आहे?',
      ph: 'तुम्हाला तुमच्या मातीचा pH माहित आहे का?',
      nutrientsTested: 'तुम्ही मातीतील अन्नद्रव्यांची (NPK) तपासणी केली आहे का?',
      nutrientsValues: 'कृपया नत्र (N), स्फुरद (P) आणि पालाश (K) प्रमाण (kg/ha) टाका.',
      rainfall: 'हंगामात तुमच्या भागात साधारणपणे किती पाऊस पडतो?',
      weather: 'तुमच्या भागातील हवामान साधारणपणे कसे असते?',
      irrigation: 'तुमच्याकडे सिंचनाची सोय आहे का?',
      rainfallDependence: 'सिंचन नसल्यामुळे तुमचे पीक पावसावर किती अवलंबून आहे?',
      waterSupply: 'तुम्ही पिकाला किती पाणी देऊ शकता?',
      startTiming: 'तुम्हाला शेती कधी सुरू करायची आहे?',
      previousCrop: 'मागील हंगामात तुम्ही कोणते पीक घेतले होते?',
      preferredCrop: 'तुमच्या मनात आधीच एखादे आवडते पीक आहे का?',
      goal: 'शेतीतून तुमचे मुख्य उद्दिष्ट काय आहे?',
      budget: 'तुमचे अंदाजे शेतीचे बजेट किती आहे?',
      sellingPrice: 'तुम्हाला स्थानिक बाजारातील विक्री भाव माहित आहे का?',
    },
  },
};
