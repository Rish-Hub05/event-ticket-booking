import type { SignOptions } from 'jsonwebtoken';
import type { BookingRepository, Clock, EventRepository, PasswordHasher, UserRepository } from './domain/ports';
import { JwtTokenService } from './infrastructure/security/JwtTokenService';
import { AuthService } from './services/AuthService';
import { BookingService } from './services/BookingService';
import { EventService } from './services/EventService';

export interface ServiceDependencies {
  users: UserRepository;
  events: EventRepository;
  bookings: BookingRepository;
  hasher: PasswordHasher;
  jwtSecret: string;
  jwtExpiresIn: SignOptions['expiresIn'];
  clock: Clock;
}

export interface Services {
  authService: AuthService;
  eventService: EventService;
  bookingService: BookingService;
}

/** Composition root: wire services to whichever adapters the caller supplies. */
export function buildServices(deps: ServiceDependencies): Services {
  const tokens = new JwtTokenService(deps.jwtSecret, deps.jwtExpiresIn);
  return {
    authService: new AuthService(deps.users, deps.hasher, tokens),
    eventService: new EventService(deps.events, deps.clock),
    bookingService: new BookingService(deps.events, deps.bookings, deps.clock),
  };
}
