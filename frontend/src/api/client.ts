import type { Booking, EventFilters, EventInput, EventItem, User } from './types';

/** Base URL for the API. Empty means same origin (Vite proxy in dev, Express in production). */
const BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
const TOKEN_KEY = 'stubs.token';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** Called when the server rejects our token, so the app can sign the user out. */
let onUnauthorized: () => void = () => {};
export const setUnauthorizedHandler = (handler: () => void) => {
  onUnauthorized = handler;
};

async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = tokenStore.get();
  const response = await fetch(`${BASE_URL}/api${path}`, {
    method: options.method ?? 'GET',
    headers: {
      ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (response.status === 204) return undefined as T;

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && token) onUnauthorized();
    const error = data?.error ?? {};
    throw new ApiError(response.status, error.code ?? 'UNKNOWN', error.message ?? 'Something went wrong. Please try again.');
  }
  return data as T;
}

const toQuery = (filters: EventFilters) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === '') continue;
    // datetime-local / date inputs are local time; send unambiguous ISO timestamps.
    if (key === 'from') params.set(key, new Date(`${value}T00:00:00`).toISOString());
    else if (key === 'to') params.set(key, new Date(`${value}T23:59:59.999`).toISOString());
    else params.set(key, String(value));
  }
  return params.toString();
};

type AuthResponse = { token: string; user: User };

export const api = {
  register: (body: { name: string; email: string; password: string }) =>
    request<AuthResponse>('/auth/register', { method: 'POST', body }),
  login: (body: { email: string; password: string }) => request<AuthResponse>('/auth/login', { method: 'POST', body }),
  me: () => request<{ user: User }>('/auth/me'),

  listEvents: () => request<{ events: EventItem[] }>('/events'),
  searchEvents: (filters: EventFilters) => request<{ events: EventItem[] }>(`/events/search?${toQuery(filters)}`),
  createEvent: (body: EventInput) => request<{ event: EventItem }>('/events', { method: 'POST', body }),
  updateEvent: (id: string, body: Partial<EventInput>) => request<{ event: EventItem }>(`/events/${id}`, { method: 'PUT', body }),
  deleteEvent: (id: string) => request<void>(`/events/${id}`, { method: 'DELETE' }),
  addSeats: (id: string, seats: number) => request<{ event: EventItem }>(`/events/${id}/add-seats`, { method: 'POST', body: { seats } }),

  bookEvent: (id: string, tickets: number) => request<{ booking: Booking }>(`/events/${id}/book`, { method: 'POST', body: { tickets } }),
  myBookings: () => request<{ bookings: Booking[] }>('/bookings/me'),
  cancelBooking: (id: string) => request<{ booking: Booking }>(`/bookings/${id}/cancel`, { method: 'POST' }),
};

export { toQuery as buildSearchQuery };
