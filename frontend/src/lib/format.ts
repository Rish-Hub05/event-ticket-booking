import type { Category } from '../api/types';

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

export const formatPrice = (amount: number) => rupees.format(amount);

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

/** Parts used by the ticket stub's date block. */
export const dateParts = (iso: string) => {
  const date = new Date(iso);
  return {
    month: date.toLocaleString('en-IN', { month: 'short' }),
    day: date.getDate(),
    weekday: date.toLocaleString('en-IN', { weekday: 'short' }),
    time: date.toLocaleString('en-IN', { hour: 'numeric', minute: '2-digit' }),
  };
};

export const pluralize = (count: number, singular: string, plural = `${singular}s`) =>
  `${count} ${count === 1 ? singular : plural}`;

/** Each category gets a quiet tint for the ticket stub and a deeper ink for its label. */
export const categoryStyle: Record<Category, { tint: string; ink: string; label: string }> = {
  concert: { tint: '#EEDDF5', ink: '#6B2A86', label: 'Concert' },
  conference: { tint: '#D9F0EA', ink: '#0F5E54', label: 'Conference' },
  sports: { tint: '#DDE7FB', ink: '#1E40AF', label: 'Sports' },
  theatre: { tint: '#F9E0D7', ink: '#9A3412', label: 'Theatre' },
  comedy: { tint: '#FBF0CC', ink: '#7A5200', label: 'Comedy' },
  festival: { tint: '#FADCE8', ink: '#9D174D', label: 'Festival' },
};

/** Convert an ISO string to the value format of <input type="datetime-local">. */
export const toLocalInputValue = (iso: string) => {
  const date = new Date(iso);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};
