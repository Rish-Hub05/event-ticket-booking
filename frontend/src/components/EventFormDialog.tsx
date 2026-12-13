import { useState, type FormEvent } from 'react';
import { CATEGORIES, type Category, type EventInput, type EventItem } from '../api/types';
import { categoryStyle, toLocalInputValue } from '../lib/format';
import { Modal } from './Modal';

interface EventFormDialogProps {
  /** Present when editing; absent when creating. */
  event?: EventItem;
  onClose: () => void;
  onSubmit: (input: EventInput) => Promise<void>;
}

const emptyForm = { code: '', name: '', venue: '', category: '' as Category | '', dateTime: '', ticketPrice: '', seatsAvailable: '', description: '' };

export function EventFormDialog({ event, onClose, onSubmit }: EventFormDialogProps) {
  const editing = Boolean(event);
  const [form, setForm] = useState(() =>
    event
      ? {
          code: event.code,
          name: event.name,
          venue: event.venue,
          category: event.category,
          dateTime: toLocalInputValue(event.dateTime),
          ticketPrice: String(event.ticketPrice),
          seatsAvailable: String(event.seatsAvailable),
          description: event.description ?? '',
        }
      : emptyForm,
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [key]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onSubmit({
        code: form.code.trim(),
        name: form.name.trim(),
        venue: form.venue.trim(),
        category: form.category as Category,
        dateTime: form.dateTime ? new Date(form.dateTime).toISOString() : '',
        ticketPrice: Number(form.ticketPrice),
        seatsAvailable: Number(form.seatsAvailable),
        ...(form.description.trim() ? { description: form.description.trim() } : {}),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the event');
      setBusy(false);
    }
  };

  return (
    <Modal title={editing ? 'Edit event' : 'New event'} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="ev-code" className="field-label">
            Event code
          </label>
          <input id="ev-code" required className="field uppercase" value={form.code} onChange={set('code')} placeholder="e.g. JAZZ-PUNE" />
        </div>
        <div>
          <label htmlFor="ev-category" className="field-label">
            Category
          </label>
          <select id="ev-category" required className="field" value={form.category} onChange={set('category')}>
            <option value="" disabled>
              Choose…
            </option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {categoryStyle[c].label}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="ev-name" className="field-label">
            Name
          </label>
          <input id="ev-name" required className="field" value={form.name} onChange={set('name')} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="ev-venue" className="field-label">
            Venue
          </label>
          <input id="ev-venue" required className="field" value={form.venue} onChange={set('venue')} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="ev-date" className="field-label">
            Date and time
          </label>
          <input id="ev-date" type="datetime-local" required className="field" value={form.dateTime} onChange={set('dateTime')} />
        </div>
        <div>
          <label htmlFor="ev-price" className="field-label">
            Ticket price (₹)
          </label>
          <input id="ev-price" type="number" min={0} step="1" required inputMode="decimal" className="field" value={form.ticketPrice} onChange={set('ticketPrice')} />
        </div>
        <div>
          <label htmlFor="ev-seats" className="field-label">
            Seats available
          </label>
          <input id="ev-seats" type="number" min={0} step="1" required inputMode="numeric" className="field" value={form.seatsAvailable} onChange={set('seatsAvailable')} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="ev-description" className="field-label">
            Description (optional)
          </label>
          <textarea id="ev-description" rows={3} className="field" value={form.description} onChange={set('description')} />
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger sm:col-span-2">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3 sm:col-span-2">
          <button type="button" className="btn btn-quiet" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {editing ? 'Save changes' : 'Create event'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
