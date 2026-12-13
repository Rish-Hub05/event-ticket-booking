import { useState } from 'react';
import type { EventItem } from '../api/types';
import { formatDateTime, formatPrice, pluralize } from '../lib/format';
import { Modal } from './Modal';

interface BookingDialogProps {
  event: EventItem;
  onClose: () => void;
  /** Resolves when the booking succeeded; rejects with the server's message otherwise. */
  onConfirm: (tickets: number) => Promise<void>;
}

export function BookingDialog({ event, onClose, onConfirm }: BookingDialogProps) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const max = event.seatsAvailable;

  const setClamped = (value: number) => setTickets(Math.min(Math.max(1, Math.floor(value) || 1), max));

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await onConfirm(tickets);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Booking failed');
      setSubmitting(false);
    }
  };

  return (
    <Modal title={event.name} onClose={onClose}>
      <p className="text-sm text-muted">
        {event.venue}
        <br />
        {formatDateTime(event.dateTime)}
      </p>

      <div className="mt-6 flex items-center justify-between gap-4">
        <label htmlFor="ticket-count" className="font-semibold">
          Number of tickets
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn btn-quiet h-10 w-10 p-0 text-lg"
            aria-label="Remove a ticket"
            disabled={tickets <= 1}
            onClick={() => setClamped(tickets - 1)}
          >
            −
          </button>
          <input
            id="ticket-count"
            type="number"
            inputMode="numeric"
            min={1}
            max={max}
            value={tickets}
            onChange={(e) => setClamped(Number(e.target.value))}
            className="field w-16 text-center font-display text-lg font-bold tabular-nums"
          />
          <button
            type="button"
            className="btn btn-quiet h-10 w-10 p-0 text-lg"
            aria-label="Add a ticket"
            disabled={tickets >= max}
            onClick={() => setClamped(tickets + 1)}
          >
            +
          </button>
        </div>
      </div>
      <p className="mt-2 text-right text-xs text-muted">{pluralize(max, 'seat')} available</p>

      <div className="mt-6 flex items-baseline justify-between border-t border-line pt-4">
        <span className="text-muted">
          {pluralize(tickets, 'ticket')} × {formatPrice(event.ticketPrice)}
        </span>
        <span className="font-display text-2xl font-bold" data-testid="booking-total">
          {formatPrice(tickets * event.ticketPrice)}
        </span>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}

      <div className="mt-6 flex justify-end gap-3">
        <button type="button" className="btn btn-quiet" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="btn btn-primary" disabled={submitting} onClick={submit}>
          {submitting ? 'Booking…' : `Book ${pluralize(tickets, 'ticket')}`}
        </button>
      </div>
    </Modal>
  );
}
