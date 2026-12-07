export type Role = 'OPERARIO' | 'JEFE_ALMACEN' | 'ADMINISTRADOR';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RejectLossReportRequest {
  motivo: string;
}

export interface ConfirmReplenishmentOrderRequest {
  cantidad?: number | null;
  observacion?: string | null;
}

export interface LoginResponse {
  token: string;
  tipo: string;
  username: string;
  nombre: string;
  rol: Role;
  expiraEnMinutos: number;
}

export interface CurrentUser {
  id: number;
  username: string;
  nombre: string;
  rol: Role;
}

export interface Product {
  id: number;
  sku: string;
  nombre: string;
  descripcion: string | null;
  stockActual: number;
  stockMinimo: number;
  proveedor: string | null;
}

export interface CatalogItem {
  id: number;
  codigo: string | null;
  descripcion: string;
  zona: string | null;
}

export type ReportStatus =
  | 'Pendiente de validacion'
  | 'Pendiente de ajuste'
  | 'Aprobado'
  | 'Ajustado'
  | 'Rechazado'
  | string;

export interface LossReport {
  id: number;
  idProducto: number;
  sku: string;
  producto: string;
  stockActual: number;
  cantidad: number;
  motivo: string;
  ubicacion: string;
  operario: string;
  estado: ReportStatus;
  fechaRegistro: string;
  antiguedadHoras: number;
  nivelUrgencia: 'NORMAL' | 'PROXIMO_A_VENCER' | 'VENCIDO' | string | null;
  fotoUrl: string | null;
  observaciones: string | null;
  validadoPor: string | null;
  fechaValidacion: string | null;
  motivoRechazo: string | null;
}

export interface LossReportCreated {
  idReporte: number;
  estado: ReportStatus;
}

export interface ApprovalResult {
  reporte: LossReport;
  stockAnterior: number;
  stockNuevo: number;
  alertaGenerada: boolean;
  idAlerta: number | null;
  idOrden: number | null;
  mensaje: string;
}

export interface KardexMovement {
  id: number;
  idProducto: number;
  sku: string;
  producto: string;
  tipoMovimiento: string;
  cantidad: number;
  stockAnterior: number;
  stockNuevo: number;
  fechaMovimiento: string;
  usuario: string | null;
  idReporte: number | null;
  observacion: string | null;
}

export interface ReplenishmentAlert {
  id: number;
  idProducto: number;
  sku: string;
  producto: string;
  fechaGeneracion: string;
  estado: string;
  mensaje: string | null;
  stockAlMomento: number;
  stockMinimo: number;
}

export interface ReplenishmentOrder {
  id: number;
  idAlerta: number | null;
  idProveedor: number;
  proveedor: string;
  idProducto: number;
  sku: string;
  producto: string;
  cantidadSugerida: number;
  cantidadConfirmada: number | null;
  fechaGeneracion: string;
  fechaEnvio: string | null;
  estado: string;
  confirmadoPor: string | null;
  observacion: string | null;
}

export interface CauseSummary {
  motivo: string;
  reportes: number;
  unidades: number;
}

export interface ApiErrorPayload {
  timestamp?: string;
  status?: number;
  error?: string;
  mensaje?: string;
  campos?: Record<string, string>;
}
