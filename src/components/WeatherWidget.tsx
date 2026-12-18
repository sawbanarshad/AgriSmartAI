import React from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, CloudRain, Droplets, Thermometer, Wind } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.tsx';
import type { WeatherResponse } from '../types/agri.ts';

interface WeatherWidgetProps {
  weather: WeatherResponse | null;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  compact?: boolean;
}

export const WeatherWidget: React.FC<WeatherWidgetProps> = ({
  weather,
  loading,
  error,
  onRetry,
  compact = false,
}) => {
  const { theme } = useTheme();
  const minTempColor = theme === 'dark' ? '#75E69A' : '#123D2A';
  const rainBarColor = theme === 'dark' ? '#43C477' : '#168653';

  if (loading) {
    return (
      <div className="agri-card p-6 animate-pulse space-y-4">
        <div className="h-5 w-48 bg-[var(--surface-raised)] rounded" />
        <div className="h-44 w-full bg-[var(--surface-raised)] rounded-lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="agri-card p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[var(--gold)] shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                Weather Service Unavailable
              </h4>
              <p className="text-sm text-[var(--text-secondary)] mt-1">{error}</p>
            </div>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[var(--border)] text-[var(--primary)] hover:bg-[var(--surface-raised)] cursor-pointer whitespace-nowrap"
            >
              Retry
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!weather) {
    return (
      <div className="agri-card p-6 text-sm text-[var(--text-secondary)]">
        Select a farm location or run a scenario to load live Open-Meteo weather and 7-day forecast trends.
      </div>
    );
  }

  const chartData = weather.daily.map((d) => ({
    day: d.date.slice(5),
    maxTemp: d.tempMax,
    minTemp: d.tempMin,
    rainMm: d.precipitationMm,
  }));

  return (
    <div className="agri-card p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            {weather.locationName}
          </h3>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Source: {weather.source} · {weather.forecastPeriod}
          </p>
        </div>
        <span className="text-xs font-medium text-[var(--primary)] tabular-nums">
          {weather.latitude.toFixed(2)}°, {weather.longitude.toFixed(2)}°
        </span>
      </div>

      {weather.isFallback && weather.fallbackReason && (
        <div className="bg-[var(--warn-bg)] border border-[var(--gold)]/40 rounded-lg px-4 py-3 text-xs text-[var(--warn-text)]">
          {weather.fallbackReason}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-[var(--surface-raised)] border border-[var(--border)]/60 rounded-lg p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <Thermometer className="w-3.5 h-3.5 text-[var(--gold)]" />
            <span>Temperature</span>
          </div>
          <p className="text-lg font-bold text-[var(--text-primary)] mt-1 tabular-nums">
            {weather.current.temperature} °C
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">{weather.current.condition}</p>
        </div>

        <div className="bg-[var(--surface-raised)] border border-[var(--border)]/60 rounded-lg p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <Droplets className="w-3.5 h-3.5 text-[var(--primary)]" />
            <span>Humidity</span>
          </div>
          <p className="text-lg font-bold text-[var(--text-primary)] mt-1 tabular-nums">
            {weather.current.humidity}%
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">Current relative</p>
        </div>

        <div className="bg-[var(--surface-raised)] border border-[var(--border)]/60 rounded-lg p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <CloudRain className="w-3.5 h-3.5 text-[var(--primary)]" />
            <span>Precipitation</span>
          </div>
          <p className="text-lg font-bold text-[var(--text-primary)] mt-1 tabular-nums">
            {weather.current.precipitation} mm
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">Current hour</p>
        </div>

        <div className="bg-[var(--surface-raised)] border border-[var(--border)]/60 rounded-lg p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <Wind className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
            <span>Wind Speed</span>
          </div>
          <p className="text-lg font-bold text-[var(--text-primary)] mt-1 tabular-nums">
            {weather.current.windSpeed} km/h
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">10m surface</p>
        </div>
      </div>

      <div className={compact ? 'h-48' : 'h-64'}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
            <XAxis dataKey="day" tick={{ fontSize: 12, fill: 'var(--chart-axis)' }} />
            <YAxis yAxisId="temp" tick={{ fontSize: 12, fill: 'var(--chart-axis)' }} unit="°" />
            <YAxis
              yAxisId="rain"
              orientation="right"
              tick={{ fontSize: 12, fill: 'var(--chart-axis)' }}
              unit="mm"
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text-primary)',
                borderRadius: '10px',
                fontSize: '12px',
              }}
            />
            <Bar
              yAxisId="rain"
              dataKey="rainMm"
              name="Rainfall (mm)"
              fill={rainBarColor}
              fillOpacity={0.4}
              radius={[4, 4, 0, 0]}
            />
            <Line
              yAxisId="temp"
              type="monotone"
              dataKey="maxTemp"
              name="Max Temp (°C)"
              stroke="#D9A441"
              strokeWidth={2}
              dot={{ r: 3 }}
            />
            <Line
              yAxisId="temp"
              type="monotone"
              dataKey="minTemp"
              name="Min Temp (°C)"
              stroke={minTempColor}
              strokeWidth={2}
              dot={{ r: 3 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {weather.notices.length > 0 && (
        <div className="space-y-2 pt-1">
          {weather.notices.map((notice, idx) => (
            <div
              key={idx}
              className={`rounded-lg px-4 py-3 text-xs ${
                notice.severity === 'warning'
                  ? 'bg-[var(--warn-bg)] text-[var(--warn-text)] border border-[var(--gold)]/40'
                  : 'bg-[var(--surface-raised)] text-[var(--text-primary)] border border-[var(--border)]'
              }`}
            >
              <span className="font-semibold">{notice.title}: </span>
              <span>{notice.message}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
