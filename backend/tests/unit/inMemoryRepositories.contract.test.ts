import { describeRepositoryContracts } from '../contracts/repositoryContracts';
import { InMemoryBookingRepository, InMemoryEventRepository, InMemoryUserRepository } from '../fakes/inMemoryRepositories';

describeRepositoryContracts('In-memory fakes', {
  users: () => new InMemoryUserRepository(),
  events: () => new InMemoryEventRepository(),
  bookings: () => new InMemoryBookingRepository(),
  missingId: '00000000-0000-4000-8000-000000000000',
});
