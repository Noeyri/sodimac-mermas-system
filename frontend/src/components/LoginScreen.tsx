import { FormEvent, useState } from 'react';
import { ApiError } from '../services/api';
import type { LoginRequest, LoginResponse } from '../types';

interface LoginScreenProps {
  onLogin: (credentials: LoginRequest) => Promise<LoginResponse>;
}

export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [error, setError] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [locked, setLocked] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onLogin({ username: username.trim(), password });
      setAttempts(0);
    } catch (reason) {
      const apiError = reason instanceof ApiError ? reason : null;
      const nextAttempts = apiError?.status === 401 ? attempts + 1 : attempts;
      setAttempts(nextAttempts);
      if (apiError?.status === 423) {
        setLocked(true);
        setError(apiError.message || 'Cuenta bloqueada temporalmente por intentos fallidos. Intente en 15 minutos.');
      } else if (apiError?.status === 401 && nextAttempts >= 3) {
        setLocked(true);
        setError('Se alcanzaron 3 intentos fallidos. El backend bloqueará la cuenta temporalmente.');
      } else {
        const remaining = apiError?.status === 401 ? ` (${3 - nextAttempts} intentos restantes)` : '';
        setError(`${apiError?.message ?? 'No fue posible iniciar sesión. Verifique la conexión con el servidor.'}${remaining}`);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-brand">
        <div className="brand-lockup"><span className="brand-mark">S</span><span>SODIMAC <small>PERÚ</small></span></div>
        <div className="brand-copy">
          <span className="eyebrow light">OPERACIÓN · SEDE ICA</span>
          <h1>Control de inventarios y gestión de mermas</h1>
          <p>Registra, valida y controla cada movimiento desde el almacén.</p>
        </div>
        <div className="login-feature"><span className="feature-icon">✓</span><span>Un flujo claro, desde el hallazgo hasta el Kardex.</span></div>
      </section>

      <section className="login-panel">
        <div className="login-form-wrap">
          <span className="eyebrow">PORTAL DE ALMACÉN</span>
          <h2>Bienvenido</h2>
          <p className="muted">Ingresa con tu cuenta de trabajo para continuar.</p>
          <form onSubmit={submit} className="login-form">
            <label htmlFor="username">Usuario</label>
            <input id="username" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Ingresa tu usuario" required />
            <label htmlFor="password">Contraseña</label>
            <div className="password-field">
              <input id="password" type={passwordVisible ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Ingresa tu contraseña" required />
              <button
                type="button"
                className="password-toggle"
                aria-label={passwordVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                aria-controls="password"
                onClick={() => setPasswordVisible((visible) => !visible)}
              >
                {passwordVisible ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
            {error && <div className={`alert ${locked ? 'alert-danger' : 'alert-warning'}`} role="alert">{error}</div>}
            <button type="submit" className="button button-primary button-wide" disabled={submitting || locked}>
              {submitting ? 'Validando acceso…' : locked ? 'Acceso bloqueado temporalmente' : 'Ingresar al sistema'} <span aria-hidden="true">→</span>
            </button>
          </form>

          <p className="login-footnote">Acceso protegido · Sesión autenticada con JWT</p>
        </div>
      </section>
    </main>
  );
}
