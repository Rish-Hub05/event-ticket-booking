/** Mongoose schemas. Kept in the infrastructure layer; services never see them. */
import { Schema, model, type InferSchemaType } from 'mongoose';
import { EVENT_CATEGORIES } from '../../domain/models';

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

const eventSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    category: { type: String, enum: EVENT_CATEGORIES, required: true },
    dateTime: { type: Date, required: true, index: true },
    ticketPrice: { type: Number, required: true, min: 0 },
    seatsAvailable: { type: Number, required: true, min: 0 },
    description: { type: String, trim: true },
  },
  { timestamps: true },
);

const eventSnapshotSchema = new Schema(
  {
    code: { type: String, required: true },
    name: { type: String, required: true },
    venue: { type: String, required: true },
    dateTime: { type: Date, required: true },
  },
  { _id: false },
);

const bookingSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  event: { type: eventSnapshotSchema, required: true },
  tickets: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, required: true, min: 0 },
  totalPrice: { type: Number, required: true, min: 0 },
  bookedAt: { type: Date, required: true },
  status: { type: String, enum: ['confirmed', 'cancelled'], required: true, default: 'confirmed' },
  cancelledAt: { type: Date },
});

export const UserModel = model('User', userSchema);
export const EventModel = model('Event', eventSchema);
export const BookingModel = model('Booking', bookingSchema);

export type UserDoc = InferSchemaType<typeof userSchema> & { _id: unknown; createdAt: Date };
export type EventDoc = InferSchemaType<typeof eventSchema> & { _id: unknown; createdAt: Date; updatedAt: Date };
export type BookingDoc = InferSchemaType<typeof bookingSchema> & { _id: unknown };
