import jwt, { type SignOptions } from 'jsonwebtoken';
import { UnauthorizedError } from '../../domain/errors';
import type { TokenPayload, TokenService } from '../../domain/ports';

export class JwtTokenService implements TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: SignOptions['expiresIn'] = '1d',
  ) {}

  sign(payload: TokenPayload): string {
    return jwt.sign({ role: payload.role }, this.secret, { subject: payload.sub, expiresIn: this.expiresIn });
  }

  verify(token: string): TokenPayload {
    try {
      const decoded = jwt.verify(token, this.secret) as jwt.JwtPayload;
      if (typeof decoded.sub !== 'string') throw new Error('missing subject');
      return { sub: decoded.sub, role: decoded.role };
    } catch {
      throw new UnauthorizedError('Invalid or expired token');
    }
  }
}
