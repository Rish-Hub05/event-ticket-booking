/** Test data builders: valid defaults, override only what a test cares about. */

export const FIXED_NOW = new Date('2027-01-15T10:00:00.000Z');

export const inDays = (days: number, from: Date = FIXED_NOW) =>
  new Date(from.getTime() + days * 24 * 60 * 60 * 1000);

let counter = 0;

export const anEventInput = (overrides: Record<string, unknown> = {}) => {
  counter += 1;
  return {
    code: `EVT-${counter.toString().padStart(4, '0')}`,
    name: 'Coldplay: Music of the Spheres',
    venue: 'DY Patil Stadium, Mumbai',
    category: 'concert',
    dateTime: inDays(30).toISOString(),
    ticketPrice: 2500,
    seatsAvailable: 100,
    ...overrides,
  };
};
