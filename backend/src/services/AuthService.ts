import { ConflictError, UnauthorizedError } from '../domain/errors';
import { toPublicUser, type PublicUser } from '../domain/models';
import type { PasswordHasher, TokenService, UserRepository } from '../domain/ports';
import { loginSchema, parseInput, registerSchema } from '../domain/validation';

export interface AuthResult {
  token: string;
  user: PublicUser;
}

const INVALID_CREDENTIALS = 'Invalid email or password';

/** Registration, login and token-based identity resolution. */
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  /** Register a new account. Public sign-ups are always regular users. */
  async register(input: unknown): Promise<AuthResult> {
    const { name, email, password } = parseInput(registerSchema, input);

    if (await this.users.findByEmail(email)) {
      throw new ConflictError('EMAIL_TAKEN', 'An account with this email already exists');
    }

    const passwordHash = await this.hasher.hash(password);
    const user = await this.users.create({ name, email, passwordHash, role: 'user' });
    return this.issueToken(toPublicUser(user));
  }

  /** Exchange credentials for a token. Unknown email and wrong password look identical to callers. */
  async login(input: unknown): Promise<AuthResult> {
    const { email, password } = parseInput(loginSchema, input);

    const user = await this.users.findByEmail(email);
    const passwordMatches = user ? await this.hasher.compare(password, user.passwordHash) : false;
    if (!user || !passwordMatches) throw new UnauthorizedError(INVALID_CREDENTIALS);

    return this.issueToken(toPublicUser(user));
  }

  /** Resolve the current user from a bearer token; the role is re-read from storage, not trusted from the token. */
  async authenticate(token: string): Promise<PublicUser> {
    const { sub } = this.tokens.verify(token);
    const user = await this.users.findById(sub);
    if (!user) throw new UnauthorizedError('Account no longer exists');
    return toPublicUser(user);
  }

  private issueToken(user: PublicUser): AuthResult {
    return { token: this.tokens.sign({ sub: user.id, role: user.role }), user };
  }
}
