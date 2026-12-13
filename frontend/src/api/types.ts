/** API response shapes. Dates arrive as ISO strings over JSON. */
export type Role = 'user' | 'admin';

export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'comedy', 'festival'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface EventItem {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: Category;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  description?: string;
}

export interface Booking {
  id: string;
  eventId: string;
  event: { code: string; name: string; venue: string; dateTime: string };
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  bookedAt: string;
  status: 'confirmed' | 'cancelled';
  cancelledAt?: string;
}

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: Category | '';
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
}

export type EventInput = Omit<EventItem, 'id'>;
