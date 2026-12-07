import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../services/api';
import type { LoginResponse } from '../types';
import { LoginScreen } from './LoginScreen';

const loginResponse: LoginResponse = {
  token: 'test-token',
  tipo: 'Bearer',
  username: 'operario1',
  nombre: 'Luis Quispe',
  rol: 'OPERARIO',
  expiraEnMinutos: 480,
};

describe('LoginScreen', () => {
  it('fills a local test account with the provided credentials', async () => {
    const user = userEvent.setup();
    render(<LoginScreen onLogin={vi.fn().mockResolvedValue(loginResponse)} />);

    await user.click(screen.getByRole('button', { name: /operario1/i }));

    expect(screen.getByLabelText('Usuario')).toHaveValue('operario1');
    expect(screen.getByLabelText('Contraseña')).toHaveValue('123456');
  });

  it('temporarily disables sign-in after three failed attempts', async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn().mockRejectedValue(new ApiError('Credenciales incorrectas', 401));
    render(<LoginScreen onLogin={onLogin} />);
    await user.type(screen.getByLabelText('Usuario'), 'operario1');
    await user.type(screen.getByLabelText('Contraseña'), 'incorrecta');

    for (let attempt = 0; attempt < 2; attempt += 1) {
      await user.click(screen.getByRole('button', { name: /ingresar al sistema/i }));
      await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(`${2 - attempt} intentos restantes`));
    }
    await user.click(screen.getByRole('button', { name: /ingresar al sistema/i }));

    expect(await screen.findByText(/3 intentos fallidos/i)).toBeInTheDocument();
    await waitFor(() => expect(onLogin).toHaveBeenCalledTimes(3));
    expect(screen.getByRole('button', { name: /acceso bloqueado temporalmente/i })).toBeDisabled();
  });
});
