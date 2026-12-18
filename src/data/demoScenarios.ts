import type { RecommendationInput } from '../types/agri.ts';

export interface DemoScenario {
  id: string;
  title: string;
  titleHi: string;
  subtitle: string;
  subtitleHi: string;
  summary: string;
  input: RecommendationInput;
}

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'high-rainfall',
    title: 'High-Rainfall Coastal Conditions',
    titleHi: 'अधिक वर्षा वाली तटीय परिस्थितियाँ',
    subtitle: 'Cuttack, Odisha · Kharif · Clay Soil',
    subtitleHi: 'कटक, ओडिशा · खरीफ · चिकनी मिट्टी',
    summary:
      'Warm humid monsoon conditions (235 mm seasonal rainfall, 84% humidity) with clay soil and full irrigation access.',
    input: {
      country: 'India',
      state: 'Odisha',
      district: 'Cuttack',
      latitude: 20.4625,
      longitude: 85.883,
      season: 'Kharif',
      farmArea: 2.5,
      areaUnit: 'hectares',
      nitrogen: 86,
      phosphorus: 48,
      potassium: 42,
      ph: 6.2,
      soilType: 'Clay',
      soilMoisture: 68,
      soilDataSource: 'Field estimate / demo',
      temperature: 27,
      humidity: 84,
      rainfall: 235,
      rainfallPeriod: 'Seasonal total (mm)',
      irrigation: 'Full irrigation',
      waterAvailability: 'High',
      previousCrop: 'Lentil',
      demoScenarioId: 'high-rainfall',
    },
  },
  {
    id: 'dry-farming',
    title: 'Dry Farming with Limited Irrigation',
    titleHi: 'सीमित सिंचाई वाली शुष्क खेती',
    subtitle: 'Jodhpur, Rajasthan · Kharif · Sandy Soil',
    subtitleHi: 'जोधपुर, राजस्थान · खरीफ · बलुई मिट्टी',
    summary:
      'Warm semi-arid conditions (42 mm rainfall, 44% humidity) with sandy soil, rainfed cultivation, and low water availability.',
    input: {
      country: 'India',
      state: 'Rajasthan',
      district: 'Jodhpur',
      latitude: 26.2389,
      longitude: 73.0243,
      season: 'Kharif',
      farmArea: 3.0,
      areaUnit: 'hectares',
      nitrogen: 48,
      phosphorus: 36,
      potassium: 30,
      ph: 7.4,
      soilType: 'Sandy',
      soilMoisture: 24,
      soilDataSource: 'Field estimate / demo',
      temperature: 31.5,
      humidity: 44,
      rainfall: 42,
      rainfallPeriod: 'Seasonal total (mm)',
      irrigation: 'Rainfed only',
      waterAvailability: 'Low',
      previousCrop: 'Chickpea',
      demoScenarioId: 'dry-farming',
    },
  },
  {
    id: 'moderate-fertile',
    title: 'Moderate Climate & Fertile Loam',
    titleHi: 'मध्यम जलवायु और उपजाऊ दोमट मिट्टी',
    subtitle: 'Ludhiana, Punjab · Rabi · Loamy Soil',
    subtitleHi: 'लुधियाना, पंजाब · रबी · दोमट मिट्टी',
    summary:
      'Cool winter Rabi season (18°C, 58% humidity, 64 mm rainfall) with fertile loamy soil and balanced NPK nutrients.',
    input: {
      country: 'India',
      state: 'Punjab',
      district: 'Ludhiana',
      latitude: 30.901,
      longitude: 75.8573,
      season: 'Rabi',
      farmArea: 4.0,
      areaUnit: 'hectares',
      nitrogen: 98,
      phosphorus: 54,
      potassium: 44,
      ph: 6.8,
      soilType: 'Loamy',
      soilMoisture: 48,
      soilDataSource: 'Field estimate / demo',
      temperature: 18,
      humidity: 58,
      rainfall: 64,
      rainfallPeriod: 'Seasonal total (mm)',
      irrigation: 'Full irrigation',
      waterAvailability: 'Moderate',
      previousCrop: 'Soybean',
      demoScenarioId: 'moderate-fertile',
    },
  },
];
