import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BookingDialog } from './BookingDialog';
import { makeEvent } from '../test/fixtures';

describe('BookingDialog', () => {
  const setup = (seatsAvailable = 3, onConfirm = vi.fn().mockResolvedValue(undefined)) => {
    const onClose = vi.fn();
    render(<BookingDialog event={makeEvent({ seatsAvailable, ticketPrice: 1000 })} onClose={onClose} onConfirm={onConfirm} />);
    return { onConfirm, onClose };
  };

  it('starts at one ticket and shows the total', () => {
    setup();
    expect(screen.getByLabelText('Number of tickets')).toHaveValue(1);
    expect(screen.getByTestId('booking-total')).toHaveTextContent('₹1,000');
  });

  it('updates the total as tickets are added', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Add a ticket' }));
    expect(screen.getByLabelText('Number of tickets')).toHaveValue(2);
    expect(screen.getByTestId('booking-total')).toHaveTextContent('₹2,000');
  });

  it('cannot go below one or above the seats available', async () => {
    setup(2);
    expect(screen.getByRole('button', { name: 'Remove a ticket' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Add a ticket' }));
    expect(screen.getByRole('button', { name: 'Add a ticket' })).toBeDisabled();
  });

  it('confirms with the chosen quantity', async () => {
    const { onConfirm } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Add a ticket' }));
    await userEvent.click(screen.getByRole('button', { name: 'Book 2 tickets' }));
    expect(onConfirm).toHaveBeenCalledWith(2);
  });

  it('shows the server error if booking fails', async () => {
    setup(3, vi.fn().mockRejectedValue(new Error('Only 1 seat available')));
    await userEvent.click(screen.getByRole('button', { name: 'Book 1 ticket' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seat available');
  });

  it('closes on Cancel', async () => {
    const { onClose } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalled();
  });
});
