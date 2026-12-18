export interface DecisionTreeNode {
  featureIndex?: number;
  threshold?: number;
  left?: DecisionTreeNode;
  right?: DecisionTreeNode;
  classProbs?: number[];
}

export interface SerializedRandomForest {
  modelType: string;
  modelVersion: string;
  trainedAt: string;
  features: string[];
  labels: string[];
  numTrees: number;
  maxDepth: number;
  datasetRows: number;
  trainRows: number;
  testRows: number;
  accuracy: number;
  macroPrecision: number;
  macroRecall: number;
  macroF1: number;
  confusionMatrix: number[][];
  featureImportances: number[];
  edaSummary: Array<{
    crop: string;
    count: number;
    avgN: number;
    avgP: number;
    avgK: number;
    avgTemp: number;
    avgHumidity: number;
    avgPh: number;
    avgRainfall: number;
  }>;
  trees: DecisionTreeNode[];
}

export interface DatasetSample {
  features: number[];
  labelIndex: number;
}

class SeededRng {
  private state: number;
  constructor(seed: number) {
    this.state = seed >>> 0;
  }
  next(): number {
    this.state = (1664525 * this.state + 1013904223) >>> 0;
    return this.state / 4294967296;
  }
  int(maxExclusive: number): number {
    return Math.floor(this.next() * maxExclusive);
  }
}

function giniFromCounts(counts: number[], total: number): number {
  if (total === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < counts.length; i++) {
    const p = counts[i] / total;
    sumSq += p * p;
  }
  return 1 - sumSq;
}

function buildTree(
  samples: DatasetSample[],
  numClasses: number,
  numFeatures: number,
  maxFeaturesPerSplit: number,
  maxDepth: number,
  minSamplesSplit: number,
  depth: number,
  rng: SeededRng,
  importanceAccum: number[],
): DecisionTreeNode {
  const counts = new Array<number>(numClasses).fill(0);
  for (const s of samples) counts[s.labelIndex]++;
  const n = samples.length;

  const isPure = counts.some((c) => c === n);
  if (depth >= maxDepth || n < minSamplesSplit || isPure) {
    return {
      classProbs: counts.map((c) => (n > 0 ? c / n : 0)),
    };
  }

  const parentGini = giniFromCounts(counts, n);

  // Sample random subset of features
  const featIndices = Array.from({ length: numFeatures }, (_, i) => i);
  for (let i = featIndices.length - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    [featIndices[i], featIndices[j]] = [featIndices[j], featIndices[i]];
  }
  const candidateFeatures = featIndices.slice(0, maxFeaturesPerSplit);

  let bestGain = 0;
  let bestFeature = -1;
  let bestThreshold = 0;

  for (const featIdx of candidateFeatures) {
    const sorted = [...samples].sort((a, b) => a.features[featIdx] - b.features[featIdx]);
    const leftCounts = new Array<number>(numClasses).fill(0);
    const rightCounts = [...counts];

    for (let i = 0; i < n - 1; i++) {
      const label = sorted[i].labelIndex;
      leftCounts[label]++;
      rightCounts[label]--;

      const v1 = sorted[i].features[featIdx];
      const v2 = sorted[i + 1].features[featIdx];
      if (v1 === v2) continue;

      const leftN = i + 1;
      const rightN = n - leftN;
      const weightedGini =
        (leftN / n) * giniFromCounts(leftCounts, leftN) +
        (rightN / n) * giniFromCounts(rightCounts, rightN);
      const gain = parentGini - weightedGini;

      if (gain > bestGain) {
        bestGain = gain;
        bestFeature = featIdx;
        bestThreshold = (v1 + v2) / 2;
      }
    }
  }

  if (bestFeature === -1 || bestGain <= 1e-7) {
    return {
      classProbs: counts.map((c) => (n > 0 ? c / n : 0)),
    };
  }

  importanceAccum[bestFeature] += n * bestGain;

  const leftSamples: DatasetSample[] = [];
  const rightSamples: DatasetSample[] = [];
  for (const s of samples) {
    if (s.features[bestFeature] <= bestThreshold) {
      leftSamples.push(s);
    } else {
      rightSamples.push(s);
    }
  }

  if (leftSamples.length === 0 || rightSamples.length === 0) {
    return {
      classProbs: counts.map((c) => (n > 0 ? c / n : 0)),
    };
  }

  return {
    featureIndex: bestFeature,
    threshold: Number(bestThreshold.toFixed(4)),
    left: buildTree(
      leftSamples,
      numClasses,
      numFeatures,
      maxFeaturesPerSplit,
      maxDepth,
      minSamplesSplit,
      depth + 1,
      rng,
      importanceAccum,
    ),
    right: buildTree(
      rightSamples,
      numClasses,
      numFeatures,
      maxFeaturesPerSplit,
      maxDepth,
      minSamplesSplit,
      depth + 1,
      rng,
      importanceAccum,
    ),
  };
}

function predictTree(node: DecisionTreeNode, features: number[]): number[] {
  if (node.classProbs) return node.classProbs;
  if (
    node.featureIndex !== undefined &&
    node.threshold !== undefined &&
    node.left &&
    node.right
  ) {
    if (features[node.featureIndex] <= node.threshold) {
      return predictTree(node.left, features);
    }
    return predictTree(node.right, features);
  }
  return [];
}

export function predictForestProbabilities(
  forest: SerializedRandomForest,
  features: number[],
): Array<{ label: string; probability: number }> {
  const numClasses = forest.labels.length;
  const probSum = new Array<number>(numClasses).fill(0);

  for (const tree of forest.trees) {
    const probs = predictTree(tree, features);
    for (let c = 0; c < numClasses; c++) {
      probSum[c] += probs[c] ?? 0;
    }
  }

  const treeCount = forest.trees.length || 1;
  return forest.labels.map((label, idx) => ({
    label,
    probability: probSum[idx] / treeCount,
  }));
}

export function trainAndEvaluateRandomForest(
  rows: Array<{ features: number[]; label: string }>,
  featureNames: string[],
  options?: { numTrees?: number; maxDepth?: number; seed?: number },
): SerializedRandomForest {
  const numTrees = options?.numTrees ?? 35;
  const maxDepth = options?.maxDepth ?? 10;
  const seed = options?.seed ?? 42;
  const rng = new SeededRng(seed);

  const labels = Array.from(new Set(rows.map((r) => r.label))).sort();
  const labelToIndex = new Map<string, number>(labels.map((l, i) => [l, i]));
  const numClasses = labels.length;
  const numFeatures = featureNames.length;

  // Stratified 80/20 split
  const byClass: DatasetSample[][] = Array.from({ length: numClasses }, () => []);
  for (const r of rows) {
    const idx = labelToIndex.get(r.label)!;
    byClass[idx].push({ features: r.features, labelIndex: idx });
  }

  const trainSamples: DatasetSample[] = [];
  const testSamples: DatasetSample[] = [];

  for (const clsSamples of byClass) {
    const shuffled = [...clsSamples];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = rng.int(i + 1);
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const splitIdx = Math.max(1, Math.floor(shuffled.length * 0.8));
    trainSamples.push(...shuffled.slice(0, splitIdx));
    testSamples.push(...shuffled.slice(splitIdx));
  }

  // EDA Summary on full cleaned dataset
  const edaSummary = labels.map((crop, idx) => {
    const items = byClass[idx];
    const count = items.length || 1;
    const mean = (fIdx: number) =>
      Number((items.reduce((acc, s) => acc + s.features[fIdx], 0) / count).toFixed(1));
    return {
      crop,
      count: items.length,
      avgN: mean(0),
      avgP: mean(1),
      avgK: mean(2),
      avgTemp: mean(3),
      avgHumidity: mean(4),
      avgPh: Number((items.reduce((acc, s) => acc + s.features[5], 0) / count).toFixed(2)),
      avgRainfall: mean(6),
    };
  });

  const maxFeaturesPerSplit = Math.max(1, Math.round(Math.sqrt(numFeatures)));
  const importanceAccum = new Array<number>(numFeatures).fill(0);
  const trees: DecisionTreeNode[] = [];

  for (let t = 0; t < numTrees; t++) {
    const bootstrap: DatasetSample[] = [];
    for (let i = 0; i < trainSamples.length; i++) {
      bootstrap.push(trainSamples[rng.int(trainSamples.length)]);
    }
    trees.push(
      buildTree(
        bootstrap,
        numClasses,
        numFeatures,
        maxFeaturesPerSplit,
        maxDepth,
        4,
        0,
        rng,
        importanceAccum,
      ),
    );
  }

  const impTotal = importanceAccum.reduce((a, b) => a + b, 0) || 1;
  const featureImportances = importanceAccum.map((v) => Number((v / impTotal).toFixed(4)));

  // Evaluate strictly on held-out test set
  const confusionMatrix: number[][] = Array.from({ length: numClasses }, () =>
    new Array<number>(numClasses).fill(0),
  );

  const tempForestShell: SerializedRandomForest = {
    modelType: 'RandomForestClassifier (CART Gini Ensemble)',
    modelVersion: 'rf-agriset-1.0.0',
    trainedAt: new Date().toISOString(),
    features: featureNames,
    labels,
    numTrees,
    maxDepth,
    datasetRows: rows.length,
    trainRows: trainSamples.length,
    testRows: testSamples.length,
    accuracy: 0,
    macroPrecision: 0,
    macroRecall: 0,
    macroF1: 0,
    confusionMatrix,
    featureImportances,
    edaSummary,
    trees,
  };

  let correct = 0;
  for (const sample of testSamples) {
    const probs = predictForestProbabilities(tempForestShell, sample.features);
    let bestIdx = 0;
    let bestProb = -1;
    for (let i = 0; i < probs.length; i++) {
      if (probs[i].probability > bestProb) {
        bestProb = probs[i].probability;
        bestIdx = i;
      }
    }
    confusionMatrix[sample.labelIndex][bestIdx]++;
    if (bestIdx === sample.labelIndex) correct++;
  }

  const accuracy = testSamples.length > 0 ? correct / testSamples.length : 0;

  let precisionSum = 0;
  let recallSum = 0;
  let f1Sum = 0;

  for (let c = 0; c < numClasses; c++) {
    const tp = confusionMatrix[c][c];
    let fp = 0;
    let fn = 0;
    for (let i = 0; i < numClasses; i++) {
      if (i !== c) {
        fp += confusionMatrix[i][c];
        fn += confusionMatrix[c][i];
      }
    }
    const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
    const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
    precisionSum += precision;
    recallSum += recall;
    f1Sum += f1;
  }

  tempForestShell.accuracy = Number(accuracy.toFixed(4));
  tempForestShell.macroPrecision = Number((precisionSum / numClasses).toFixed(4));
  tempForestShell.macroRecall = Number((recallSum / numClasses).toFixed(4));
  tempForestShell.macroF1 = Number((f1Sum / numClasses).toFixed(4));

  return tempForestShell;
}
