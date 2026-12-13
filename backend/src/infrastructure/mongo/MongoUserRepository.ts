import { ConflictError } from '../../domain/errors';
import type { Role, User } from '../../domain/models';
import type { UserRepository } from '../../domain/ports';
import { isDuplicateKeyError, isValidId } from './helpers';
import { UserModel, type UserDoc } from './models';

const toUser = (doc: UserDoc): User => ({
  id: String(doc._id),
  name: doc.name,
  email: doc.email,
  passwordHash: doc.passwordHash,
  role: doc.role as Role,
  createdAt: doc.createdAt,
});

export class MongoUserRepository implements UserRepository {
  async findByEmail(email: string) {
    const doc = await UserModel.findOne({ email: email.toLowerCase() }).lean<UserDoc>();
    return doc ? toUser(doc) : null;
  }

  async findById(id: string) {
    if (!isValidId(id)) return null;
    const doc = await UserModel.findById(id).lean<UserDoc>();
    return doc ? toUser(doc) : null;
  }

  async create(input: { name: string; email: string; passwordHash: string; role: Role }) {
    try {
      const doc = await UserModel.create(input);
      return toUser(doc.toObject() as UserDoc);
    } catch (error) {
      if (isDuplicateKeyError(error)) throw new ConflictError('EMAIL_TAKEN', 'An account with this email already exists');
      throw error;
    }
  }
}
