import type { ReactNode } from 'react';
import type { EventItem } from '../api/types';
import { bookingAvailability } from '../lib/eventStatus';
import { categoryStyle, dateParts, formatPrice, pluralize } from '../lib/format';

interface TicketCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
  /** Extra controls (admin actions) rendered under the details. */
  footer?: ReactNode;
}

/** An event rendered as a ticket: details on the left, a dated stub with the Book action on the right. */
export function TicketCard({ event, onBook, footer }: TicketCardProps) {
  const availability = bookingAvailability(event);
  const style = categoryStyle[event.category];
  const when = dateParts(event.dateTime);
  const lowStock = availability.bookable && event.seatsAvailable <= 10;

  return (
    <article className="ticket" aria-label={event.name}>
      <div className="flex min-w-0 flex-col gap-3 p-5">
        <p className="text-sm font-semibold" style={{ color: style.ink }}>
          {style.label}
        </p>
        <div className="min-w-0">
          <h3 className="font-display text-xl leading-tight font-bold text-balance sm:text-2xl">{event.name}</h3>
          <p className="mt-1 text-sm text-muted">{event.venue}</p>
        </div>
        <div className="mt-auto flex flex-wrap items-baseline gap-x-4 gap-y-1 pt-1">
          <span className="font-display text-lg font-bold">{formatPrice(event.ticketPrice)}</span>
          <span className={`text-sm ${lowStock ? 'font-semibold text-danger' : 'text-muted'}`}>
            {event.seatsAvailable > 0 ? `${pluralize(event.seatsAvailable, 'seat')} left` : 'No seats left'}
          </span>
        </div>
        {footer}
      </div>

      <div className="ticket-stub flex flex-col items-center justify-between gap-3 p-4 text-center" style={{ background: style.tint }}>
        <div>
          <p className="text-sm font-semibold" style={{ color: style.ink }}>
            {when.month}
          </p>
          <p className="font-display text-5xl leading-none font-extrabold tabular-nums">{when.day}</p>
          <p className="mt-1 text-xs text-ink-soft">
            {when.weekday}, {when.time}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary w-full px-2"
          disabled={!availability.bookable}
          onClick={() => onBook(event)}
        >
          {availability.bookable ? 'Book' : availability.reason}
        </button>
      </div>
    </article>
  );
}
