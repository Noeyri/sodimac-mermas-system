import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';
import type { CatalogItem, LossReport, LossReportCreated, Product } from '../types';
import { Button, EmptyState, ErrorBanner, Panel, SectionHeading, StatusPill, formatDate } from '../components/shared';

export function OperatorPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [locations, setLocations] = useState<CatalogItem[]>([]);
  const [reasons, setReasons] = useState<CatalogItem[]>([]);
  const [reports, setReports] = useState<LossReport[]>([]);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [step, setStep] = useState(1);
  const [locationId, setLocationId] = useState('');
  const [reasonId, setReasonId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [observations, setObservations] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const [formError, setFormError] = useState('');

  async function loadData() {
    setLoadError('');
    try {
      const [productRows, locationRows, reasonRows, reportRows] = await Promise.all([
        api.get<Product[]>('/productos'),
        api.get<CatalogItem[]>('/catalogos/ubicaciones'),
        api.get<CatalogItem[]>('/catalogos/motivos'),
        api.get<LossReport[]>('/mermas/mis-reportes'),
      ]);
      setProducts(productRows);
      setLocations(locationRows);
      setReasons(reasonRows);
      setReports(reportRows);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'No se pudieron cargar los datos.');
    }
  }

  useEffect(() => { void loadData(); }, []);
  useEffect(() => {
    if (!photo) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(photo);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return products.filter((product) => !term || product.sku.toLocaleLowerCase().includes(term) || product.nombre.toLocaleLowerCase().includes(term));
  }, [products, search]);

  function chooseProduct(product: Product) {
    setSelectedProduct(product);
    setSearch(`${product.sku} · ${product.nombre}`);
    setFormError('');
  }

  async function simulateScan() {
    setFormError('');
    const sku = search.split('·')[0].trim();
    if (!sku) {
      setFormError('Busca un producto o escribe un SKU para simular el escaneo.');
      return;
    }
    try {
      const product = await api.get<Product>(`/productos/sku/${encodeURIComponent(sku)}`);
      chooseProduct(product);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'No se encontró el SKU.');
    }
  }

  function handlePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setFormError('');
    if (file && !file.type.startsWith('image/')) {
      setPhoto(null);
      setFormError('Selecciona un archivo de imagen válido.');
      return;
    }
    if (file && file.size > 10 * 1024 * 1024) {
      setPhoto(null);
      setFormError('La imagen debe pesar 10 MB o menos.');
      return;
    }
    setPhoto(file);
  }

  async function submitReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError('');
    if (!selectedProduct) {
      setStep(1);
      setFormError('Selecciona el producto antes de registrar la merma.');
      return;
    }
    const amount = Number(quantity);
    if (!Number.isInteger(amount) || amount <= 0 || amount > selectedProduct.stockActual) {
      setStep(2);
      setFormError(`La cantidad debe ser un entero entre 1 y ${selectedProduct.stockActual}.`);
      return;
    }
    if (!photo) {
      setStep(3);
      setFormError('La fotografía de evidencia es obligatoria.');
      return;
    }

    const body = new FormData();
    body.append('sku', selectedProduct.sku);
    body.append('idUbicacion', locationId);
    body.append('idMotivo', reasonId);
    body.append('cantidad', String(amount));
    if (observations.trim()) body.append('observaciones', observations.trim());
    body.append('foto', photo);

    setSubmitting(true);
    try {
      const created = await api.post<LossReportCreated>('/mermas', body);
      setNotice(`Reporte #${created.idReporte} registrado como ${created.estado}.`);
      setSelectedProduct(null);
      setSearch('');
      setLocationId('');
      setReasonId('');
      setQuantity('');
      setObservations('');
      setPhoto(null);
      setStep(1);
      const fileInput = document.getElementById('evidence-photo') as HTMLInputElement | null;
      if (fileInput) fileInput.value = '';
      await loadData();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'No fue posible registrar el reporte.');
    } finally {
      setSubmitting(false);
    }
  }

  const progress = ['Producto', 'Daño', 'Evidencia'];

  return (
    <div className="page-stack operator-page">
      <SectionHeading eyebrow="MODO OPERARIO · REGISTRO PDA" title="Registrar una merma" description="Completa los pasos y adjunta una evidencia antes de enviar el reporte." />
      {loadError && <ErrorBanner message={loadError} onRetry={() => void loadData()} />}
      {notice && <div className="alert alert-success" role="status">{notice}<button className="alert-dismiss" onClick={() => setNotice('')} aria-label="Cerrar aviso">×</button></div>}

      <div className="operator-grid">
        <Panel className="report-wizard">
          <div className="wizard-progress" aria-label="Pasos del registro">
            {progress.map((label, index) => {
              const number = index + 1;
              return <button type="button" key={label} onClick={() => number < step || (number === 2 && selectedProduct) || (number === 3 && selectedProduct && locationId && reasonId && quantity) ? setStep(number) : undefined} className={`wizard-step ${step === number ? 'active' : ''} ${step > number ? 'complete' : ''}`}><span>{step > number ? '✓' : number}</span>{label}</button>;
            })}
          </div>
          <form onSubmit={submitReport}>
            {step === 1 && <div className="wizard-content">
              <span className="step-kicker">PASO 1 DE 3</span>
              <h2>¿Qué producto presenta la merma?</h2>
              <p className="muted">Busca por SKU o nombre, o simula el escaneo de la etiqueta.</p>
              <div className="search-row">
                <label className="search-input"><span aria-hidden="true">⌕</span><input aria-label="Buscar producto" value={search} onChange={(event) => { setSearch(event.target.value); setSelectedProduct(null); }} placeholder="Buscar SKU o nombre del producto" /></label>
                <Button type="button" variant="primary" onClick={() => void simulateScan()}>▦ <span className="desktop-label">Simular escaneo SKU</span><span className="mobile-label">Escanear</span></Button>
              </div>
              {filteredProducts.length > 0 && !selectedProduct && (
                <div className="product-picker">
                  {filteredProducts.slice(0, 5).map((product) => <button type="button" className="product-option" key={product.id} onClick={() => chooseProduct(product)}>
                    <span className="product-icon">▧</span><span className="product-option-copy"><strong>{product.nombre}</strong><small>{product.sku} · {product.proveedor ?? 'Proveedor no indicado'}</small></span><span className="stock-tag">Stock {product.stockActual}</span>
                  </button>)}
                </div>
              )}
              {selectedProduct && <div className="selected-product">
                <span className="product-icon">▧</span>
                <div><span className="eyebrow">PRODUCTO SELECCIONADO</span><strong>{selectedProduct.nombre}</strong><span>{selectedProduct.sku} · {selectedProduct.proveedor ?? 'Proveedor no indicado'}</span></div>
                <span className="stock-block"><strong>{selectedProduct.stockActual}</strong><small>stock actual</small></span>
                <button type="button" aria-label="Quitar producto" className="icon-button" onClick={() => { setSelectedProduct(null); setSearch(''); }}>×</button>
              </div>}
              <div className="wizard-footer"><span className="muted">Los datos se guardarán asociados a tu usuario.</span><Button type="button" variant="primary" disabled={!selectedProduct} onClick={() => setStep(2)}>Continuar <span>→</span></Button></div>
            </div>}

            {step === 2 && <div className="wizard-content">
              <span className="step-kicker">PASO 2 DE 3</span><h2>Describe el daño</h2><p className="muted">Indica dónde ocurrió y la cantidad afectada.</p>
              {selectedProduct && <div className="compact-product"><strong>{selectedProduct.sku}</strong><span>{selectedProduct.nombre}</span><small>Disponible: {selectedProduct.stockActual}</small></div>}
              <div className="form-grid">
                <label>Ubicación del almacén<select value={locationId} onChange={(event) => setLocationId(event.target.value)} required><option value="">Selecciona ubicación</option>{locations.map((item) => <option value={item.id} key={item.id}>{item.codigo ? `${item.codigo} · ` : ''}{item.descripcion}{item.zona ? ` (${item.zona})` : ''}</option>)}</select></label>
                <label>Motivo de la merma<select value={reasonId} onChange={(event) => setReasonId(event.target.value)} required><option value="">Selecciona un motivo</option>{reasons.map((item) => <option value={item.id} key={item.id}>{item.descripcion}</option>)}</select></label>
                <label className="quantity-label">Cantidad afectada<input type="number" min="1" max={selectedProduct?.stockActual ?? undefined} step="1" inputMode="numeric" value={quantity} onChange={(event) => setQuantity(event.target.value)} required placeholder="0" /><small>Máximo disponible: {selectedProduct?.stockActual ?? '—'}</small></label>
                <label className="observations-label">Observaciones <span className="optional-label">Opcional</span><textarea rows={3} maxLength={255} value={observations} onChange={(event) => setObservations(event.target.value)} placeholder="Describe brevemente lo ocurrido…" /><small className="character-count">{observations.length}/255</small></label>
              </div>
              <div className="wizard-footer"><Button type="button" onClick={() => setStep(1)}>← Atrás</Button><Button type="button" variant="primary" disabled={!locationId || !reasonId || !quantity || Number(quantity) > (selectedProduct?.stockActual ?? 0) || Number(quantity) <= 0} onClick={() => setStep(3)}>Continuar <span>→</span></Button></div>
            </div>}

            {step === 3 && <div className="wizard-content">
              <span className="step-kicker">PASO 3 DE 3</span><h2>Adjunta evidencia fotográfica</h2><p className="muted">La fotografía es obligatoria para documentar el daño. Máximo 10 MB.</p>
              <label className={`photo-dropzone ${photo ? 'has-photo' : ''}`} htmlFor="evidence-photo">
                {previewUrl ? <img src={previewUrl} alt="Vista previa de la evidencia" /> : <><span className="camera-icon">▣</span><strong>Toma o selecciona una fotografía</strong><span>Usa la cámara del dispositivo o busca una imagen</span><span className="button button-secondary">Abrir cámara o archivos</span></>}
                <input id="evidence-photo" type="file" accept="image/*" capture="environment" onChange={handlePhoto} />
              </label>
              {photo && <div className="photo-meta"><span><strong>{photo.name}</strong><small>{(photo.size / 1024 / 1024).toFixed(2)} MB</small></span><button className="text-button" type="button" onClick={() => { setPhoto(null); const input = document.getElementById('evidence-photo') as HTMLInputElement | null; if (input) input.value = ''; }}>Quitar imagen</button></div>}
              <div className="submission-summary"><span><strong>{selectedProduct?.sku}</strong><small>{selectedProduct?.nombre}</small></span><span><strong>{quantity || '—'} unidades</strong><small>{locations.find((item) => String(item.id) === locationId)?.descripcion ?? 'Ubicación pendiente'}</small></span><span><strong>{reasons.find((item) => String(item.id) === reasonId)?.descripcion ?? 'Motivo pendiente'}</strong><small>Evidencia {photo ? 'adjunta' : 'pendiente'}</small></span></div>
              <div className="wizard-footer"><Button type="button" onClick={() => setStep(2)}>← Atrás</Button><Button type="submit" variant="primary" disabled={submitting || !photo}>{submitting ? 'Enviando reporte…' : 'Enviar reporte'} <span>→</span></Button></div>
            </div>}
            {formError && <div className="alert alert-danger wizard-error" role="alert">{formError}</div>}
          </form>
        </Panel>

        <Panel className="operator-note">
          <span className="note-icon">i</span><span className="eyebrow">RECUERDA</span>
          <h3>Registra el hallazgo en el momento</h3>
          <p>La información y fotografía ayudan a jefatura a validar la baja dentro del plazo de 24 horas.</p>
          <div className="note-divider" />
          <span className="note-number">01</span><strong>Una merma por reporte</strong><small>Registra cada producto afectado por separado.</small>
          <span className="note-number">02</span><strong>Evidencia clara</strong><small>Procura mostrar el daño y la etiqueta del producto.</small>
        </Panel>
      </div>

      <Panel className="reports-panel">
        <div className="panel-heading"><div><span className="eyebrow">SEGUIMIENTO</span><h2>Mis reportes</h2><p className="muted">Consulta el estado de las mermas que has registrado.</p></div><span className="count-badge">{reports.length} reportes</span></div>
        {reports.length === 0 ? <EmptyState title="Aún no tienes reportes" description="Tus registros aparecerán aquí luego de enviarlos." /> : <div className="table-scroll"><table className="data-table">
          <thead><tr><th>Reporte / Fecha</th><th>Producto</th><th>Detalle</th><th>Estado</th><th>Observación de jefatura</th></tr></thead>
          <tbody>{reports.map((report) => <tr key={report.id}><td><strong>#{report.id}</strong><small>{formatDate(report.fechaRegistro)}</small></td><td><strong>{report.producto}</strong><small>{report.sku}</small></td><td>{report.cantidad} uds. · {report.motivo}<small>{report.ubicacion}</small></td><td><StatusPill status={report.estado} /></td><td>{report.motivoRechazo || report.observaciones || '—'}</td></tr>)}</tbody>
        </table></div>}
      </Panel>
    </div>
  );
}
