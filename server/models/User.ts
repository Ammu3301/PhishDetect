import mongoose, { Schema } from 'mongoose';

export interface IUser {
  id: string;
  fullName: string;
  email: string;
  bio?: string;
  organization?: string;
  jobRole?: string;
  passwordHash: string;
  pinHash: string;
  tokenVersion: number;
  failedPinAttempts: number;
  pinLockedUntil: number;
  failedLoginAttempts: number;
  loginLockedUntil: number;
  createdAt: string;
}

const UserSchema = new Schema<IUser>(
  {
    id: { type: String, required: true, unique: true, index: true },
    fullName: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    bio: { type: String, default: '', maxlength: 300 },
    organization: { type: String, default: '', maxlength: 100 },
    jobRole: { type: String, default: '', maxlength: 80 },
    passwordHash: { type: String, required: true },
    pinHash: { type: String, required: true },
    tokenVersion: { type: Number, required: true, default: 1 },
    failedPinAttempts: { type: Number, required: true, default: 0 },
    pinLockedUntil: { type: Number, required: true, default: 0 },
    failedLoginAttempts: { type: Number, required: true, default: 0 },
    loginLockedUntil: { type: Number, required: true, default: 0 },
    createdAt: { type: String, required: true },
  },
  { collection: 'users', versionKey: false }
);

export const UserModel =
  (mongoose.models.User as mongoose.Model<IUser>) ||
  mongoose.model<IUser>('User', UserSchema);
