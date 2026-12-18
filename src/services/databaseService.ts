import fs from 'fs';
import path from 'path';
import type { HistoryRecord, RecommendationResponse } from '../types/agri.ts';

interface StoreSchema {
  farms: Array<{
    id: string;
    location: string;
    area: number;
    area_unit: string;
    soil_type: string;
    created_at: string;
  }>;
  soilMeasurements: Array<{
    id: string;
    farm_id: string;
    nitrogen: number;
    phosphorus: number;
    potassium: number;
    ph: number;
    measurement_units: string;
    recorded_at: string;
  }>;
  history: HistoryRecord[];
}

export class LocalDatabase {
  private filePath: string;

  constructor(filePath: string) {
    this.filePath = filePath;
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(filePath)) {
      this.writeStore({ farms: [], soilMeasurements: [], history: [] });
    }
  }

  private readStore(): StoreSchema {
    try {
      const raw = fs.readFileSync(this.filePath, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<StoreSchema>;
      return {
        farms: Array.isArray(parsed.farms) ? parsed.farms : [],
        soilMeasurements: Array.isArray(parsed.soilMeasurements)
          ? parsed.soilMeasurements
          : [],
        history: Array.isArray(parsed.history) ? parsed.history : [],
      };
    } catch {
      return { farms: [], soilMeasurements: [], history: [] };
    }
  }

  private writeStore(store: StoreSchema): void {
    fs.writeFileSync(this.filePath, JSON.stringify(store, null, 2), 'utf-8');
  }

  listHistory(): HistoryRecord[] {
    const store = this.readStore();
    return [...store.history].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }

  saveRecommendation(response: RecommendationResponse): HistoryRecord {
    const store = this.readStore();
    const top = response.recommendations[0];
    const farmLocation = [
      response.input.district,
      response.input.state,
      response.input.country,
    ]
      .filter(Boolean)
      .join(', ');

    const farmId = `farm_${response.id.slice(0, 8)}`;
    store.farms.unshift({
      id: farmId,
      location: farmLocation,
      area: response.input.farmArea,
      area_unit: response.input.areaUnit,
      soil_type: response.input.soilType,
      created_at: response.createdAt,
    });

    store.soilMeasurements.unshift({
      id: `soil_${response.id.slice(0, 8)}`,
      farm_id: farmId,
      nitrogen: response.input.nitrogen,
      phosphorus: response.input.phosphorus,
      potassium: response.input.potassium,
      ph: response.input.ph,
      measurement_units: 'kg/ha (N, P, K), pH scale',
      recorded_at: response.createdAt,
    });

    const record: HistoryRecord = {
      id: response.id,
      createdAt: response.createdAt,
      farmLocation,
      input: response.input,
      topCropId: top?.cropId ?? 'unknown',
      topCropName: top?.cropName ?? 'Unknown',
      topSuitabilityScore: top?.suitabilityScore ?? 0,
      mode: response.mode,
      modelVersion: response.modelVersion,
      response,
    };

    // Avoid duplicate IDs
    store.history = [record, ...store.history.filter((h) => h.id !== record.id)].slice(0, 100);
    store.farms = store.farms.slice(0, 100);
    store.soilMeasurements = store.soilMeasurements.slice(0, 100);
    this.writeStore(store);
    return record;
  }

  deleteHistory(id: string): boolean {
    const store = this.readStore();
    const initialLen = store.history.length;
    store.history = store.history.filter((h) => h.id !== id);
    if (store.history.length === initialLen) return false;
    this.writeStore(store);
    return true;
  }
}
