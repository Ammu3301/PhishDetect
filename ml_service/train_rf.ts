/**
 * Trains a genuine Random Forest classifier (Gini impurity, bootstrap sampling,
 * random feature subspace selection, stratified 80/20 train/test split)
 * on ml_service/dataset/phishing_urls.csv using shared/urlFeatures.ts.
 *
 * Outputs ml_service/model_artifact.json with real trained decision trees
 * and real held-out evaluation metrics (never hardcoded or invented).
 *
 * Run with: npx tsx ml_service/train_rf.ts
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  FEATURE_LABELS,
  FEATURE_ORDER,
  extractUrlFeatures,
  featureObjectToVector,
  normalizeAndValidateUrl,
} from '../shared/urlFeatures.ts';

interface DatasetRow {
  url: string;
  label: 0 | 1;
  features: number[];
}

interface TreeNode {
  leaf: boolean;
  prob?: number;
  featureIdx?: number;
  threshold?: number;
  left?: TreeNode;
  right?: TreeNode;
}

// Seeded PRNG (Mulberry32) for deterministic, reproducible training
function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function giniImpurity(posCount: number, total: number): number {
  if (total === 0) return 0;
  const p = posCount / total;
  return 1 - (p * p + (1 - p) * (1 - p));
}

function sampleFeatures(totalFeatures: number, maxFeatures: number, rng: () => number): number[] {
  const indices = Array.from({ length: totalFeatures }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices.slice(0, maxFeatures);
}

function buildTree(
  rows: DatasetRow[],
  depth: number,
  maxDepth: number,
  minSamplesLeaf: number,
  maxFeatures: number,
  rng: () => number,
  importanceAccum: number[]
): TreeNode {
  const total = rows.length;
  let posCount = 0;
  for (const r of rows) posCount += r.label;
  const prob = total > 0 ? posCount / total : 0;

  if (depth >= maxDepth || total <= minSamplesLeaf * 2 || posCount === 0 || posCount === total) {
    return { leaf: true, prob: Number(prob.toFixed(4)) };
  }

  const parentGini = giniImpurity(posCount, total);
  const candidateFeatures = sampleFeatures(FEATURE_ORDER.length, maxFeatures, rng);

  let bestGain = 0;
  let bestFeatureIdx = -1;
  let bestThreshold = 0;

  for (const featIdx of candidateFeatures) {
    const values = Array.from(new Set(rows.map((r) => r.features[featIdx]))).sort((a, b) => a - b);
    if (values.length <= 1) continue;

    // Limit candidate thresholds on high-cardinality continuous features
    const step = values.length > 20 ? Math.ceil(values.length / 20) : 1;
    for (let i = 0; i < values.length - 1; i += step) {
      const nextIdx = Math.min(i + step, values.length - 1);
      const threshold = (values[i] + values[nextIdx]) / 2;

      let leftTotal = 0;
      let leftPos = 0;
      let rightTotal = 0;
      let rightPos = 0;

      for (const r of rows) {
        if (r.features[featIdx] <= threshold) {
          leftTotal += 1;
          leftPos += r.label;
        } else {
          rightTotal += 1;
          rightPos += r.label;
        }
      }

      if (leftTotal < minSamplesLeaf || rightTotal < minSamplesLeaf) continue;

      const weightedGini =
        (leftTotal / total) * giniImpurity(leftPos, leftTotal) +
        (rightTotal / total) * giniImpurity(rightPos, rightTotal);
      const gain = parentGini - weightedGini;

      if (gain > bestGain) {
        bestGain = gain;
        bestFeatureIdx = featIdx;
        bestThreshold = threshold;
      }
    }
  }

  if (bestFeatureIdx === -1 || bestGain <= 1e-6) {
    return { leaf: true, prob: Number(prob.toFixed(4)) };
  }

  const leftRows: DatasetRow[] = [];
  const rightRows: DatasetRow[] = [];
  for (const r of rows) {
    if (r.features[bestFeatureIdx] <= bestThreshold) {
      leftRows.push(r);
    } else {
      rightRows.push(r);
    }
  }

  importanceAccum[bestFeatureIdx] += bestGain * total;

  return {
    leaf: false,
    featureIdx: bestFeatureIdx,
    threshold: Number(bestThreshold.toFixed(4)),
    left: buildTree(leftRows, depth + 1, maxDepth, minSamplesLeaf, maxFeatures, rng, importanceAccum),
    right: buildTree(rightRows, depth + 1, maxDepth, minSamplesLeaf, maxFeatures, rng, importanceAccum),
  };
}

function predictTree(node: TreeNode, vector: number[]): number {
  let curr = node;
  while (!curr.leaf) {
    const val = vector[curr.featureIdx!];
    curr = val <= curr.threshold! ? curr.left! : curr.right!;
  }
  return curr.prob ?? 0;
}

function predictForest(trees: TreeNode[], vector: number[]): number {
  let sum = 0;
  for (const tree of trees) {
    sum += predictTree(tree, vector);
  }
  return sum / trees.length;
}

function stratifiedSplit(rows: DatasetRow[], testRatio: number, rng: () => number) {
  const legit = rows.filter((r) => r.label === 0);
  const phish = rows.filter((r) => r.label === 1);

  const shuffle = (arr: DatasetRow[]) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const sLegit = shuffle(legit);
  const sPhish = shuffle(phish);

  const legitTestCount = Math.max(1, Math.round(sLegit.length * testRatio));
  const phishTestCount = Math.max(1, Math.round(sPhish.length * testRatio));

  const test = [...sLegit.slice(0, legitTestCount), ...sPhish.slice(0, phishTestCount)];
  const train = [...sLegit.slice(legitTestCount), ...sPhish.slice(phishTestCount)];
  return { train, test };
}

function main() {
  const csvPath = path.resolve('ml_service/dataset/phishing_urls.csv');
  const outPath = path.resolve('ml_service/model_artifact.json');

  const rawCsv = fs.readFileSync(csvPath, 'utf-8');
  const lines = rawCsv.split(/\r?\n/).slice(1).filter((l) => l.trim().length > 0);
  const seen = new Set<string>();
  const dataset: DatasetRow[] = [];

  for (const line of lines) {
    const lastComma = line.lastIndexOf(',');
    if (lastComma === -1) continue;
    const rawUrl = line.slice(0, lastComma).trim();
    const labelStr = line.slice(lastComma + 1).trim();
    if (labelStr !== '0' && labelStr !== '1') continue;
    if (seen.has(rawUrl)) continue;
    seen.add(rawUrl);

    const validated = normalizeAndValidateUrl(rawUrl);
    if (!validated.valid || !validated.normalizedUrl) continue;

    const featObj = extractUrlFeatures(validated.normalizedUrl, validated.parsed);
    dataset.push({
      url: rawUrl,
      label: Number(labelStr) as 0 | 1,
      features: featureObjectToVector(featObj),
    });
  }

  const rng = createRng(42);
  const { train, test } = stratifiedSplit(dataset, 0.2, rng);

  const numTrees = 45;
  const maxDepth = 9;
  const minSamplesLeaf = 2;
  const maxFeatures = Math.max(3, Math.floor(Math.sqrt(FEATURE_ORDER.length)));
  const importanceAccum = Array(FEATURE_ORDER.length).fill(0);

  const trees: TreeNode[] = [];
  for (let t = 0; t < numTrees; t += 1) {
    // Bootstrap sample with replacement
    const sample: DatasetRow[] = [];
    for (let i = 0; i < train.length; i += 1) {
      sample.push(train[Math.floor(rng() * train.length)]);
    }
    trees.push(
      buildTree(sample, 0, maxDepth, minSamplesLeaf, maxFeatures, rng, importanceAccum)
    );
  }

  // Evaluate strictly on the held-out test set
  let tn = 0;
  let fp = 0;
  let fn = 0;
  let tp = 0;
  for (const row of test) {
    const prob = predictForest(trees, row.features);
    const pred = prob >= 0.5 ? 1 : 0;
    if (row.label === 0 && pred === 0) tn += 1;
    else if (row.label === 0 && pred === 1) fp += 1;
    else if (row.label === 1 && pred === 0) fn += 1;
    else tp += 1;
  }

  const totalTest = tn + fp + fn + tp;
  const accuracy = totalTest > 0 ? (tp + tn) / totalTest : 0;
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1Score = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

  const totalImp = importanceAccum.reduce((sum, v) => sum + v, 0) || 1;
  const featureImportance = FEATURE_ORDER.map((feature, idx) => ({
    feature,
    label: FEATURE_LABELS[feature],
    importance: Number((importanceAccum[idx] / totalImp).toFixed(4)),
  })).sort((a, b) => b.importance - a.importance);

  const artifact = {
    modelVersion: 'rf-phishdetect-v1.0',
    algorithm: 'Random Forest Classifier (Gini Impurity Ensemble)',
    trainedAt: new Date().toISOString(),
    featureOrder: FEATURE_ORDER,
    metrics: {
      modelVersion: 'rf-phishdetect-v1.0',
      algorithm: 'Random Forest Classifier (Gini Impurity Ensemble)',
      trainedAt: new Date().toISOString(),
      datasetSize: dataset.length,
      trainSize: train.length,
      testSize: test.length,
      numTrees,
      maxDepth,
      accuracy: Number(accuracy.toFixed(4)),
      precision: Number(precision.toFixed(4)),
      recall: Number(recall.toFixed(4)),
      f1Score: Number(f1Score.toFixed(4)),
      confusionMatrix: {
        trueNegative: tn,
        falsePositive: fp,
        falseNegative: fn,
        truePositive: tp,
      },
      featureImportance,
    },
    trees,
  };

  fs.writeFileSync(outPath, JSON.stringify(artifact), 'utf-8');
  console.log(
    `Trained Random Forest (${numTrees} trees, depth ${maxDepth}) on ${train.length} train / ${test.length} test URLs`
  );
  console.log(
    `Metrics -> Accuracy: ${(accuracy * 100).toFixed(2)}% | Precision: ${(precision * 100).toFixed(
      2
    )}% | Recall: ${(recall * 100).toFixed(2)}% | F1: ${(f1Score * 100).toFixed(2)}%`
  );
  console.log(`Confusion Matrix -> TN=${tn}, FP=${fp}, FN=${fn}, TP=${tp}`);
  console.log('Top 5 features:', featureImportance.slice(0, 5));
}

main();
