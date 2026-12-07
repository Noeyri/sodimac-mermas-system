import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { api } from '../services/api';
import type {
  ConfirmReplenishmentOrderRequest,
  KardexMovement,
  ReplenishmentAlert,
  ReplenishmentOrder,
} from '../types';
import { Button, EmptyState, ErrorBanner, Panel, SectionHeading, StatusPill, formatDate } from '../components/shared';

type AdminTab = 'kardex' | 'replenishment';

export function AdminPage() {
  const [tab, setTab] = useState<AdminTab>('kardex');
  const [movements, setMovements] = useState<KardexMovement[]>([]);
  const [alerts, setAlerts] = useState<ReplenishmentAlert[]>([]);
  const [orders, setOrders] = useState<ReplenishmentOrder[]>([]);
  const [skuFilter, setSkuFilter] = useState('');
  const [quantities, setQuantities] = useState<Record<number, string>>({});
  const [observations, setObservations] = useState<Record<number, string>>({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyOrder, setBusyOrder] = useState<number | null>(null);

  async function loadData() {
    setLoading(true);
    setError('');
    try {
      const [movementRows, alertRows, orderRows] = await Promise.all([
        api.get<KardexMovement[]>('/kardex'),
        api.get<ReplenishmentAlert[]>('/reposicion/alertas'),
        api.get<ReplenishmentOrder[]>('/reposicion/ordenes'),
      ]);
      setMovements(movementRows);
      setAlerts(alertRows);
      setOrders(orderRows);
      setQuantities(Object.fromEntries(orderRows.map((order) => [order.id, String(order.cantidadConfirmada ?? order.cantidadSugerida)])));
      setObservations(Object.fromEntries(orderRows.map((order) => [order.id, order.observacion ?? ''])));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudieron cargar los datos de Kardex y reposición.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadData(); }, []);

  async function searchKardex(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const suffix = skuFilter.trim() ? `?sku=${encodeURIComponent(skuFilter.trim())}` : '';
      setMovements(await api.get<KardexMovement[]>(`/kardex${suffix}`));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo consultar el Kardex.');
    } finally {
      setLoading(false);
    }
  }

  async function updateOrder(id: number, action: 'confirmar' | 'enviar' | 'descartar') {
    if (action === 'descartar' && !window.confirm(`¿Descartar la orden #${id}?`)) return;
    setBusyOrder(id);
    setError('');
    try {
      const result = await api.put<ReplenishmentOrder>(
        `/reposicion/ordenes/${id}/${action}`,
        action === 'confirmar'
          ? { cantidad: Number(quantities[id]), observacion: observations[id] || null } satisfies ConfirmReplenishmentOrderRequest
          : undefined,
      );
      setOrders((current) => current.map((order) => order.id === id ? result : order));
      setNotice(action === 'confirmar' ? `Orden #${id} confirmada.` : action === 'enviar' ? `Orden #${id} enviada al proveedor.` : `Orden #${id} descartada.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : `No se pudo ${action} la orden.`);
    } finally {
      setBusyOrder(null);
    }
  }

  function changeQuantity(id: number, event: ChangeEvent<HTMLInputElement>) {
    setQuantities((current) => ({ ...current, [id]: event.target.value }));
  }

  const activeAlerts = alerts.filter((alert) => alert.estado.toLocaleLowerCase() === 'pendiente').length;

  return (
    <div className="page-stack">
      <SectionHeading eyebrow="ADMINISTRACIÓN · INVENTARIO" title="Kardex y reabastecimiento" description="Consulta movimientos de inventario y gestiona las órdenes de reposición." actions={<Button onClick={() => void loadData()}>↻ Actualizar</Button>} />
      {error && <ErrorBanner message={error} onRetry={() => void loadData()} />}
      {notice && <div className="alert alert-success" role="status">{notice}<button className="alert-dismiss" onClick={() => setNotice('')} aria-label="Cerrar aviso">×</button></div>}

      <div className="metric-row admin-metrics">
        <Panel className="metric-card"><span className="metric-icon blue">▤</span><span className="metric-label">Movimientos de Kardex</span><strong>{movements.length}</strong><small>registros visibles</small></Panel>
        <Panel className="metric-card"><span className="metric-icon amber">⌁</span><span className="metric-label">Alertas activas</span><strong>{activeAlerts}</strong><small>{alerts.length} alertas en total</small></Panel>
        <Panel className="metric-card"><span className="metric-icon red">↗</span><span className="metric-label">Órdenes por gestionar</span><strong>{orders.filter((order) => ['Pendiente', 'Confirmada'].includes(order.estado)).length}</strong><small>pendientes de confirmación o envío</small></Panel>
      </div>

      <Panel className="admin-panel">
        <div className="tabs-row" role="tablist" aria-label="Módulos de administración">
          <button role="tab" aria-selected={tab === 'kardex'} className={`tab-button ${tab === 'kardex' ? 'active' : ''}`} onClick={() => setTab('kardex')}><span>▤</span> Kardex <small>{movements.length}</small></button>
          <button role="tab" aria-selected={tab === 'replenishment'} className={`tab-button ${tab === 'replenishment' ? 'active' : ''}`} onClick={() => setTab('replenishment')}><span>⌁</span> Reposición <small>{activeAlerts}</small></button>
        </div>

        {tab === 'kardex' ? <>
          <div className="panel-heading table-heading"><div><span className="eyebrow">TRAZABILIDAD</span><h2>Historial de movimientos</h2><p className="muted">Cada baja aprobada queda registrada en el Kardex.</p></div>
            <form className="inline-search" onSubmit={(event) => void searchKardex(event)}><input value={skuFilter} onChange={(event) => setSkuFilter(event.target.value)} placeholder="Filtrar por SKU" aria-label="Filtrar Kardex por SKU" /><Button type="submit">Buscar</Button></form>
          </div>
          {loading ? <div className="loading-state"><span className="spinner" />Cargando movimientos…</div> : movements.length === 0 ? <EmptyState title="No hay movimientos para mostrar" description="Prueba con otro SKU o limpia el filtro." /> : <div className="table-scroll"><table className="data-table">
            <thead><tr><th>Fecha</th><th>Producto / SKU</th><th>Tipo</th><th>Stock anterior</th><th>Cantidad</th><th>Stock nuevo</th><th>Reporte / usuario</th></tr></thead>
            <tbody>{movements.map((movement) => <tr key={movement.id}><td>{formatDate(movement.fechaMovimiento)}</td><td><strong>{movement.producto}</strong><small>{movement.sku}</small></td><td><StatusPill status={movement.tipoMovimiento} /></td><td>{movement.stockAnterior}</td><td className="quantity-negative">−{movement.cantidad}</td><td><strong>{movement.stockNuevo}</strong></td><td>{movement.idReporte ? `#${movement.idReporte}` : '—'}<small>{movement.usuario ?? '—'}</small></td></tr>)}</tbody>
          </table></div>}
        </> : <>
          <div className="panel-heading table-heading"><div><span className="eyebrow">PORTPROVEEDOR</span><h2>Alertas y órdenes de reabastecimiento</h2><p className="muted">Confirma las cantidades y registra el envío al proveedor.</p></div></div>
          <div className="replenishment-sections">
            <section className="subsection"><div className="subsection-title"><h3>Alertas de reposición</h3><span className="count-badge">{alerts.length}</span></div>
              {alerts.length === 0 ? <EmptyState title="Sin alertas" /> : <div className="alert-list">{alerts.map((alert) => <div className="replenishment-alert" key={alert.id}><span className="alert-icon">!</span><div className="alert-copy"><strong>{alert.producto}</strong><small>{alert.sku} · Stock {alert.stockAlMomento} / mínimo {alert.stockMinimo}</small><span>{alert.mensaje ?? 'Stock por debajo del mínimo configurado.'}</span></div><StatusPill status={alert.estado} /></div>)}</div>}
            </section>
            <section className="subsection"><div className="subsection-title"><h3>Órdenes de compra</h3><span className="count-badge">{orders.length}</span></div>
              {orders.length === 0 ? <EmptyState title="No hay órdenes creadas" description="Se generarán al aprobar bajas que dejen el stock bajo el mínimo." /> : <div className="order-list">{orders.map((order) => {
                const pending = order.estado === 'Pendiente';
                const confirmed = order.estado === 'Confirmada';
                const dispatched = order.estado === 'Enviada';
                const invalidQuantity = !Number.isInteger(Number(quantities[order.id])) || Number(quantities[order.id]) <= 0;
                return <article className="order-card" key={order.id}>
                  <div className="order-topline"><span className="order-id">ORDEN #{order.id}</span><StatusPill status={order.estado} /><span className="order-date">{formatDate(order.fechaGeneracion)}</span></div>
                  <div className="order-product"><div><h4>{order.producto}</h4><span>{order.sku} · {order.proveedor}</span></div><div className="suggested-quantity"><small>Sugerido</small><strong>{order.cantidadSugerida} uds.</strong></div></div>
                  {!dispatched && order.estado !== 'Descartada' && <div className="order-controls">
                    <label>Cantidad a confirmar<input type="number" min="1" step="1" value={quantities[order.id] ?? order.cantidadSugerida} onChange={(event) => changeQuantity(order.id, event)} disabled={!pending} /></label>
                    <label>Observación <span className="optional-label">Opcional</span><input value={observations[order.id] ?? ''} onChange={(event) => setObservations((current) => ({ ...current, [order.id]: event.target.value }))} maxLength={255} disabled={!pending} placeholder="Nota para el proveedor" /></label>
                  </div>}
                  <div className="order-footer"><span>{order.confirmadoPor ? `Confirmada por ${order.confirmadoPor}` : 'Pendiente de confirmación'}{order.fechaEnvio ? ` · Enviada ${formatDate(order.fechaEnvio)}` : ''}</span><div>
                    {pending && <Button variant="primary" disabled={busyOrder === order.id || invalidQuantity} onClick={() => void updateOrder(order.id, 'confirmar')}>{busyOrder === order.id ? 'Guardando…' : 'Confirmar orden'}</Button>}
                    {confirmed && <Button variant="primary" disabled={busyOrder === order.id} onClick={() => void updateOrder(order.id, 'enviar')}>{busyOrder === order.id ? 'Enviando…' : 'Enviar al proveedor →'}</Button>}
                    {(pending || confirmed) && <Button variant="ghost" disabled={busyOrder === order.id} onClick={() => void updateOrder(order.id, 'descartar')}>Descartar</Button>}
                  </div></div>
                  {order.observacion && <p className="order-observation">{order.observacion}</p>}
                </article>;
              })}</div>}
            </section>
          </div>
        </>}
      </Panel>
    </div>
  );
}

