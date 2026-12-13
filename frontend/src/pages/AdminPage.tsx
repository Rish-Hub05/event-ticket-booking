import { useState } from 'react';
import { api } from '../api/client';
import type { EventFilters, EventInput, EventItem } from '../api/types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EventFormDialog } from '../components/EventFormDialog';
import { Modal } from '../components/Modal';
import { EmptyState, ErrorNotice, PageHeader } from '../components/PageHeader';
import { useToast } from '../components/Toast';
import { categoryStyle, formatDateTime, formatPrice } from '../lib/format';
import { useEvents } from '../lib/useEvents';

type Dialog = { kind: 'create' } | { kind: 'edit' | 'delete' | 'seats'; event: EventItem } | null;

export function AdminPage() {
  const notify = useToast();
  const [filters, setFilters] = useState<EventFilters>({});
  const { events, error, reload, replace, remove } = useEvents(filters, { all: true });
  const [dialog, setDialog] = useState<Dialog>(null);
  const close = () => setDialog(null);

  const create = async (input: EventInput) => {
    await api.createEvent(input);
    close();
    reload();
    notify(`Created ${input.name}`);
  };

  const update = (event: EventItem) => async (input: EventInput) => {
    const { event: updated } = await api.updateEvent(event.id, input);
    replace(updated);
    close();
    notify(`Saved changes to ${updated.name}`);
  };

  const destroy = (event: EventItem) => async () => {
    await api.deleteEvent(event.id);
    remove(event.id);
    close();
    notify(`Deleted ${event.name}`);
  };

  return (
    <>
      <PageHeader
        title="Manage events"
        description="Every event, past and upcoming. Event codes must be unique."
        action={
          <button type="button" className="btn btn-ink" onClick={() => setDialog({ kind: 'create' })}>
            New event
          </button>
        }
      />

      <label htmlFor="admin-search" className="sr-only">
        Search events by name
      </label>
      <input
        id="admin-search"
        type="search"
        placeholder="Search events by name"
        className="field mb-6 max-w-md py-3"
        value={filters.name ?? ''}
        onChange={(e) => setFilters({ name: e.target.value })}
      />

      {error && <ErrorNotice message={error} onRetry={reload} />}
      {!events && !error && <p className="text-muted">Loading events…</p>}
      {events?.length === 0 && <EmptyState title={filters.name ? 'No events match that name' : 'No events yet'} />}

      {events && events.length > 0 && (
        <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
          <table className="w-full text-left text-sm">
            <thead className="hidden bg-paper text-ink-soft md:table-header-group">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Event</th>
                <th scope="col" className="px-4 py-3 font-semibold">When</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">Price</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">Seats</th>
                <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id} className="grid grid-cols-2 gap-x-4 gap-y-1 border-t border-line p-4 first:border-t-0 md:table-row md:p-0">
                  <td className="col-span-2 md:px-4 md:py-3">
                    <p className="font-semibold">{event.name}</p>
                    <p className="text-xs text-muted">
                      <span className="font-semibold" style={{ color: categoryStyle[event.category].ink }}>
                        {categoryStyle[event.category].label}
                      </span>{' '}
                      in {event.venue}. Code {event.code}
                    </p>
                  </td>
                  <td className="col-span-2 text-ink-soft md:px-4 md:py-3">{formatDateTime(event.dateTime)}</td>
                  <td className="md:px-4 md:py-3 md:text-right">{formatPrice(event.ticketPrice)}</td>
                  <td className={`text-right tabular-nums md:px-4 md:py-3 ${event.seatsAvailable === 0 ? 'font-semibold text-danger' : ''}`}>
                    {event.seatsAvailable === 0 ? 'Sold out' : `${event.seatsAvailable} left`}
                  </td>
                  <td className="col-span-2 pt-2 md:px-4 md:py-3">
                    <div className="flex flex-wrap justify-end gap-2">
                      <button type="button" className="btn btn-quiet px-3 py-1.5" onClick={() => setDialog({ kind: 'seats', event })}>
                        Add seats
                      </button>
                      <button type="button" className="btn btn-quiet px-3 py-1.5" onClick={() => setDialog({ kind: 'edit', event })}>
                        Edit
                      </button>
                      <button type="button" className="btn btn-danger px-3 py-1.5" onClick={() => setDialog({ kind: 'delete', event })}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {dialog?.kind === 'create' && <EventFormDialog onClose={close} onSubmit={create} />}
      {dialog?.kind === 'edit' && <EventFormDialog event={dialog.event} onClose={close} onSubmit={update(dialog.event)} />}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog title={`Delete ${dialog.event.name}?`} confirmLabel="Delete event" destructive onConfirm={destroy(dialog.event)} onClose={close}>
          The event will be removed from the listings. Existing bookings stay in people's history but can no longer be cancelled.
        </ConfirmDialog>
      )}
      {dialog?.kind === 'seats' && (
        <AddSeatsDialog
          event={dialog.event}
          onClose={close}
          onSaved={(updated, seats) => {
            replace(updated);
            close();
            notify(`Added ${seats} seats to ${updated.name}`);
          }}
        />
      )}
    </>
  );
}

function AddSeatsDialog({ event, onClose, onSaved }: { event: EventItem; onClose: () => void; onSaved: (event: EventItem, seats: number) => void }) {
  const [seats, setSeats] = useState('50');
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const { event: updated } = await api.addSeats(event.id, Number(seats));
      onSaved(updated, Number(seats));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add seats');
    }
  };

  return (
    <Modal title={`Add seats to ${event.name}`} onClose={onClose}>
      <form onSubmit={submit}>
        <p className="text-ink-soft">Currently {event.seatsAvailable} seats available.</p>
        <label htmlFor="add-seats" className="field-label mt-4">
          Seats to add
        </label>
        <input id="add-seats" type="number" min={1} step={1} inputMode="numeric" className="field" value={seats} onChange={(e) => setSeats(e.target.value)} />
        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" className="btn btn-quiet" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Add seats
          </button>
        </div>
      </form>
    </Modal>
  );
}
