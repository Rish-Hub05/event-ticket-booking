import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '../api/client';
import { inDays, makeBooking } from '../test/fixtures';
import { renderWithProviders } from '../test/renderWithProviders';
import { MyBookingsPage } from './MyBookingsPage';

describe('MyBookingsPage', () => {
  afterEach(() => vi.restoreAllMocks());

  it('lists bookings with a Cancel button only where cancellation is allowed', async () => {
    vi.spyOn(api, 'myBookings').mockResolvedValue({
      bookings: [
        makeBooking({ id: 'upcoming', event: { ...makeBooking().event, name: 'Upcoming Show' } }),
        makeBooking({ id: 'cancelled', status: 'cancelled', event: { ...makeBooking().event, name: 'Cancelled Show' } }),
        makeBooking({ id: 'past', event: { ...makeBooking().event, name: 'Past Show', dateTime: inDays(-2) } }),
      ],
    });
    renderWithProviders(<MyBookingsPage />);

    const upcoming = await screen.findByRole('article', { name: 'Upcoming Show' });
    expect(within(upcoming).getByRole('button', { name: 'Cancel booking' })).toBeEnabled();
    expect(within(screen.getByRole('article', { name: 'Cancelled Show' })).queryByRole('button')).not.toBeInTheDocument();
    expect(within(screen.getByRole('article', { name: 'Cancelled Show' })).getByText('Cancelled')).toBeInTheDocument();
    expect(within(screen.getByRole('article', { name: 'Past Show' })).queryByRole('button')).not.toBeInTheDocument();
  });

  it('cancels a booking after confirmation and shows it as cancelled', async () => {
    const booking = makeBooking({ id: 'b1', event: { ...makeBooking().event, name: 'Jazz Night' } });
    vi.spyOn(api, 'myBookings').mockResolvedValue({ bookings: [booking] });
    const cancel = vi.spyOn(api, 'cancelBooking').mockResolvedValue({ booking: { ...booking, status: 'cancelled' } });
    renderWithProviders(<MyBookingsPage />);

    await userEvent.click(await screen.findByRole('button', { name: 'Cancel booking' }));
    await userEvent.click(screen.getByRole('button', { name: 'Yes, cancel it' }));

    expect(cancel).toHaveBeenCalledWith('b1');
    expect(await screen.findByText('Cancelled')).toBeInTheDocument();
  });

  it('invites the user to browse events when there are no bookings', async () => {
    vi.spyOn(api, 'myBookings').mockResolvedValue({ bookings: [] });
    renderWithProviders(<MyBookingsPage />);

    expect(await screen.findByRole('link', { name: 'Browse events' })).toHaveAttribute('href', '/');
  });
});
