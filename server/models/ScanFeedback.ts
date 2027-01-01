import mongoose, { Schema } from 'mongoose';
import type { PredictionLabel } from '../../shared/types.ts';

export interface IScanFeedback {
  id: string;
  scanId: string;
  userId: string;
  url: string;
  modelPrediction: PredictionLabel;
  suggestedLabel: PredictionLabel;
  note: string;
  createdAt: string;
}

const ScanFeedbackSchema = new Schema<IScanFeedback>(
  {
    id: { type: String, required: true, unique: true, index: true },
    scanId: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    url: { type: String, required: true },
    modelPrediction: {
      type: String,
      enum: ['Potentially Legitimate', 'Potentially Phishing'],
      required: true,
    },
    suggestedLabel: {
      type: String,
      enum: ['Potentially Legitimate', 'Potentially Phishing'],
      required: true,
    },
    note: { type: String, default: '', maxlength: 500 },
    createdAt: { type: String, required: true },
  },
  { versionKey: false, collection: 'scan_feedback' }
);

ScanFeedbackSchema.index({ userId: 1, scanId: 1 });

export const ScanFeedbackModel =
  mongoose.models.ScanFeedback ??
  mongoose.model<IScanFeedback>('ScanFeedback', ScanFeedbackSchema);
