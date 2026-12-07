import { FormEvent, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';
import type { CatalogItem, CauseSummary, LossReport, ReplenishmentAlert, Role } from '../types';
import { Button, EmptyState, ErrorBanner, Panel, SectionHeading, StatusPill, formatDate } from '../components/shared';

interface ReportFilters {
  desde: string;
  hasta: string;
  idMotivo: string;
  idUbicacion: string;
  sku: string;
}

const emptyFilters: ReportFilters = { desde: '', hasta: '', idMotivo: '', idUbicacion: '', sku: '' };

function toQuery(filters: ReportFilters): string {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => { if (value) params.set(key, value); });
  const query = params.toString();
  return query ? `?${query}` : '';
}

export function ReportsPage({ role }: { role: Role }) {
  const [filters, setFilters] = useState<ReportFilters>(emptyFilters);
  const [products, setProducts] = useState<LossReport[]>([]);
  const [causeSummary, setCauseSummary] = useState<CauseSummary[]>([]);
  const [motives, setMotives] = useState<CatalogItem[]>([]);
  const [locations, setLocations] = useState<CatalogItem[]>([]);
  const [activeAlerts, setActiveAlerts] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  async function loadReports(nextFilters = filters) {
    setLoading(true);
    setError('');
    const query = toQuery(nextFilters);
    try {
      const [reportRows, summaryRows] = await Promise.all([
        api.get<LossReport[]>(`/reportes/mermas${query}`),
        api.get<CauseSummary[]>(`/reportes/resumen-causas${query}`),
      ]);
      setProducts(reportRows);
      setCauseSummary(summaryRows);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudieron cargar los reportes.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.all([
      api.get<CatalogItem[]>('/catalogos/motivos').then(setMotives),
      api.get<CatalogItem[]>('/catalogos/ubicaciones').then(setLocations),
      role === 'ADMINISTRADOR'
        ? api.get<ReplenishmentAlert[]>('/reposicion/alertas').then((rows) => setActiveAlerts(rows.filter((item) => item.estado.toLocaleLowerCase() === 'pendiente').length))
        : Promise.resolve(),
      loadReports(emptyFilters),
    ]).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'No se pudieron cargar filtros de reportes.'));
  // Initial data only; filter updates are submitted explicitly.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const adjustedCount = products.filter((item) => item.estado === 'Ajustado').length;
  const locationSummary = useMemo(() => {
    const counts = new Map<string, number>();
    products.forEach((item) => counts.set(item.ubicacion, (counts.get(item.ubicacion) ?? 0) + item.cantidad));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [products]);
  const maxCauseCount = Math.max(1, ...causeSummary.map((item) => item.unidades));
  const maxLocationCount = Math.max(1, ...locationSummary.map((item) => item[1]));

  function updateFilter(field: keyof ReportFilters, value: string) {
    setFilters((current) => ({ ...current, [field]: value }));
  }

  async function exportCsv() {
    setExporting(true);
    setError('');
    try {
      const blob = await api.download(`/reportes/mermas/csv${toQuery(filters)}`);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'reporte-mermas.csv';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setNotice('El reporte CSV se descargó correctamente.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo exportar el CSV.');
    } finally {
      setExporting(false);
    }
  }

  function submitFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void loadReports(filters);
  }

  return (
    <div className="page-stack reports-page">
      <SectionHeading eyebrow="CONTROL Y AUDITORÍA · CU-10" title="Reportes de mermas" description="Indicadores y trazabilidad para el seguimiento operativo y sustento contable." actions={<><Button onClick={() => window.print()}>▣ Imprimir</Button><Button variant="primary" disabled={exporting} onClick={() => void exportCsv()}>{exporting ? 'Preparando…' : '↓ Exportar CSV'}</Button></>} />
      {error && <ErrorBanner message={error} onRetry={() => void loadReports(filters)} />}
      {notice && <div className="alert alert-success no-print" role="status">{notice}<button className="alert-dismiss" onClick={() => setNotice('')} aria-label="Cerrar aviso">×</button></div>}

      <Panel className="filters-panel no-print">
        <div className="filter-heading"><div><span className="eyebrow">CONSULTA PERSONALIZADA</span><h2>Filtros</h2></div><button className="text-button" type="button" onClick={() => { setFilters(emptyFilters); void loadReports(emptyFilters); }}>Limpiar filtros</button></div>
        <form className="filters-form" onSubmit={submitFilters}>
          <label>Desde<input type="date" value={filters.desde} max={filters.hasta || undefined} onChange={(event) => updateFilter('desde', event.target.value)} /></label>
          <label>Hasta<input type="date" value={filters.hasta} min={filters.desde || undefined} onChange={(event) => updateFilter('hasta', event.target.value)} /></label>
          <label>Motivo<select value={filters.idMotivo} onChange={(event) => updateFilter('idMotivo', event.target.value)}><option value="">Todos los motivos</option>{motives.map((item) => <option key={item.id} value={item.id}>{item.descripcion}</option>)}</select></label>
          <label>Ubicación<select value={filters.idUbicacion} onChange={(event) => updateFilter('idUbicacion', event.target.value)}><option value="">Todas las ubicaciones</option>{locations.map((item) => <option key={item.id} value={item.id}>{item.codigo ? `${item.codigo} · ` : ''}{item.descripcion}</option>)}</select></label>
          <label>Producto / SKU<input value={filters.sku} onChange={(event) => updateFilter('sku', event.target.value)} placeholder="Ej. SKU-1002" /></label>
          <Button type="submit" variant="primary">Aplicar filtros <span>→</span></Button>
        </form>
      </Panel>

      <div className="metric-row report-metrics">
        <Panel className="metric-card"><span className="metric-icon red">▤</span><span className="metric-label">Reportes de merma</span><strong>{loading ? '—' : products.length}</strong><small>según filtros aplicados</small></Panel>
        <Panel className="metric-card"><span className="metric-icon green">✓</span><span className="metric-label">Bajas ajustadas</span><strong>{loading ? '—' : adjustedCount}</strong><small>descontadas del inventario</small></Panel>
        <Panel className="metric-card"><span className="metric-icon amber">⌁</span><span className="metric-label">Alertas activas</span><strong>{activeAlerts === null ? '—' : activeAlerts}</strong><small>{role === 'ADMINISTRADOR' ? 'alertas de reposición pendientes' : 'disponible en administración'}</small></Panel>
      </div>

      <div className="charts-grid">
        <Panel className="chart-panel"><div className="panel-heading"><div><span className="eyebrow">DISTRIBUCIÓN</span><h2>Mermas por motivo</h2><p className="muted">Unidades reportadas por causa.</p></div></div>
          {loading ? <div className="loading-state"><span className="spinner" />Calculando…</div> : causeSummary.length === 0 ? <EmptyState title="Sin datos para mostrar" /> : <div className="bar-chart">{causeSummary.map((item) => <div className="bar-row" key={item.motivo}><div className="bar-label"><strong>{item.motivo}</strong><span>{item.reportes} reportes · {item.unidades} uds.</span></div><div className="bar-track"><span style={{ width: `${Math.max(3, item.unidades / maxCauseCount * 100)}%` }} /></div></div>)}</div>}
        </Panel>
        <Panel className="chart-panel"><div className="panel-heading"><div><span className="eyebrow">DISTRIBUCIÓN</span><h2>Mermas por ubicación</h2><p className="muted">Unidades reportadas por zona.</p></div></div>
          {loading ? <div className="loading-state"><span className="spinner" />Calculando…</div> : locationSummary.length === 0 ? <EmptyState title="Sin datos para mostrar" /> : <div className="bar-chart">{locationSummary.map(([location, count]) => <div className="bar-row" key={location}><div className="bar-label"><strong>{location}</strong><span>{count} unidades</span></div><div className="bar-track navy"><span style={{ width: `${Math.max(3, count / maxLocationCount * 100)}%` }} /></div></div>)}</div>}
        </Panel>
      </div>

      <Panel className="report-table-panel">
        <div className="panel-heading"><div><span className="eyebrow">DETALLE PARA AUDITORÍA</span><h2>Listado de reportes</h2><p className="muted">El CSV y la vista impresa respetan los filtros aplicados.</p></div><span className="count-badge">{products.length} registros</span></div>
        {loading ? <div className="loading-state"><span className="spinner" />Cargando reportes…</div> : products.length === 0 ? <EmptyState title="No se encontraron reportes" description="Ajusta los filtros para consultar otros registros." /> : <div className="table-scroll"><table className="data-table">
          <thead><tr><th>Reporte / Fecha</th><th>Producto / SKU</th><th>Motivo / ubicación</th><th>Operario</th><th>Cantidad</th><th>Estado</th><th>Rechazo</th></tr></thead>
          <tbody>{products.map((report) => <tr key={report.id}><td><strong>#{report.id}</strong><small>{formatDate(report.fechaRegistro)}</small></td><td><strong>{report.producto}</strong><small>{report.sku}</small></td><td>{report.motivo}<small>{report.ubicacion}</small></td><td>{report.operario}</td><td>{report.cantidad}</td><td><StatusPill status={report.estado} /></td><td>{report.motivoRechazo ?? '—'}</td></tr>)}</tbody>
        </table></div>}
      </Panel>
    </div>
  );
}
