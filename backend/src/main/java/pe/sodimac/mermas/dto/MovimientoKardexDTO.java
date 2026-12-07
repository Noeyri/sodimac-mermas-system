package pe.sodimac.mermas.dto;

import java.time.LocalDateTime;

public record MovimientoKardexDTO(Integer id, Integer idProducto, String sku, String producto,
                                  String tipoMovimiento, Integer cantidad, Integer stockAnterior,
                                  Integer stockNuevo, LocalDateTime fechaMovimiento, String usuario,
                                  Integer idReporte, String observacion) {
}
