import type { NextFunction, Request, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../../domain/errors';
import type { PublicUser } from '../../domain/models';
import type { AuthService } from '../../services/AuthService';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: PublicUser;
    }
  }
}

/** Require a valid `Authorization: Bearer <token>` header and attach the user to the request. */
export const authenticate =
  (authService: AuthService) => async (req: Request, _res: Response, next: NextFunction) => {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) throw new UnauthorizedError();
    req.user = await authService.authenticate(token);
    next();
  };

/** Allow only admins through. Must run after `authenticate`. */
export const requireAdmin = (req: Request, _res: Response, next: NextFunction) => {
  if (req.user?.role !== 'admin') throw new ForbiddenError('Admin access required');
  next();
};

/** The authenticated user; routes using this are always behind `authenticate`. */
export const currentUser = (req: Request): PublicUser => {
  if (!req.user) throw new UnauthorizedError();
  return req.user;
};
