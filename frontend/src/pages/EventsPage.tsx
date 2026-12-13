import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { EventFilters, EventItem } from '../api/types';
import { BookingDialog } from '../components/BookingDialog';
import { FilterBar, hasActiveFilters } from '../components/FilterBar';
import { EmptyState, ErrorNotice, PageHeader } from '../components/PageHeader';
import { TicketCard } from '../components/TicketCard';
import { useToast } from '../components/Toast';
import { useAuth } from '../auth/AuthContext';
import { pluralize } from '../lib/format';
import { useEvents } from '../lib/useEvents';

export function EventsPage() {
  const { user } = useAuth();
  const notify = useToast();
  const [filters, setFilters] = useState<EventFilters>({});
  const { events, error, reload, replace } = useEvents(filters);
  const [booking, setBooking] = useState<EventItem | null>(null);
  const filtering = hasActiveFilters(filters);

  const confirmBooking = async (tickets: number) => {
    if (!booking) return;
    await api.bookEvent(booking.id, tickets);
    replace({ ...booking, seatsAvailable: booking.seatsAvailable - tickets });
    setBooking(null);
    notify(`Booked ${pluralize(tickets, 'ticket')} for ${booking.name}`);
  };

  return (
    <>
      <PageHeader
        title={user ? `What's on, ${user.name.split(' ')[0]}?` : "What's on"}
        description={filtering ? 'Search covers past events too, so you can look something up after it happened.' : 'Upcoming events, soonest first.'}
      />
      <FilterBar filters={filters} onChange={setFilters} />

      {error && <ErrorNotice message={error} onRetry={reload} />}
      {!events && !error && <p className="text-muted">Loading events…</p>}
      {events?.length === 0 &&
        (filtering ? (
          <EmptyState title="No events match these filters">
            <button type="button" className="btn btn-quiet mt-4" onClick={() => setFilters({})}>
              Clear all filters
            </button>
          </EmptyState>
        ) : (
          <EmptyState title="No upcoming events yet">
            {user?.role === 'admin' ? (
              <Link to="/admin" className="btn btn-primary mt-4">
                Add an event
              </Link>
            ) : (
              <p>Check back soon.</p>
            )}
          </EmptyState>
        ))}

      {events && events.length > 0 && (
        <>
          <p className="mb-4 text-sm text-muted" aria-live="polite">
            {pluralize(events.length, 'event')}
          </p>
          <ul className="grid gap-5 lg:grid-cols-2">
            {events.map((event) => (
              <li key={event.id}>
                <TicketCard event={event} onBook={setBooking} />
              </li>
            ))}
          </ul>
        </>
      )}

      {booking && <BookingDialog event={booking} onClose={() => setBooking(null)} onConfirm={confirmBooking} />}
    </>
  );
}
