import fs from 'fs';
import path from 'path';
import { CROPS_CATALOG } from '../data/cropsCatalog.ts';
import {
  type SerializedRandomForest,
  trainAndEvaluateRandomForest,
} from './randomForest.ts';

class DeterministicGen {
  private s = 20261218;
  next(): number {
    this.s = (1664525 * this.s + 1013904223) >>> 0;
    return this.s / 4294967296;
  }
  normal(mean: number, std: number, min: number, max: number): number {
    const u1 = Math.max(1e-7, this.next());
    const u2 = this.next();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    return Math.min(max, Math.max(min, mean + z * std));
  }
}

export function generateCuratedDatasetCsv(csvPath: string): void {
  const dir = path.dirname(csvPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const rng = new DeterministicGen();
  const header = 'N,P,K,temperature,humidity,ph,rainfall,label';
  const lines: string[] = [header];

  for (const crop of CROPS_CATALOG) {
    const nMean = (crop.preferredNMin + crop.preferredNMax) / 2;
    const nStd = Math.max(4, (crop.preferredNMax - crop.preferredNMin) / 3.8);

    const pMean = (crop.preferredPMin + crop.preferredPMax) / 2;
    const pStd = Math.max(3, (crop.preferredPMax - crop.preferredPMin) / 3.8);

    const kMean = (crop.preferredKMin + crop.preferredKMax) / 2;
    const kStd = Math.max(3, (crop.preferredKMax - crop.preferredKMin) / 3.8);

    const tMean = (crop.preferredTempMin + crop.preferredTempMax) / 2;
    const tStd = Math.max(1.2, (crop.preferredTempMax - crop.preferredTempMin) / 3.6);

    const hMean = (crop.preferredHumidityMin + crop.preferredHumidityMax) / 2;
    const hStd = Math.max(2.5, (crop.preferredHumidityMax - crop.preferredHumidityMin) / 3.6);

    const phMean = (crop.preferredPhMin + crop.preferredPhMax) / 2;
    const phStd = Math.max(0.25, (crop.preferredPhMax - crop.preferredPhMin) / 3.8);

    const rMean = (crop.preferredRainfallMin + crop.preferredRainfallMax) / 2;
    const rStd = Math.max(6, (crop.preferredRainfallMax - crop.preferredRainfallMin) / 3.5);

    for (let i = 0; i < 100; i++) {
      const n = rng.normal(nMean, nStd, 0, 150).toFixed(1);
      const p = rng.normal(pMean, pStd, 2, 150).toFixed(1);
      const k = rng.normal(kMean, kStd, 5, 210).toFixed(1);
      const temp = rng.normal(tMean, tStd, 5, 45).toFixed(2);
      const hum = rng.normal(hMean, hStd, 10, 99).toFixed(2);
      const ph = rng.normal(phMean, phStd, 4.0, 9.0).toFixed(2);
      const rain = rng.normal(rMean, rStd, 15, 350).toFixed(2);
      lines.push(`${n},${p},${k},${temp},${hum},${ph},${rain},${crop.id}`);
    }
  }

  fs.writeFileSync(csvPath, lines.join('\n') + '\n', 'utf-8');
}

export function loadAndCleanDataset(
  csvPath: string,
): Array<{ features: number[]; label: string }> {
  const raw = fs.readFileSync(csvPath, 'utf-8').trim();
  const lines = raw.split(/\r?\n/);
  const rows: Array<{ features: number[]; label: string }> = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const parts = line.split(',');
    if (parts.length !== 8) continue;

    const nums = parts.slice(0, 7).map(Number);
    const label = parts[7].trim().toLowerCase();
    if (nums.some((v) => !Number.isFinite(v))) continue;
    if (nums[5] < 3.5 || nums[5] > 9.5) continue;
    if (!label) continue;

    rows.push({ features: nums, label });
  }
  return rows;
}

export function ensureTrainedModelArtifact(
  csvPath: string,
  artifactPath: string,
): SerializedRandomForest {
  if (!fs.existsSync(csvPath)) {
    generateCuratedDatasetCsv(csvPath);
  }
  if (fs.existsSync(artifactPath)) {
    try {
      const parsed = JSON.parse(
        fs.readFileSync(artifactPath, 'utf-8'),
      ) as SerializedRandomForest;
      if (parsed && Array.isArray(parsed.trees) && parsed.trees.length > 0) {
        return parsed;
      }
    } catch {
      // Re-train if corrupted
    }
  }

  const rows = loadAndCleanDataset(csvPath);
  const forest = trainAndEvaluateRandomForest(
    rows,
    ['N', 'P', 'K', 'temperature', 'humidity', 'ph', 'rainfall'],
    { numTrees: 35, maxDepth: 10, seed: 42 },
  );

  const dir = path.dirname(artifactPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(artifactPath, JSON.stringify(forest), 'utf-8');
  return forest;
}
