/**
 * Input validation for all use cases. Services parse untrusted input
 * through these schemas, so business rules hold no matter which
 * transport (HTTP, script, test) calls them.
 */
import { z } from 'zod';
import { ValidationError } from './errors';
import { EVENT_CATEGORIES } from './models';

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(80),
  email: z.string().trim().toLowerCase().pipe(z.email('A valid email is required')),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, 'Email is required'),
  password: z.string().min(1, 'Password is required'),
});

/** Event codes are compared case-insensitively, so they are stored trimmed and upper-cased. */
const eventCode = z
  .string()
  .trim()
  .min(2, 'Event code must be at least 2 characters')
  .max(30)
  .regex(/^[A-Za-z0-9-_]+$/, 'Event code may contain only letters, numbers, "-" and "_"')
  .transform((code) => code.toUpperCase());

const wholeNumber = (label: string, min: number) =>
  z
    .number({ error: `${label} must be a number` })
    .int(`${label} must be a whole number`)
    .min(min, `${label} must be at least ${min}`);

export const eventSchema = z.object({
  code: eventCode,
  name: z.string().trim().min(1, 'Name is required').max(120),
  venue: z.string().trim().min(1, 'Venue is required').max(160),
  category: z.enum(EVENT_CATEGORIES, { error: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}` }),
  dateTime: z.coerce.date({ error: 'Date and time must be a valid date' }),
  ticketPrice: z.number({ error: 'Ticket price must be a number' }).min(0, 'Ticket price cannot be negative'),
  seatsAvailable: wholeNumber('Seats available', 0),
  description: z.string().trim().max(1000).optional(),
});

export const eventUpdateSchema = eventSchema
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, { message: 'Provide at least one field to update' });

/** Query-string values arrive as strings; blank values mean "no filter". */
const blankToUndefined = (value: unknown) => (value === '' || value === null ? undefined : value);
const optionalQueryNumber = (label: string) =>
  z.preprocess(blankToUndefined, z.coerce.number({ error: `${label} must be a number` }).min(0).optional());
const optionalQueryDate = (label: string) =>
  z.preprocess(blankToUndefined, z.coerce.date({ error: `${label} must be a valid date` }).optional());
const optionalQueryText = z.preprocess(blankToUndefined, z.string().trim().max(120).optional());

export const eventSearchSchema = z
  .object({
    name: optionalQueryText,
    venue: optionalQueryText,
    category: z.preprocess(blankToUndefined, z.enum(EVENT_CATEGORIES).optional()),
    from: optionalQueryDate('"from"'),
    to: optionalQueryDate('"to"'),
    minPrice: optionalQueryNumber('Minimum price'),
    maxPrice: optionalQueryNumber('Maximum price'),
  })
  .refine((q) => !(q.from && q.to) || q.from <= q.to, { message: '"from" must be on or before "to"', path: ['from'] })
  .refine((q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice, {
    message: 'Minimum price must not exceed maximum price',
    path: ['minPrice'],
  });

export const addSeatsSchema = z.object({ seats: wholeNumber('Seats', 1) });

export const bookTicketsSchema = z.object({ tickets: wholeNumber('Number of tickets', 1) });

/** Parse input with a schema, converting failures into a ValidationError with field details. */
export function parseInput<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const fields = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || undefined,
      message: issue.message,
    }));
    throw new ValidationError(fields[0]?.message ?? 'Invalid input', fields);
  }
  return result.data;
}
