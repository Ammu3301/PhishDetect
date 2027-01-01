export type PredictionLabel = 'Potentially Legitimate' | 'Potentially Phishing';

export type RiskLevel = 'Low Risk' | 'Moderate Risk' | 'High Risk';

export interface UrlFeatures {
  urlLength: number;
  domainLength: number;
  pathLength: number;
  queryLength: number;
  numDots: number;
  numSubdomains: number;
  numHyphens: number;
  numSpecialChars: number;
  numDigits: number;
  numSlashes: number;
  usesHttps: 0 | 1;
  hasIpAddress: 0 | 1;
  isShortener: 0 | 1;
  hasSuspiciousKeywords: number;
  hasAtSymbol: 0 | 1;
  hasDoubleSlashInPath: 0 | 1;
  hasPunycode: 0 | 1;
  digitRatio: number;
  hostnameEntropy: number;
  hasNonStandardPort: 0 | 1;
  hasSuspiciousTld: 0 | 1;
}

export interface ThreatIntel {
  checkedAt: string;
  dnsStatus: 'resolved' | 'unresolved' | 'blocked_private' | 'skipped' | 'unavailable';
  resolvedIps: string[];
  tls: {
    status: 'valid' | 'expired' | 'untrusted' | 'not_https' | 'skipped' | 'unavailable';
    issuer: string | null;
    validFrom: string | null;
    validTo: string | null;
    daysRemaining: number | null;
    authorized: boolean | null;
  };
  notes: string[];
}

export interface ScanRecord {
  id: string;
  userId: string;
  url: string;
  normalizedUrl: string;
  domain: string;
  prediction: PredictionLabel;
  riskLevel: RiskLevel;
  phishingProbability: number;
  extractedFeatures: UrlFeatures;
  indicators: string[];
  threatIntel?: ThreatIntel;
  modelVersion: string;
  inferenceEngine: 'python-flask' | 'node-random-forest';
  scannedAt: string;
}

export interface BatchScanItem {
  inputUrl: string;
  status: 'ok' | 'invalid';
  error?: string;
  record?: ScanRecord;
}

export interface BatchScanResponse {
  total: number;
  scanned: number;
  phishingCount: number;
  legitimateCount: number;
  invalidCount: number;
  results: BatchScanItem[];
}

export interface ScanFeedbackRecord {
  id: string;
  scanId: string;
  userId: string;
  url: string;
  modelPrediction: PredictionLabel;
  suggestedLabel: PredictionLabel;
  note: string;
  createdAt: string;
}

export interface DashboardStats {
  totalScans: number;
  phishingCount: number;
  legitimateCount: number;
  totalModelPredictions: number;
  highRiskCount: number;
  moderateRiskCount: number;
  lowRiskCount: number;
  recentScans: ScanRecord[];
  dailyBreakdown: Array<{
    date: string;
    legitimate: number;
    phishing: number;
  }>;
  riskBreakdown: Array<{
    name: string;
    count: number;
  }>;
}

export interface ModelMetrics {
  modelVersion: string;
  algorithm: string;
  trainedAt: string;
  datasetSize: number;
  trainSize: number;
  testSize: number;
  numTrees: number;
  maxDepth: number;
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  confusionMatrix: {
    trueNegative: number;
    falsePositive: number;
    falseNegative: number;
    truePositive: number;
  };
  featureImportance: Array<{
    feature: string;
    label: string;
    importance: number;
  }>;
}

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  bio?: string;
  organization?: string;
  jobRole?: string;
  createdAt: string;
}

export type PageRoute =
  | 'home'
  | 'scanner'
  | 'dashboard'
  | 'history'
  | 'about'
  | 'contact'
  | 'profile';
