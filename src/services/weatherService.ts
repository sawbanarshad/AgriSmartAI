import type {
  WeatherForecastDay,
  WeatherNotice,
  WeatherResponse,
} from '../types/agri.ts';

const WMO_DESCRIPTIONS: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Slight snow',
  80: 'Slight rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  95: 'Thunderstorm',
};

export function describeWeatherCode(code: number): string {
  return WMO_DESCRIPTIONS[code] ?? 'Variable conditions';
}

export function buildWeatherNotices(
  currentTemp: number,
  daily: WeatherForecastDay[],
): WeatherNotice[] {
  const notices: WeatherNotice[] = [];
  const maxForecastTemp = Math.max(
    currentTemp,
    ...daily.map((d) => d.tempMax),
  );
  const maxDailyRain = Math.max(0, ...daily.map((d) => d.precipitationMm));
  const total7DayRain = daily.reduce((sum, d) => sum + d.precipitationMm, 0);

  if (maxDailyRain >= 30 || total7DayRain >= 80) {
    notices.push({
      severity: 'warning',
      title: 'Heavy Rainfall Alert',
      message: `Forecast includes up to ${maxDailyRain.toFixed(1)} mm in a single day (${total7DayRain.toFixed(1)} mm over 7 days). Ensure field drainage channels are clear before sowing or fertilizer application.`,
    });
  }

  if (maxForecastTemp >= 36) {
    notices.push({
      severity: 'warning',
      title: 'High Temperature Stress Notice',
      message: `Peak daytime temperatures up to ${maxForecastTemp.toFixed(1)}°C expected. Schedule irrigation during early morning or evening to reduce evapotranspiration.`,
    });
  }

  if (total7DayRain < 5 && maxForecastTemp >= 28) {
    notices.push({
      severity: 'info',
      title: 'Dry Spell Window',
      message: `Minimal precipitation (${total7DayRain.toFixed(1)} mm) forecast over the next 7 days. Rainfed crops may need moisture conservation or supplemental irrigation.`,
    });
  }

  if (notices.length === 0) {
    notices.push({
      severity: 'info',
      title: 'Moderate 7-Day Field Conditions',
      message: 'No extreme short-term rainfall or heat alerts detected in the 7-day forecast window.',
    });
  }

  return notices;
}

export interface GeocodeMatch {
  name: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
}

export async function geocodeLocation(query: string): Promise<GeocodeMatch[]> {
  const baseUrl =
    process.env.OPEN_METEO_GEOCODING_URL ??
    'https://geocoding-api.open-meteo.com/v1/search';
  const url = `${baseUrl}?name=${encodeURIComponent(query)}&count=6&language=en&format=json`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`Geocoding service HTTP ${res.status}`);
    }
    const json = (await res.json()) as {
      results?: Array<{
        name: string;
        admin1?: string;
        country?: string;
        latitude: number;
        longitude: number;
      }>;
    };
    return (json.results ?? []).map((r) => ({
      name: r.name,
      admin1: r.admin1,
      country: r.country,
      latitude: r.latitude,
      longitude: r.longitude,
    }));
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchOpenMeteoWeather(params: {
  latitude: number;
  longitude: number;
  locationName?: string;
}): Promise<WeatherResponse> {
  const { latitude, longitude, locationName = 'Selected Farm Location' } = params;
  const baseUrl =
    process.env.OPEN_METEO_FORECAST_URL ??
    'https://api.open-meteo.com/v1/forecast';

  const query = new URLSearchParams({
    latitude: latitude.toFixed(4),
    longitude: longitude.toFixed(4),
    current: 'temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code',
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,relative_humidity_2m_mean,wind_speed_10m_max',
    timezone: 'auto',
    forecast_days: '7',
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);

  try {
    const res = await fetch(`${baseUrl}?${query.toString()}`, {
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Weather API responded with status ${res.status}`);
    }
    const data = (await res.json()) as {
      current?: {
        temperature_2m?: number;
        relative_humidity_2m?: number;
        precipitation?: number;
        wind_speed_10m?: number;
        weather_code?: number;
      };
      daily?: {
        time?: string[];
        weather_code?: number[];
        temperature_2m_max?: number[];
        temperature_2m_min?: number[];
        precipitation_sum?: number[];
        relative_humidity_2m_mean?: number[];
        wind_speed_10m_max?: number[];
      };
    };

    const times = data.daily?.time ?? [];
    const daily: WeatherForecastDay[] = times.map((date, idx) => {
      const code = data.daily?.weather_code?.[idx] ?? 0;
      return {
        date,
        tempMax: Number((data.daily?.temperature_2m_max?.[idx] ?? 28).toFixed(1)),
        tempMin: Number((data.daily?.temperature_2m_min?.[idx] ?? 18).toFixed(1)),
        precipitationMm: Number((data.daily?.precipitation_sum?.[idx] ?? 0).toFixed(1)),
        humidityMean:
          data.daily?.relative_humidity_2m_mean?.[idx] !== undefined
            ? Math.round(data.daily.relative_humidity_2m_mean[idx])
            : null,
        windSpeedMax:
          data.daily?.wind_speed_10m_max?.[idx] !== undefined
            ? Number(data.daily.wind_speed_10m_max[idx].toFixed(1))
            : null,
        weatherCode: code,
        condition: describeWeatherCode(code),
      };
    });

    const curTemp = Number((data.current?.temperature_2m ?? 26).toFixed(1));
    const curHumidity = Math.round(data.current?.relative_humidity_2m ?? 65);
    const curPrecip = Number((data.current?.precipitation ?? 0).toFixed(1));
    const curWind = Number((data.current?.wind_speed_10m ?? 8).toFixed(1));
    const curCode = data.current?.weather_code ?? 0;

    return {
      locationName,
      latitude,
      longitude,
      source: 'Open-Meteo Weather Forecast API (Live)',
      forecastPeriod: 'Current observation & 7-day short-term forecast (not full growing season climate)',
      fetchedAt: new Date().toISOString(),
      isFallback: false,
      current: {
        temperature: curTemp,
        humidity: curHumidity,
        precipitation: curPrecip,
        windSpeed: curWind,
        weatherCode: curCode,
        condition: describeWeatherCode(curCode),
      },
      daily,
      notices: buildWeatherNotices(curTemp, daily),
    };
  } catch (err) {
    const today = new Date();
    const fallbackDaily: WeatherForecastDay[] = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today.getTime() + i * 86400000);
      return {
        date: d.toISOString().slice(0, 10),
        tempMax: 29,
        tempMin: 19,
        precipitationMm: i % 3 === 1 ? 6.5 : 0,
        humidityMean: 64,
        windSpeedMax: 11.2,
        weatherCode: i % 3 === 1 ? 61 : 2,
        condition: i % 3 === 1 ? 'Slight rain' : 'Partly cloudy',
      };
    });

    return {
      locationName,
      latitude,
      longitude,
      source: 'Offline Sample Weather Fallback (Open-Meteo unavailable)',
      forecastPeriod: '7-day sample demonstration forecast (live weather service unreachable)',
      fetchedAt: new Date().toISOString(),
      isFallback: true,
      fallbackReason:
        err instanceof Error
          ? `Live weather service unavailable (${err.message}). Showing clearly labeled offline sample values.`
          : 'Live weather service unavailable. Showing offline sample values.',
      current: {
        temperature: 26.5,
        humidity: 64,
        precipitation: 0,
        windSpeed: 9.4,
        weatherCode: 2,
        condition: 'Partly cloudy',
      },
      daily: fallbackDaily,
      notices: buildWeatherNotices(26.5, fallbackDaily),
    };
  } finally {
    clearTimeout(timer);
  }
}
