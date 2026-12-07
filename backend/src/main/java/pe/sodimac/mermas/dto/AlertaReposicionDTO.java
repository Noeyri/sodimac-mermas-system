package pe.sodimac.mermas.dto;

import java.time.LocalDateTime;

public record AlertaReposicionDTO(Integer id, Integer idProducto, String sku, String producto,
                                  LocalDateTime fechaGeneracion, String estado, String mensaje,
                                  Integer stockAlMomento, Integer stockMinimo) {
}
