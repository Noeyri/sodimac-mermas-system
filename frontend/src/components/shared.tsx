import type { ReactNode } from 'react';

export function Button({
  children,
  variant = 'secondary',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost' }) {
  return <button className={`button button-${variant} ${className}`} {...props}>{children}</button>;
}

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`panel ${className}`}>{children}</section>;
}

export function SectionHeading({ eyebrow, title, description, actions }: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1>{description && <p className="muted">{description}</p>}</div>
      {actions && <div className="section-actions">{actions}</div>}
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const normalized = status.toLocaleLowerCase();
  const kind = normalized.includes('rechaz') || normalized.includes('vencid') ? 'status-red'
    : normalized.includes('pendiente') ? 'status-amber'
      : normalized.includes('ajust') || normalized.includes('aprob') || normalized.includes('enviad') ? 'status-green' : 'status-blue';
  return <span className={`status-pill ${kind}`}><span className="status-dot" />{status}</span>;
}

export function LoadingState({ label = 'Cargando información…' }: { label?: string }) {
  return <div className="loading-state"><span className="spinner" />{label}</div>;
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return <div className="empty-state"><span className="empty-icon">⌕</span><strong>{title}</strong>{description && <span>{description}</span>}</div>;
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <div className="alert alert-danger" role="alert"><span>{message}</span>{onRetry && <button className="text-button" onClick={onRetry}>Reintentar</button>}</div>;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

export function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toLocaleUpperCase()).join('');
}
