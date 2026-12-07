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
  it('hides test accounts and lets users reveal their password without changing sign-in', async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn().mockResolvedValue(loginResponse);
    render(<LoginScreen onLogin={onLogin} />);

    expect(screen.queryByText(/accesos rápidos de prueba/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/clave: 123456/i)).not.toBeInTheDocument();

    const password = screen.getByLabelText('Contraseña');
    await user.type(screen.getByLabelText('Usuario'), 'miusuario');
    await user.type(password, 'mi clave');
    await user.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    expect(password).toHaveAttribute('type', 'text');
    expect(password).toHaveValue('mi clave');
    await user.click(screen.getByRole('button', { name: 'Ocultar contraseña' }));
    expect(password).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: /ingresar al sistema/i }));
    await waitFor(() => expect(onLogin).toHaveBeenCalledWith({ username: 'miusuario', password: 'mi clave' }));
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
