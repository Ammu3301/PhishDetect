import mongoose, { Schema } from 'mongoose';

export interface IPasswordReset {
  id: string;
  userId: string;
  codeHash: string;
  expiresAt: number;
  attempts: number;
  used: boolean;
  createdAt: string;
}

const PasswordResetSchema = new Schema<IPasswordReset>(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    codeHash: { type: String, required: true },
    expiresAt: { type: Number, required: true },
    attempts: { type: Number, required: true, default: 0 },
    used: { type: Boolean, required: true, default: false },
    createdAt: { type: String, required: true },
  },
  { collection: 'password_resets', versionKey: false }
);

export const PasswordResetModel =
  (mongoose.models.PasswordReset as mongoose.Model<IPasswordReset>) ||
  mongoose.model<IPasswordReset>('PasswordReset', PasswordResetSchema);
