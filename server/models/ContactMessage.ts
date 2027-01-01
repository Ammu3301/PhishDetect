import mongoose, { Schema } from 'mongoose';

export interface IContactMessage {
  id: string;
  userId?: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

const ContactMessageSchema = new Schema<IContactMessage>(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String },
    name: { type: String, required: true, maxlength: 80 },
    email: { type: String, required: true, maxlength: 120 },
    subject: { type: String, required: true, maxlength: 120 },
    message: { type: String, required: true, maxlength: 1500 },
    createdAt: { type: String, required: true },
  },
  { collection: 'contact_messages', versionKey: false }
);

export const ContactMessageModel =
  (mongoose.models.ContactMessage as mongoose.Model<IContactMessage>) ||
  mongoose.model<IContactMessage>('ContactMessage', ContactMessageSchema);
