/**
 * Input validation for all use cases. Services parse untrusted input
 * through these schemas, so business rules hold no matter which
 * transport (HTTP, script, test) calls them.
 */
import { z } from 'zod';
import { ValidationError } from './errors';

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(80),
  email: z.string().trim().toLowerCase().pipe(z.email('A valid email is required')),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, 'Email is required'),
  password: z.string().min(1, 'Password is required'),
});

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
