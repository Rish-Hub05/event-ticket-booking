import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../domain/errors';

interface ErrorBody {
  error: { code: string; message: string; details?: unknown };
}

const isBodyParserError = (err: unknown): err is { type: string; status: number } =>
  typeof err === 'object' && err !== null && 'type' in err && 'status' in err;

/** Translate thrown errors into a consistent JSON error shape. */
export function errorHandler(err: unknown, _req: Request, res: Response<ErrorBody>, _next: NextFunction) {
  if (err instanceof AppError) {
    const body: ErrorBody = { error: { code: err.code, message: err.message } };
    if (err.details !== undefined) body.error.details = err.details;
    return res.status(err.status).json(body);
  }

  if (isBodyParserError(err) && err.status < 500) {
    return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'Request body is not valid JSON' } });
  }

  console.error(err);
  return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } });
}

export function notFoundHandler(_req: Request, res: Response<ErrorBody>) {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
}
