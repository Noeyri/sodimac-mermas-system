package pe.sodimac.mermas.dto;

/** Resultado de aprobar una baja (CU-06 + CU-08 + CU-09). */
public record AjusteResultadoDTO(ReporteMermaDetalleDTO reporte, Integer stockAnterior, Integer stockNuevo,
                                 boolean alertaGenerada, Integer idAlerta, Integer idOrden, String mensaje) {
}
