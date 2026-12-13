import { ConflictError, UnauthorizedError } from '../domain/errors';
import { toPublicUser, type PublicUser } from '../domain/models';
import type { PasswordHasher, TokenService, UserRepository } from '../domain/ports';

export interface AuthResult {
  token: string;
  user: PublicUser;
}

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async register(_input: unknown): Promise<AuthResult> {
    throw new ConflictError('NOT_IMPLEMENTED', 'Not implemented');
  }

  async login(_input: unknown): Promise<AuthResult> {
    throw new UnauthorizedError();
  }

  async authenticate(_token: string): Promise<PublicUser> {
    throw new UnauthorizedError();
  }
}
