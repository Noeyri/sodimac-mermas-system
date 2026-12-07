import { useEffect, useMemo, useState } from 'react';
import { LoginScreen } from './components/LoginScreen';
import { initials } from './components/shared';
import { AdminPage } from './pages/AdminPage';
import { ManagerPage } from './pages/ManagerPage';
import { OperatorPage } from './pages/OperatorPage';
import { ReportsPage } from './pages/ReportsPage';
import { api, clearToken, getToken, setToken } from './services/api';
import type { CurrentUser, LoginRequest, LoginResponse, Role } from './types';

type ViewId = 'operations' | 'validation' | 'inventory' | 'reports';
type InterfaceMode = 'pda' | 'management';

interface NavigationItem {
  id: ViewId;
  label: string;
  icon: string;
}

const roleLabels: Record<Role, string> = {
  OPERARIO: 'Operario de almacén',
  JEFE_ALMACEN: 'Jefe de almacén',
  ADMINISTRADOR: 'Administrador',
};

function navigationFor(role: Role): NavigationItem[] {
  if (role === 'OPERARIO') return [{ id: 'operations', label: 'Registrar merma', icon: '＋' }];
  if (role === 'JEFE_ALMACEN') return [
    { id: 'validation', label: 'Validación', icon: '✓' },
    { id: 'reports', label: 'Reportes', icon: '▤' },
  ];
  return [
    { id: 'inventory', label: 'Kardex y reposición', icon: '▧' },
    { id: 'reports', label: 'Reportes', icon: '▤' },
  ];
}

function modeFor(role: Role): InterfaceMode {
  return role === 'OPERARIO' ? 'pda' : 'management';
}

export default function App() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [checkingSession, setCheckingSession] = useState(Boolean(getToken()));
  const [activeView, setActiveView] = useState<ViewId>('operations');
  const [mode, setMode] = useState<InterfaceMode>('management');
  const [sessionMessage, setSessionMessage] = useState('');
  const navigation = useMemo(() => user ? navigationFor(user.rol) : [], [user]);

  useEffect(() => {
    const savedMode = window.localStorage.getItem('sodimac_interface_mode');
    if (savedMode === 'pda' || savedMode === 'management') setMode(savedMode);
    if (!getToken()) return;

    api.get<CurrentUser>('/auth/me')
      .then((currentUser) => {
        setUser(currentUser);
        setActiveView(navigationFor(currentUser.rol)[0]?.id ?? 'operations');
        setMode((previous) => window.localStorage.getItem('sodimac_interface_mode') ? previous : modeFor(currentUser.rol));
      })
      .catch(() => clearToken())
      .finally(() => setCheckingSession(false));
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      setSessionMessage('Tu sesión expiró o dejó de ser válida. Inicia sesión nuevamente.');
    };
    const handleForbidden = () => setSessionMessage('Tu perfil no tiene permisos para esa acción.');
    window.addEventListener('sodimac:unauthorized', handleUnauthorized);
    window.addEventListener('sodimac:forbidden', handleForbidden);
    return () => {
      window.removeEventListener('sodimac:unauthorized', handleUnauthorized);
      window.removeEventListener('sodimac:forbidden', handleForbidden);
    };
  }, []);

  async function login(credentials: LoginRequest): Promise<LoginResponse> {
    const response = await api.post<LoginResponse>('/auth/login', credentials);
    setToken(response.token);
    try {
      const currentUser = await api.get<CurrentUser>('/auth/me');
      setUser(currentUser);
      setActiveView(navigationFor(currentUser.rol)[0]?.id ?? 'operations');
      const nextMode = window.localStorage.getItem('sodimac_interface_mode') ? mode : modeFor(currentUser.rol);
      setMode(nextMode);
      setSessionMessage('');
    } catch (error) {
      clearToken();
      throw error;
    }
    return response;
  }

  function logout() {
    clearToken();
    setUser(null);
    setSessionMessage('');
  }

  function changeMode(next: InterfaceMode) {
    setMode(next);
    window.localStorage.setItem('sodimac_interface_mode', next);
  }

  if (checkingSession) return <div className="app-loading"><span className="spinner" /><span>Verificando sesión segura…</span></div>;
  if (!user) return <><LoginScreen onLogin={login} />{sessionMessage && <div className="login-session-notice">{sessionMessage}</div>}</>;

  const selectedNavigation = navigation.find((item) => item.id === activeView) ?? navigation[0];
  return (
    <div className={`app-shell ${mode === 'pda' ? 'pda-mode' : ''}`}>
      <aside className="sidebar">
        <div className="sidebar-brand"><span className="brand-mark">S</span><span>SODIMAC <small>ICA</small></span></div>
        <div className="sidebar-label">GESTIÓN DE ALMACÉN</div>
        <nav className="sidebar-nav" aria-label="Navegación principal">
          {navigation.map((item) => <button key={item.id} className={`nav-item ${activeView === item.id ? 'active' : ''}`} onClick={() => setActiveView(item.id)}><span className="nav-icon">{item.icon}</span>{item.label}{activeView === item.id && <span className="nav-current" />}</button>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="store-card"><span className="store-icon">⌖</span><span><strong>Sodimac Ica</strong><small>Almacén principal</small></span><i /></div>
          <div className="sidebar-help"><span>?</span><div><strong>¿Necesitas ayuda?</strong><small>Contacta a soporte interno</small></div></div>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <button className="mobile-brand" onClick={() => setActiveView(navigation[0]?.id ?? 'operations')} aria-label="Ir al inicio"><span className="brand-mark">S</span> SODIMAC</button>
          <div className="breadcrumbs"><span>Almacén</span><span className="breadcrumb-separator">/</span><strong>{selectedNavigation?.label}</strong></div>
          <div className="topbar-actions">
            <div className="mode-toggle" aria-label="Seleccionar interfaz">
              <button className={mode === 'pda' ? 'active' : ''} onClick={() => changeMode('pda')} title="Interfaz táctil PDA">▦ <span>PDA</span></button>
              <button className={mode === 'management' ? 'active' : ''} onClick={() => changeMode('management')} title="Interfaz web de gestión">▤ <span>Gestión</span></button>
            </div>
            <span className="topbar-divider" />
            <div className="user-menu"><span className="user-avatar">{initials(user.nombre || user.username)}</span><span className="user-details"><strong>{user.nombre || user.username}</strong><small>{roleLabels[user.rol]}</small></span><button className="logout-button" onClick={logout} title="Cerrar sesión" aria-label="Cerrar sesión">↪</button></div>
          </div>
        </header>

        <main className="main-content">
          {sessionMessage && <div className="alert alert-warning global-message" role="status">{sessionMessage}<button className="alert-dismiss" onClick={() => setSessionMessage('')} aria-label="Cerrar aviso">×</button></div>}
          {activeView === 'operations' && user.rol === 'OPERARIO' && <OperatorPage />}
          {activeView === 'validation' && user.rol === 'JEFE_ALMACEN' && <ManagerPage />}
          {activeView === 'inventory' && user.rol === 'ADMINISTRADOR' && <AdminPage />}
          {activeView === 'reports' && (user.rol === 'JEFE_ALMACEN' || user.rol === 'ADMINISTRADOR') && <ReportsPage role={user.rol} />}
        </main>
        <nav className="mobile-bottom-nav" aria-label="Navegación inferior">
          {navigation.map((item) => <button key={item.id} className={activeView === item.id ? 'active' : ''} onClick={() => setActiveView(item.id)}><span>{item.icon}</span><small>{item.label}</small></button>)}
        </nav>
      </div>
    </div>
  );
}
