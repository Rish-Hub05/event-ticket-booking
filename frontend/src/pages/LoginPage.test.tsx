import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError, api } from '../api/client';
import { renderWithProviders } from '../test/renderWithProviders';
import { LoginPage } from './LoginPage';

describe('LoginPage', () => {
  afterEach(() => vi.restoreAllMocks());

  it('signs in with the entered credentials', async () => {
    const login = vi.spyOn(api, 'login').mockResolvedValue({
      token: 't',
      user: { id: 'u', name: 'Asha', email: 'asha@example.com', role: 'user' },
    });
    renderWithProviders(<LoginPage />);

    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(login).toHaveBeenCalledWith({ email: 'asha@example.com', password: 'secret123' });
  });

  it('shows the error message when sign-in fails', async () => {
    vi.spyOn(api, 'login').mockRejectedValue(new ApiError(401, 'UNAUTHORIZED', 'Invalid email or password'));
    renderWithProviders(<LoginPage />);

    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });
});
