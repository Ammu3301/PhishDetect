import modelArtifactJson from '../../ml_service/model_artifact.json';
import type {
  BatchScanItem,
  BatchScanResponse,
  ModelMetrics,
  PredictionLabel,
  RiskLevel,
  ScanRecord,
} from '../../shared/types.ts';
import {
  buildIndicators,
  extractUrlFeatures,
  featureObjectToVector,
  normalizeAndValidateUrl,
} from '../../shared/urlFeatures.ts';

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
  metrics: ModelMetrics;
  trees: TreeNode[];
}

const OFFLINE_SCANS_CACHE_KEY = 'phishdetect_offline_scans_v1';
const artifact = modelArtifactJson as unknown as ModelArtifact;

function predictTree(node: TreeNode, vector: number[]): number {
  let curr = node;
  while (!curr.leaf) {
    const val = vector[curr.featureIdx!];
    curr = val <= curr.threshold! ? curr.left! : curr.right!;
  }
  return curr.prob ?? 0;
}

function predictForest(vector: number[]): number {
  const trees = artifact.trees;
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

export function getOfflineModelMetrics(): ModelMetrics {
  return artifact.metrics;
}

export function runOfflineUrlScan(rawUrl: string): ScanRecord {
  const validation = normalizeAndValidateUrl(rawUrl);
  if (!validation.valid || !validation.normalizedUrl || !validation.parsed) {
    throw new Error(validation.error ?? 'Invalid URL.');
  }

  const normalizedUrl = validation.normalizedUrl;
  const domain = validation.parsed.hostname.toLowerCase();
  const features = extractUrlFeatures(normalizedUrl, validation.parsed);
  const vector = featureObjectToVector(features);
  const rawProb = predictForest(vector);
  const phishingProbability = Number(Math.max(0, Math.min(1, rawProb)).toFixed(4));
  const isPhishing = phishingProbability >= 0.5;
  const prediction: PredictionLabel = isPhishing
    ? 'Potentially Phishing'
    : 'Potentially Legitimate';

  const id =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? `offline-${crypto.randomUUID()}`
      : `offline-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;

  const record: ScanRecord = {
    id,
    userId: 'offline-local',
    url: rawUrl.trim(),
    normalizedUrl,
    domain,
    prediction,
    riskLevel: classifyRisk(phishingProbability),
    phishingProbability,
    extractedFeatures: features,
    indicators: buildIndicators(features, isPhishing),
    threatIntel: {
      checkedAt: new Date().toISOString(),
      dnsStatus: 'skipped',
      resolvedIps: [],
      tls: {
        status: 'skipped',
        issuer: null,
        validFrom: null,
        validTo: null,
        daysRemaining: null,
        authorized: null,
      },
      notes: ['Offline mode: scanned locally using the cached Random Forest model. DNS/TLS checks require an internet connection.'],
    },
    modelVersion: `${artifact.modelVersion} (offline)`,
    inferenceEngine: 'node-random-forest',
    scannedAt: new Date().toISOString(),
  };

  saveOfflineScan(record);
  return record;
}

export function runOfflineBatchScan(rawUrls: string[]): BatchScanResponse {
  const cleaned = rawUrls
    .map((u) => u.trim())
    .filter((u) => u.length > 0)
    .slice(0, 25);

  const results: BatchScanItem[] = [];
  let phishingCount = 0;
  let legitimateCount = 0;
  let invalidCount = 0;

  for (const url of cleaned) {
    try {
      const record = runOfflineUrlScan(url);
      if (record.prediction === 'Potentially Phishing') phishingCount += 1;
      else legitimateCount += 1;
      results.push({ inputUrl: url, status: 'ok', record });
    } catch (err) {
      invalidCount += 1;
      results.push({
        inputUrl: url,
        status: 'invalid',
        error: err instanceof Error ? err.message : 'Invalid URL.',
      });
    }
  }

  return {
    total: cleaned.length,
    scanned: phishingCount + legitimateCount,
    phishingCount,
    legitimateCount,
    invalidCount,
    results,
  };
}

export function loadOfflineScans(): ScanRecord[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(OFFLINE_SCANS_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as ScanRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveOfflineScan(record: ScanRecord): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const existing = loadOfflineScans();
    const next = [record, ...existing.filter((item) => item.id !== record.id)].slice(0, 100);
    localStorage.setItem(OFFLINE_SCANS_CACHE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function removeOfflineScan(id: string): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const next = loadOfflineScans().filter((item) => item.id !== id);
    localStorage.setItem(OFFLINE_SCANS_CACHE_KEY, JSON.stringify(next));
  } catch {
    // Ignore cleanly
  }
}
