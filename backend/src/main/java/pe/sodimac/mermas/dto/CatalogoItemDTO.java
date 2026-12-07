package pe.sodimac.mermas.dto;

/** Ítem genérico de catálogo (ubicaciones y motivos): codigo es nulo en los motivos. */
public record CatalogoItemDTO(Integer id, String codigo, String descripcion, String zona) {
}
