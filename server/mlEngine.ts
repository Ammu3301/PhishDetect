import fs from 'node:fs';
import path from 'node:path';
import type { ModelMetrics, PredictionLabel, RiskLevel, UrlFeatures } from '../shared/types.ts';
import {
  buildIndicators,
  extractUrlFeatures,
  featureObjectToVector,
  normalizeAndValidateUrl,
} from '../shared/urlFeatures.ts';

interface TreeNode {
  leaf: boolean;
  prob?: number;
  featureIdx?: number;
  threshold?: number;
  left?: TreeNode;
  right?: TreeNode;
}

interface ModelArtifact {
  modelVersion: string;
  algorithm: string;
  trainedAt: string;
  featureOrder: string[];
  metrics: ModelMetrics;
  trees: TreeNode[];
}

const artifactPath = path.resolve('ml_service/model_artifact.json');
if (!fs.existsSync(artifactPath)) {
  throw new Error(
    `Missing trained model artifact at ${artifactPath}. Run "npx tsx ml_service/train_rf.ts" first.`
  );
}

const loadedArtifact = JSON.parse(fs.readFileSync(artifactPath, 'utf-8')) as ModelArtifact;

export function getModelMetrics(): ModelMetrics {
  return loadedArtifact.metrics;
}

function predictTree(node: TreeNode, vector: number[]): number {
  let curr = node;
  while (!curr.leaf) {
    const val = vector[curr.featureIdx!];
    curr = val <= curr.threshold! ? curr.left! : curr.right!;
  }
  return curr.prob ?? 0;
}

function predictForest(vector: number[]): number {
  const trees = loadedArtifact.trees;
  let sum = 0;
  for (const tree of trees) {
    sum += predictTree(tree, vector);
  }
  return sum / trees.length;
}

function classifyRisk(phishingProbability: number): RiskLevel {
  if (phishingProbability >= 0.72) return 'High Risk';
  if (phishingProbability >= 0.42) return 'Moderate Risk';
  return 'Low Risk';
}

export interface PredictionResult {
  normalizedUrl: string;
  domain: string;
  prediction: PredictionLabel;
  riskLevel: RiskLevel;
  phishingProbability: number;
  extractedFeatures: UrlFeatures;
  indicators: string[];
  modelVersion: string;
  inferenceEngine: 'python-flask' | 'node-random-forest';
}

async function tryPythonFlaskService(
  normalizedUrl: string
): Promise<Partial<PredictionResult> | null> {
  const mlServiceUrl = process.env.ML_SERVICE_URL?.trim();
  if (!mlServiceUrl) return null;

  try {
    const parsedService = new URL(mlServiceUrl);
    if (parsedService.protocol !== 'http:' && parsedService.protocol !== 'https:') {
      return null;
    }
    const target = `${parsedService.origin}/predict`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const response = await fetch(target, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: normalizedUrl }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!response.ok) return null;
    const data = (await response.json()) as {
      prediction?: PredictionLabel;
      riskLevel?: RiskLevel;
      phishingProbability?: number;
      extractedFeatures?: UrlFeatures;
      modelVersion?: string;
    };
    if (
      typeof data.phishingProbability !== 'number' ||
      (data.prediction !== 'Potentially Phishing' && data.prediction !== 'Potentially Legitimate')
    ) {
      return null;
    }
    return {
      prediction: data.prediction,
      riskLevel: data.riskLevel ?? classifyRisk(data.phishingProbability),
      phishingProbability: Number(data.phishingProbability.toFixed(4)),
      extractedFeatures: data.extractedFeatures,
      modelVersion: data.modelVersion ?? loadedArtifact.modelVersion,
      inferenceEngine: 'python-flask',
    };
  } catch {
    return null;
  }
}

export async function runUrlPrediction(rawUrl: string): Promise<PredictionResult> {
  const validation = normalizeAndValidateUrl(rawUrl);
  if (!validation.valid || !validation.normalizedUrl || !validation.parsed) {
    throw new Error(validation.error ?? 'Invalid URL.');
  }

  const normalizedUrl = validation.normalizedUrl;
  const domain = validation.parsed.hostname.toLowerCase();
  const localFeatures = extractUrlFeatures(normalizedUrl, validation.parsed);

  // If a live Python Flask ML service is configured via ML_SERVICE_URL, use it first
  const flaskResult = await tryPythonFlaskService(normalizedUrl);
  if (flaskResult && typeof flaskResult.phishingProbability === 'number') {
    const features = flaskResult.extractedFeatures ?? localFeatures;
    const isPhishing = flaskResult.prediction === 'Potentially Phishing';
    return {
      normalizedUrl,
      domain,
      prediction: flaskResult.prediction!,
      riskLevel: flaskResult.riskLevel ?? classifyRisk(flaskResult.phishingProbability),
      phishingProbability: flaskResult.phishingProbability,
      extractedFeatures: features,
      indicators: buildIndicators(features, isPhishing),
      modelVersion: flaskResult.modelVersion ?? loadedArtifact.modelVersion,
      inferenceEngine: 'python-flask',
    };
  }

  // Run the exact trained Random Forest decision-tree ensemble loaded once on startup
  const vector = featureObjectToVector(localFeatures);
  const rawProb = predictForest(vector);
  const phishingProbability = Number(Math.max(0, Math.min(1, rawProb)).toFixed(4));
  const isPhishing = phishingProbability >= 0.5;
  const prediction: PredictionLabel = isPhishing
    ? 'Potentially Phishing'
    : 'Potentially Legitimate';

  return {
    normalizedUrl,
    domain,
    prediction,
    riskLevel: classifyRisk(phishingProbability),
    phishingProbability,
    extractedFeatures: localFeatures,
    indicators: buildIndicators(localFeatures, isPhishing),
    modelVersion: loadedArtifact.modelVersion,
    inferenceEngine: 'node-random-forest',
  };
}
