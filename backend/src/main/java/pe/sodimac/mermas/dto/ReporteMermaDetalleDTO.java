package pe.sodimac.mermas.dto;

import java.time.LocalDateTime;

/**
 * Vista completa de un reporte. "nivelUrgencia" solo aplica a reportes pendientes de validación:
 * NORMAL (&lt; 20 h), PROXIMO_A_VENCER (20-24 h) o VENCIDO (&ge; 24 h).
 */
public record ReporteMermaDetalleDTO(
        Integer id, Integer idProducto, String sku, String producto, Integer stockActual,
        Integer cantidad, String motivo, String ubicacion, String operario, String estado,
        LocalDateTime fechaRegistro, long antiguedadHoras, String nivelUrgencia,
        String fotoUrl, String observaciones,
        String validadoPor, LocalDateTime fechaValidacion, String motivoRechazo) {
}
