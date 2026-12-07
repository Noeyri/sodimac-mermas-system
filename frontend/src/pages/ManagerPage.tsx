import { FormEvent, useEffect, useMemo, useState } from 'react';
import { api, assetUrl } from '../services/api';
import type { ApprovalResult, LossReport, RejectLossReportRequest } from '../types';
import { Button, EmptyState, ErrorBanner, Panel, SectionHeading, StatusPill, formatDate } from '../components/shared';

export function ManagerPage() {
  const [pending, setPending] = useState<LossReport[]>([]);
  const [adjustments, setAdjustments] = useState<LossReport[]>([]);
  const [activeQueue, setActiveQueue] = useState<'pending' | 'adjustments'>('pending');
  const [selected, setSelected] = useState<LossReport | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  async function loadQueues() {
    setLoading(true);
    setError('');
    try {
      const [pendingRows, adjustmentRows] = await Promise.all([
        api.get<LossReport[]>('/mermas/pendientes'),
        api.get<LossReport[]>('/mermas/pendientes-ajuste'),
      ]);
      setPending([...pendingRows].sort((a, b) => new Date(a.fechaRegistro).getTime() - new Date(b.fechaRegistro).getTime()));
      setAdjustments(adjustmentRows);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo cargar la bandeja de validación.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadQueues(); }, []);

  const rows = activeQueue === 'pending' ? pending : adjustments;
  const nearDeadline = useMemo(() => pending.filter((report) => report.nivelUrgencia === 'PROXIMO_A_VENCER' || report.nivelUrgencia === 'VENCIDO').length, [pending]);

  async function openDetail(report: LossReport) {
    setError('');
    try {
      setSelected(await api.get<LossReport>(`/mermas/${report.id}`));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo abrir el detalle.');
    }
  }

  async function approve(report: LossReport) {
    if (!window.confirm(`¿Aprobar la baja del reporte #${report.id} (${report.cantidad} unidades)?`)) return;
    setBusy(true);
    setError('');
    try {
      const result = await api.put<ApprovalResult>(`/mermas/${report.id}/aprobar`);
      setNotice(result.mensaje || `Reporte #${report.id} aprobado. Stock actualizado de ${result.stockAnterior} a ${result.stockNuevo}.`);
      setSelected(null);
      await loadQueues();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No fue posible aprobar la baja.');
    } finally {
      setBusy(false);
    }
  }

  async function reject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !rejectionReason.trim()) return;
    setBusy(true);
    setError('');
    try {
      const request: RejectLossReportRequest = { motivo: rejectionReason.trim() };
      await api.put<LossReport>(`/mermas/${selected.id}/rechazar`, request);
      setNotice(`Reporte #${selected.id} rechazado.`);
      setRejecting(false);
      setRejectionReason('');
      setSelected(null);
      await loadQueues();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No fue posible rechazar el reporte.');
    } finally {
      setBusy(false);
    }
  }

  function urgencyClass(report: LossReport) {
    if (report.nivelUrgencia === 'VENCIDO') return 'urgency-overdue';
    if (report.nivelUrgencia === 'PROXIMO_A_VENCER') return 'urgency-soon';
    return '';
  }

  return (
    <div className="page-stack">
      <SectionHeading eyebrow="JEFE DE ALMACÉN · VALIDACIÓN" title="Bandeja de mermas" description="Revisa la evidencia y decide sobre las bajas reportadas por el equipo." actions={<Button onClick={() => void loadQueues()}>↻ Actualizar</Button>} />
      {error && <ErrorBanner message={error} onRetry={() => void loadQueues()} />}
      {notice && <div className="alert alert-success" role="status">{notice}<button className="alert-dismiss" onClick={() => setNotice('')} aria-label="Cerrar aviso">×</button></div>}

      <div className="metric-row manager-metrics">
        <Panel className="metric-card"><span className="metric-icon red">◷</span><span className="metric-label">Por validar</span><strong>{pending.length}</strong><small>reportes en bandeja</small></Panel>
        <Panel className={`metric-card ${nearDeadline > 0 ? 'metric-warning' : ''}`}><span className="metric-icon amber">!</span><span className="metric-label">Atención al plazo</span><strong>{nearDeadline}</strong><small>cercanos o sobre 24 horas</small></Panel>
        <Panel className="metric-card"><span className="metric-icon blue">↻</span><span className="metric-label">Pendientes de ajuste</span><strong>{adjustments.length}</strong><small>requieren reintentar aprobación</small></Panel>
      </div>

      <Panel className="queue-panel">
        <div className="panel-heading queue-heading"><div><span className="eyebrow">CASOS ABIERTOS</span><h2>Reportes para revisar</h2></div>
          <div className="segmented-control"><button className={activeQueue === 'pending' ? 'selected' : ''} onClick={() => setActiveQueue('pending')}>Por validar <span>{pending.length}</span></button><button className={activeQueue === 'adjustments' ? 'selected' : ''} onClick={() => setActiveQueue('adjustments')}>Pendiente de ajuste <span>{adjustments.length}</span></button></div>
        </div>
        <div className="urgency-legend"><span><i className="legend-dot urgent" /> Cerca de 24 h</span><span><i className="legend-dot overdue" /> 24 h o más</span><span>Ordenados por fecha más antigua</span></div>
        {loading ? <div className="loading-state"><span className="spinner" />Cargando bandeja…</div> : rows.length === 0 ? <EmptyState title={activeQueue === 'pending' ? 'No hay reportes pendientes' : 'No hay ajustes pendientes'} description="La bandeja está al día." /> : (
          <div className="table-scroll"><table className="data-table queue-table">
            <thead><tr><th>Reporte</th><th>Producto / SKU</th><th>Motivo y ubicación</th><th>Operario</th><th>Antigüedad</th><th>Estado</th><th></th></tr></thead>
            <tbody>{rows.map((report) => <tr key={report.id} className={urgencyClass(report)}>
              <td><button className="text-button" onClick={() => void openDetail(report)}>#{report.id}</button><small>{formatDate(report.fechaRegistro)}</small></td>
              <td><strong>{report.producto}</strong><small>{report.sku} · {report.cantidad} uds.</small></td>
              <td>{report.motivo}<small>{report.ubicacion}</small></td>
              <td>{report.operario}</td>
              <td><strong>{report.antiguedadHoras} h</strong><small>{report.nivelUrgencia === 'VENCIDO' ? 'Plazo superado' : report.nivelUrgencia === 'PROXIMO_A_VENCER' ? 'Próximo a vencer' : 'Dentro del plazo'}</small></td>
              <td><StatusPill status={report.estado} /></td>
              <td><Button className="small-button" onClick={() => void openDetail(report)}>Revisar</Button></td>
            </tr>)}</tbody>
          </table></div>
        )}
      </Panel>

      {selected && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) { setSelected(null); setRejecting(false); } }}>
        <section className="detail-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title">
          <div className="modal-heading"><div><span className="eyebrow">REPORTE #{selected.id}</span><h2 id="detail-title">Detalle de la merma</h2></div><button className="icon-button" aria-label="Cerrar detalle" onClick={() => { setSelected(null); setRejecting(false); }}>×</button></div>
          <div className="detail-modal-body">
            <div className="detail-photo-wrap">{selected.fotoUrl && assetUrl(selected.fotoUrl) ? <a href={assetUrl(selected.fotoUrl) ?? '#'} target="_blank" rel="noreferrer" aria-label="Abrir evidencia en tamaño completo"><img src={assetUrl(selected.fotoUrl) ?? ''} alt={`Evidencia del reporte ${selected.id}`} /></a> : <div className="no-photo">Sin fotografía disponible</div>}</div>
            <div className="detail-info">
              <div className="detail-title-row"><div><h3>{selected.producto}</h3><span>{selected.sku}</span></div><StatusPill status={selected.estado} /></div>
              <div className="detail-facts"><div><small>Cantidad afectada</small><strong>{selected.cantidad} unidades</strong></div><div><small>Stock actual</small><strong>{selected.stockActual}</strong></div><div><small>Motivo</small><strong>{selected.motivo}</strong></div><div><small>Ubicación</small><strong>{selected.ubicacion}</strong></div><div><small>Reportado por</small><strong>{selected.operario}</strong></div><div><small>Fecha de registro</small><strong>{formatDate(selected.fechaRegistro)}</strong></div><div><small>Antigüedad</small><strong className={selected.antiguedadHoras >= 20 ? 'text-danger' : ''}>{selected.antiguedadHoras} horas</strong></div></div>
              {selected.observaciones && <div className="detail-observations"><small>Observaciones del operario</small><p>{selected.observaciones}</p></div>}
              {selected.motivoRechazo && <div className="alert alert-warning">Motivo registrado: {selected.motivoRechazo}</div>}
              {rejecting && <form className="reject-form" onSubmit={(event) => void reject(event)}><label htmlFor="reject-reason">Motivo del rechazo <span>*</span></label><textarea id="reject-reason" value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} maxLength={255} required rows={3} placeholder="Explica el motivo para informar al operario…" /><div className="reject-footer"><small>{rejectionReason.length}/255</small><Button type="button" onClick={() => setRejecting(false)}>Cancelar</Button><Button variant="danger" type="submit" disabled={!rejectionReason.trim() || busy}>{busy ? 'Guardando…' : 'Confirmar rechazo'}</Button></div></form>}
              {error && <div className="alert alert-danger" role="alert">{error}</div>}
              {!rejecting && <div className="modal-actions">{selected.estado !== 'Rechazado' && <><Button variant="danger" disabled={busy} onClick={() => setRejecting(true)}>Rechazar reporte</Button><Button variant="primary" disabled={busy} onClick={() => void approve(selected)}>{busy ? 'Procesando…' : selected.estado === 'Pendiente de ajuste' ? 'Reintentar aprobación' : 'Aprobar baja'} <span>→</span></Button></>}</div>}
            </div>
          </div>
        </section>
      </div>}
    </div>
  );
}
