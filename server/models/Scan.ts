import mongoose, { Schema } from 'mongoose';
import type { PredictionLabel, RiskLevel, ThreatIntel, UrlFeatures } from '../../shared/types.ts';

export interface IScan {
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

const ScanSchema = new Schema<IScan>(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    url: { type: String, required: true, maxlength: 2048 },
    normalizedUrl: { type: String, required: true, maxlength: 2048 },
    domain: { type: String, required: true, index: true },
    prediction: {
      type: String,
      required: true,
      enum: ['Potentially Legitimate', 'Potentially Phishing'],
    },
    riskLevel: {
      type: String,
      required: true,
      enum: ['Low Risk', 'Moderate Risk', 'High Risk'],
    },
    phishingProbability: { type: Number, required: true, min: 0, max: 1 },
    extractedFeatures: { type: Schema.Types.Mixed, required: true },
    indicators: { type: [String], required: true, default: [] },
    threatIntel: { type: Schema.Types.Mixed, required: false },
    modelVersion: { type: String, required: true },
    inferenceEngine: {
      type: String,
      required: true,
      enum: ['python-flask', 'node-random-forest'],
    },
    scannedAt: { type: String, required: true, index: true },
  },
  { collection: 'scans', versionKey: false }
);

ScanSchema.index({ userId: 1, scannedAt: -1 });

export const ScanModel =
  (mongoose.models.Scan as mongoose.Model<IScan>) ||
  mongoose.model<IScan>('Scan', ScanSchema);
