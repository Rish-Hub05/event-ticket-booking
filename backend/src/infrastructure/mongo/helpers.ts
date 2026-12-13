import { isValidObjectId } from 'mongoose';

/** Ids that are not valid ObjectIds can never exist, so callers treat them as "not found". */
export const isValidId = (id: string) => typeof id === 'string' && isValidObjectId(id) && /^[a-f0-9]{24}$/i.test(id);

/** Escape user input before using it inside a regular expression. */
export const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const isDuplicateKeyError = (error: unknown) =>
  typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000;
