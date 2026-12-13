import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { Booking } from '../api/types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState, ErrorNotice, PageHeader } from '../components/PageHeader';
import { useToast } from '../components/Toast';
import { canCancelBooking } from '../lib/eventStatus';
import { dateParts, formatDateTime, formatPrice, pluralize } from '../lib/format';

export function MyBookingsPage() {
  const notify = useToast();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toCancel, setToCancel] = useState<Booking | null>(null);

  const load = useCallback(() => {
    setError(null);
    api
      .myBookings()
      .then(({ bookings }) => setBookings(bookings))
      .catch((e: Error) => setError(e.message));
  }, []);

  useEffect(load, [load]);

  const cancel = async (booking: Booking) => {
    const { booking: updated } = await api.cancelBooking(booking.id);
    setBookings((current) => current?.map((b) => (b.id === updated.id ? updated : b)) ?? null);
    setToCancel(null);
    notify(`Cancelled ${pluralize(booking.tickets, 'ticket')} for ${booking.event.name}`);
  };

  return (
    <>
      <PageHeader title="My bookings" description="Tickets you have booked. You can cancel any booking until its event starts." />

      {error && <ErrorNotice message={error} onRetry={load} />}
      {!bookings && !error && <p className="text-muted">Loading your bookings…</p>}
      {bookings?.length === 0 && (
        <EmptyState title="No bookings yet">
          <p>When you book tickets, they will show up here.</p>
          <Link to="/" className="btn btn-primary mt-5">
            Browse events
          </Link>
        </EmptyState>
      )}

      <ul className="grid gap-5 lg:grid-cols-2">
        {bookings?.map((booking) => (
          <li key={booking.id}>
            <BookingStub booking={booking} onCancel={() => setToCancel(booking)} />
          </li>
        ))}
      </ul>

      {toCancel && (
        <ConfirmDialog
          title="Cancel this booking?"
          confirmLabel="Yes, cancel it"
          destructive
          onConfirm={() => cancel(toCancel)}
          onClose={() => setToCancel(null)}
        >
          Your {pluralize(toCancel.tickets, 'ticket')} for <strong>{toCancel.event.name}</strong> will be released for others to book.
        </ConfirmDialog>
      )}
    </>
  );
}

function BookingStub({ booking, onCancel }: { booking: Booking; onCancel: () => void }) {
  const cancelled = booking.status === 'cancelled';
  const cancellable = canCancelBooking(booking);
  const when = dateParts(booking.event.dateTime);

  return (
    <article className={`ticket ${cancelled ? 'opacity-70' : ''}`} aria-label={booking.event.name}>
      <div className="flex min-w-0 flex-col gap-2 p-5">
        <h2 className={`font-display text-xl leading-tight font-bold ${cancelled ? 'line-through decoration-2' : ''}`}>{booking.event.name}</h2>
        <p className="text-sm text-muted">{booking.event.venue}</p>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1 text-sm">
          <dt className="text-muted">Tickets</dt>
          <dd className="font-semibold">{booking.tickets}</dd>
          <dt className="text-muted">Total paid</dt>
          <dd className="font-semibold">{formatPrice(booking.totalPrice)}</dd>
          <dt className="text-muted">Booked</dt>
          <dd>{formatDateTime(booking.bookedAt)}</dd>
        </dl>
        {cancellable && (
          <button type="button" className="btn btn-danger mt-3 self-start py-1.5" onClick={onCancel}>
            Cancel booking
          </button>
        )}
      </div>
      <div className={`ticket-stub flex flex-col items-center justify-center gap-2 p-4 text-center ${cancelled ? 'bg-line/60' : 'bg-marigold/25'}`}>
        <p className="text-sm font-semibold">{when.month}</p>
        <p className="font-display text-5xl leading-none font-extrabold tabular-nums">{when.day}</p>
        <p className="text-xs text-ink-soft">{when.time}</p>
        {cancelled ? (
          <span className="mt-2 -rotate-6 rounded-md border-2 border-danger px-2 py-0.5 text-sm font-bold text-danger">Cancelled</span>
        ) : (
          <span className="mt-2 text-xs font-semibold text-success">{cancellable ? 'Confirmed' : 'Attended'}</span>
        )}
      </div>
    </article>
  );
}
