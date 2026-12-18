import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEMO_SCENARIOS } from '../data/demoScenarios.ts';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { apiClient } from '../services/apiClient.ts';
import type {
  HistoryRecord,
  LanguageCode,
  RecommendationInput,
  RecommendationResponse,
  WeatherResponse,
} from '../types/agri.ts';

interface AgriContextValue {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (typeof TRANSLATIONS)['en'];
  farmerName: string;
  setFarmerName: (name: string) => void;
  farmInput: RecommendationInput | null;
  setFarmInput: (input: RecommendationInput) => void;
  latestRecommendation: RecommendationResponse | null;
  setLatestRecommendation: (rec: RecommendationResponse | null) => void;
  weather: WeatherResponse | null;
  weatherLoading: boolean;
  weatherError: string | null;
  refreshWeather: (lat: number, lon: number, name: string) => Promise<void>;
  history: HistoryRecord[];
  historyLoading: boolean;
  refreshHistory: () => Promise<void>;
  deleteHistoryItem: (id: string) => Promise<void>;
  compareCropIds: string[];
  toggleCompareCrop: (cropId: string) => void;
  setCompareCropIds: (ids: string[]) => void;
  runDemoScenario: (scenarioId: string) => Promise<RecommendationResponse>;
}

const AgriContext = createContext<AgriContextValue | null>(null);

const STORAGE_KEYS = {
  lang: 'agrismart_lang',
  farmerName: 'agrismart_farmer_name',
  farmInput: 'agrismart_farm_input',
  latestRec: 'agrismart_latest_rec',
  compareIds: 'agrismart_compare_ids',
  localHistory: 'agrismart_local_history',
};

export const AgriProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.lang);
    return saved === 'hi' ? 'hi' : 'en';
  });

  const [farmerName, setFarmerNameState] = useState<string>(() => {
    return localStorage.getItem(STORAGE_KEYS.farmerName) ?? 'Farmer';
  });

  const [farmInput, setFarmInputState] = useState<RecommendationInput | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.farmInput);
      return saved ? (JSON.parse(saved) as RecommendationInput) : null;
    } catch {
      return null;
    }
  });

  const [latestRecommendation, setLatestRecState] =
    useState<RecommendationResponse | null>(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEYS.latestRec);
        return saved ? (JSON.parse(saved) as RecommendationResponse) : null;
      } catch {
        return null;
      }
    });

  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  const [history, setHistory] = useState<HistoryRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.localHistory);
      return saved ? (JSON.parse(saved) as HistoryRecord[]) : [];
    } catch {
      return [];
    }
  });
  const [historyLoading, setHistoryLoading] = useState(false);

  const [compareCropIds, setCompareCropIdsState] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.compareIds);
      return saved ? (JSON.parse(saved) as string[]) : ['rice', 'maize', 'wheat'];
    } catch {
      return ['rice', 'maize', 'wheat'];
    }
  });

  const setLanguage = (lang: LanguageCode) => {
    setLanguageState(lang);
    localStorage.setItem(STORAGE_KEYS.lang, lang);
  };

  const setFarmerName = (name: string) => {
    setFarmerNameState(name);
    localStorage.setItem(STORAGE_KEYS.farmerName, name);
  };

  const setFarmInput = (input: RecommendationInput) => {
    setFarmInputState(input);
    localStorage.setItem(STORAGE_KEYS.farmInput, JSON.stringify(input));
  };

  const setLatestRecommendation = (rec: RecommendationResponse | null) => {
    setLatestRecState(rec);
    if (rec) {
      localStorage.setItem(STORAGE_KEYS.latestRec, JSON.stringify(rec));
    } else {
      localStorage.removeItem(STORAGE_KEYS.latestRec);
    }
  };

  const setCompareCropIds = (ids: string[]) => {
    const clean = Array.from(new Set(ids)).slice(0, 4);
    setCompareCropIdsState(clean);
    localStorage.setItem(STORAGE_KEYS.compareIds, JSON.stringify(clean));
  };

  const toggleCompareCrop = (cropId: string) => {
    if (compareCropIds.includes(cropId)) {
      if (compareCropIds.length > 2) {
        setCompareCropIds(compareCropIds.filter((id) => id !== cropId));
      }
    } else if (compareCropIds.length < 4) {
      setCompareCropIds([...compareCropIds, cropId]);
    }
  };

  const refreshWeather = useCallback(async (lat: number, lon: number, name: string) => {
    setWeatherLoading(true);
    setWeatherError(null);
    try {
      const data = await apiClient.getWeather(lat, lon, name);
      setWeather(data);
    } catch (err) {
      setWeatherError(
        err instanceof Error ? err.message : 'Could not fetch weather data.',
      );
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  const refreshHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const res = await apiClient.getHistory();
      setHistory(res.history);
      localStorage.setItem(STORAGE_KEYS.localHistory, JSON.stringify(res.history));
    } catch {
      // Keep localStorage history if API fails
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  const deleteHistoryItem = useCallback(async (id: string) => {
    try {
      await apiClient.deleteHistory(id);
    } catch {
      // Still remove locally
    }
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      localStorage.setItem(STORAGE_KEYS.localHistory, JSON.stringify(next));
      return next;
    });
  }, []);

  const runDemoScenario = useCallback(
    async (scenarioId: string) => {
      const scenario =
        DEMO_SCENARIOS.find((s) => s.id === scenarioId) ?? DEMO_SCENARIOS[0];
      setFarmInput(scenario.input);
      const rec = await apiClient.recommend({ ...scenario.input, saveToHistory: true });
      setLatestRecommendation(rec);
      setCompareCropIds(rec.recommendations.slice(0, 3).map((r) => r.cropId));
      await refreshHistory();
      if (scenario.input.latitude && scenario.input.longitude) {
        refreshWeather(
          scenario.input.latitude,
          scenario.input.longitude,
          `${scenario.input.district}, ${scenario.input.state}`,
        );
      }
      return rec;
    },
    [refreshHistory, refreshWeather],
  );

  useEffect(() => {
    refreshHistory();
    if (farmInput?.latitude && farmInput?.longitude) {
      refreshWeather(
        farmInput.latitude,
        farmInput.longitude,
        `${farmInput.district}, ${farmInput.state}`,
      );
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <AgriContext.Provider
      value={{
        language,
        setLanguage,
        t: TRANSLATIONS[language],
        farmerName,
        setFarmerName,
        farmInput,
        setFarmInput,
        latestRecommendation,
        setLatestRecommendation,
        weather,
        weatherLoading,
        weatherError,
        refreshWeather,
        history,
        historyLoading,
        refreshHistory,
        deleteHistoryItem,
        compareCropIds,
        toggleCompareCrop,
        setCompareCropIds,
        runDemoScenario,
      }}
    >
      {children}
    </AgriContext.Provider>
  );
};

export function useAgri() {
  const ctx = useContext(AgriContext);
  if (!ctx) throw new Error('useAgri must be used within AgriProvider');
  return ctx;
}
