import { AuthService } from '../../src/services/AuthService';
import { BcryptPasswordHasher } from '../../src/infrastructure/security/BcryptPasswordHasher';
import { JwtTokenService } from '../../src/infrastructure/security/JwtTokenService';
import { InMemoryUserRepository } from '../fakes/inMemoryRepositories';

describe('AuthService', () => {
  let users: InMemoryUserRepository;
  let tokens: JwtTokenService;
  let auth: AuthService;

  beforeEach(() => {
    users = new InMemoryUserRepository();
    tokens = new JwtTokenService('test-secret', '1h');
    auth = new AuthService(users, new BcryptPasswordHasher(4), tokens);
  });

  const validRegistration = { name: 'Asha Rao', email: 'Asha@Example.com', password: 'secret123' };

  describe('register', () => {
    it('creates a regular user and returns a token without exposing the password hash', async () => {
      const result = await auth.register(validRegistration);

      expect(result.user).toMatchObject({ name: 'Asha Rao', email: 'asha@example.com', role: 'user' });
      expect(result.user).not.toHaveProperty('passwordHash');
      expect(tokens.verify(result.token)).toMatchObject({ sub: result.user.id, role: 'user' });
    });

    it('stores a hashed password, never the plain text', async () => {
      await auth.register(validRegistration);
      const stored = await users.findByEmail('asha@example.com');

      expect(stored?.passwordHash).toBeDefined();
      expect(stored?.passwordHash).not.toBe('secret123');
    });

    it('rejects an email that is already registered (case-insensitive)', async () => {
      await auth.register(validRegistration);

      await expect(auth.register({ ...validRegistration, email: 'asha@example.com' })).rejects.toMatchObject({
        status: 409,
        code: 'EMAIL_TAKEN',
      });
    });

    it.each([
      ['a missing name', { ...validRegistration, name: '' }],
      ['an invalid email', { ...validRegistration, email: 'not-an-email' }],
      ['a password shorter than 6 characters', { ...validRegistration, password: '123' }],
    ])('rejects %s', async (_label, input) => {
      await expect(auth.register(input)).rejects.toMatchObject({ status: 400, code: 'VALIDATION_ERROR' });
    });

    it('ignores any attempt to self-assign the admin role', async () => {
      const result = await auth.register({ ...validRegistration, role: 'admin' } as never);
      expect(result.user.role).toBe('user');
    });
  });

  describe('login', () => {
    beforeEach(async () => {
      await auth.register(validRegistration);
    });

    it('returns a token for valid credentials', async () => {
      const result = await auth.login({ email: 'ASHA@example.com', password: 'secret123' });

      expect(result.user.email).toBe('asha@example.com');
      expect(tokens.verify(result.token).sub).toBe(result.user.id);
    });

    it('rejects a wrong password with a generic message', async () => {
      await expect(auth.login({ email: 'asha@example.com', password: 'wrong-pass' })).rejects.toMatchObject({
        status: 401,
        message: 'Invalid email or password',
      });
    });

    it('rejects an unknown email with the same generic message', async () => {
      await expect(auth.login({ email: 'nobody@example.com', password: 'secret123' })).rejects.toMatchObject({
        status: 401,
        message: 'Invalid email or password',
      });
    });
  });

  describe('authenticate', () => {
    it('resolves the user behind a valid token', async () => {
      const { token, user } = await auth.register(validRegistration);
      await expect(auth.authenticate(token)).resolves.toMatchObject({ id: user.id, role: 'user' });
    });

    it('rejects a tampered token', async () => {
      const { token } = await auth.register(validRegistration);
      await expect(auth.authenticate(`${token}x`)).rejects.toMatchObject({ status: 401 });
    });

    it('rejects a token whose user no longer exists', async () => {
      const orphan = tokens.sign({ sub: 'missing-user', role: 'user' });
      await expect(auth.authenticate(orphan)).rejects.toMatchObject({ status: 401 });
    });
  });
});
