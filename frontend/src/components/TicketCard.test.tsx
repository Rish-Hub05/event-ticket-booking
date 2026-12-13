import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TicketCard } from './TicketCard';
import { inDays, makeEvent } from '../test/fixtures';

describe('TicketCard', () => {
  it('shows the event details', () => {
    render(<TicketCard event={makeEvent()} onBook={() => {}} />);

    expect(screen.getByRole('heading', { name: 'Arijit Singh Live' })).toBeInTheDocument();
    expect(screen.getByText('DY Patil Stadium, Mumbai')).toBeInTheDocument();
    expect(screen.getByText('₹2,500')).toBeInTheDocument();
    expect(screen.getByText('42 seats left')).toBeInTheDocument();
  });

  it('calls onBook when the Book button is pressed', async () => {
    const onBook = vi.fn();
    const event = makeEvent();
    render(<TicketCard event={event} onBook={onBook} />);

    await userEvent.click(screen.getByRole('button', { name: /book/i }));

    expect(onBook).toHaveBeenCalledWith(event);
  });

  it('disables booking when sold out', () => {
    render(<TicketCard event={makeEvent({ seatsAvailable: 0 })} onBook={() => {}} />);
    expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled();
  });

  it('disables booking once the event has started', () => {
    render(<TicketCard event={makeEvent({ dateTime: inDays(-1) })} onBook={() => {}} />);
    expect(screen.getByRole('button', { name: 'Already started' })).toBeDisabled();
  });

  it('uses the singular for the last seat', () => {
    render(<TicketCard event={makeEvent({ seatsAvailable: 1 })} onBook={() => {}} />);
    expect(screen.getByText('1 seat left')).toBeInTheDocument();
  });
});
