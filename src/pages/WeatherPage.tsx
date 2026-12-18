import React, { useEffect, useState } from 'react';
import { Compass, MapPin, RefreshCw, Search } from 'lucide-react';
import { AppShell } from '../components/AppShell.tsx';
import { WeatherWidget } from '../components/WeatherWidget.tsx';
import { useAgri } from '../context/AgriContext.tsx';
import { apiClient } from '../services/apiClient.ts';

const PRESET_LOCATIONS = [
  { name: 'Ludhiana, Punjab', lat: 30.901, lon: 75.8573 },
  { name: 'Cuttack, Odisha', lat: 20.4625, lon: 85.883 },
  { name: 'Jodhpur, Rajasthan', lat: 26.2389, lon: 73.0243 },
  { name: 'Nashik, Maharashtra', lat: 19.9975, lon: 73.7898 },
];

export const WeatherPage: React.FC = () => {
  const { t, farmInput, weather, weatherLoading, weatherError, refreshWeather } = useAgri();
  const [query, setQuery] = useState('');
  const [matches, setMatches] = useState<
    Array<{
      name: string;
      admin1?: string;
      country?: string;
      latitude: number;
      longitude: number;
    }>
  >([]);
  const [searchMessage, setSearchMessage] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!weather && !weatherLoading) {
      if (farmInput?.latitude && farmInput?.longitude) {
        refreshWeather(
          farmInput.latitude,
          farmInput.longitude,
          `${farmInput.district}, ${farmInput.state}`,
        );
      } else {
        refreshWeather(28.6139, 77.209, 'New Delhi, India');
      }
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim().length < 2) {
      setSearchMessage('Enter at least 2 characters to search a city or district.');
      return;
    }
    setSearching(true);
    setSearchMessage(null);
    try {
      const res = await apiClient.geocode(query.trim());
      setMatches(res.results);
      if (res.results.length === 0) {
        setSearchMessage('No matching places found.');
      }
    } catch (err) {
      setSearchMessage(err instanceof Error ? err.message : 'Geocoding failed.');
    } finally {
      setSearching(false);
    }
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setSearchMessage('Browser geolocation is unavailable.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        refreshWeather(
          Number(pos.coords.latitude.toFixed(4)),
          Number(pos.coords.longitude.toFixed(4)),
          'Current GPS Location',
        );
      },
      (err) => setSearchMessage(`Location access unavailable (${err.message}).`),
      { timeout: 6000 },
    );
  };

  return (
    <AppShell
      title={t.navWeather}
      subtitle="Live Open-Meteo current observations, 7-day forecast trends, and farming weather notices"
      actions={
        weather && (
          <button
            type="button"
            onClick={() =>
              refreshWeather(weather.latitude, weather.longitude, weather.locationName)
            }
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--primary)] hover:border-[var(--primary)] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        )
      }
    >
      <div className="space-y-6">
        {/* Location Selector */}
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5 space-y-4">
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search farm district or city (e.g. Varanasi, Bhopal, Coimbatore)"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="px-4 py-2.5 text-xs font-semibold rounded-lg bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              {searching ? 'Searching...' : 'Search Weather'}
            </button>
            <button
              type="button"
              onClick={handleUseGps}
              className="px-4 py-2.5 text-xs font-semibold rounded-lg bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--primary)] hover:border-[var(--primary)] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Use GPS</span>
            </button>
          </form>

          {searchMessage && <p className="text-xs text-[var(--warn-text)]">{searchMessage}</p>}

          {matches.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {matches.map((m, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    refreshWeather(
                      m.latitude,
                      m.longitude,
                      [m.name, m.admin1].filter(Boolean).join(', '),
                    );
                    setMatches([]);
                  }}
                  className="text-left p-2.5 rounded-lg bg-[var(--surface-raised)] border border-[var(--border)] hover:border-[var(--primary)] text-xs cursor-pointer"
                >
                  <span className="font-semibold text-[var(--text-primary)]">{m.name}</span>
                  <span className="text-[var(--text-secondary)]">
                    {' '}
                    · {[m.admin1, m.country].filter(Boolean).join(', ')}
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[var(--text-secondary)] flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              <span>Quick locations:</span>
            </span>
            {PRESET_LOCATIONS.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => refreshWeather(p.lat, p.lon, p.name)}
                className="px-2.5 py-1 rounded-md bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--primary)] hover:border-[var(--primary)] font-medium cursor-pointer"
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>

        <WeatherWidget
          weather={weather}
          loading={weatherLoading}
          error={weatherError}
          onRetry={() => refreshWeather(28.6139, 77.209, 'New Delhi, India')}
        />

        {/* Daily Forecast Table */}
        {weather && weather.daily.length > 0 && (
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                7-Day Daily Forecast Breakdown
              </h3>
              <span className="text-xs text-[var(--text-secondary)]">
                Short-term weather forecast (not a full growing season climate average)
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[var(--surface-raised)] text-xs font-semibold text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Condition</th>
                    <th className="px-5 py-3 text-right">Min Temp</th>
                    <th className="px-5 py-3 text-right">Max Temp</th>
                    <th className="px-5 py-3 text-right">Precipitation</th>
                    <th className="px-5 py-3 text-right">Avg Humidity</th>
                    <th className="px-5 py-3 text-right">Max Wind</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] text-[var(--text-primary)]">
                  {weather.daily.map((d) => (
                    <tr key={d.date} className="hover:bg-[var(--surface-raised)]/60">
                      <td className="px-5 py-3 font-mono-data text-xs">{d.date}</td>
                      <td className="px-5 py-3 text-xs font-medium">{d.condition}</td>
                      <td className="px-5 py-3 text-right font-mono-data text-xs">
                        {d.tempMin} °C
                      </td>
                      <td className="px-5 py-3 text-right font-mono-data text-xs">
                        {d.tempMax} °C
                      </td>
                      <td className="px-5 py-3 text-right font-mono-data text-xs">
                        {d.precipitationMm} mm
                      </td>
                      <td className="px-5 py-3 text-right font-mono-data text-xs">
                        {d.humidityMean !== null ? `${d.humidityMean}%` : '—'}
                      </td>
                      <td className="px-5 py-3 text-right font-mono-data text-xs">
                        {d.windSpeedMax !== null ? `${d.windSpeedMax} km/h` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
};
