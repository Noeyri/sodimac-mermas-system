package pe.sodimac.mermas.dto;

import java.time.LocalDateTime;

public record OrdenReabastecimientoDTO(Integer id, Integer idAlerta, Integer idProveedor, String proveedor,
                                       Integer idProducto, String sku, String producto,
                                       Integer cantidadSugerida, Integer cantidadConfirmada,
                                       LocalDateTime fechaGeneracion, LocalDateTime fechaEnvio,
                                       String estado, String confirmadoPor, String observacion) {
}
