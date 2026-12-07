package pe.sodimac.mermas.dto;

public record ProductoDTO(Integer id, String sku, String nombre, String descripcion,
                          Integer stockActual, Integer stockMinimo, String proveedor) {
}
