import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventFormDialog } from './EventFormDialog';
import { makeEvent } from '../test/fixtures';

describe('EventFormDialog', () => {
  it('submits a new event with typed values', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<EventFormDialog onClose={() => {}} onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText('Event code'), 'JAZZ-PUNE');
    await userEvent.type(screen.getByLabelText('Name'), 'Jazz Night');
    await userEvent.type(screen.getByLabelText('Venue'), 'Blue Frog, Pune');
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'concert');
    await userEvent.type(screen.getByLabelText('Date and time'), '2030-05-01T19:30');
    await userEvent.type(screen.getByLabelText('Ticket price (₹)'), '799');
    await userEvent.type(screen.getByLabelText('Seats available'), '120');
    await userEvent.click(screen.getByRole('button', { name: 'Create event' }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'JAZZ-PUNE', name: 'Jazz Night', category: 'concert', ticketPrice: 799, seatsAvailable: 120 }),
    );
    expect(new Date(onSubmit.mock.calls[0][0].dateTime).getFullYear()).toBe(2030);
  });

  it('prefills the form when editing', () => {
    render(<EventFormDialog event={makeEvent({ name: 'Old Name' })} onClose={() => {}} onSubmit={vi.fn()} />);

    expect(screen.getByLabelText('Name')).toHaveValue('Old Name');
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeInTheDocument();
  });

  it('shows a server error such as a duplicate code', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error('An event with code "ARIJIT-MUM" already exists'));
    render(<EventFormDialog event={makeEvent()} onClose={() => {}} onSubmit={onSubmit} />);

    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('already exists');
  });
});
