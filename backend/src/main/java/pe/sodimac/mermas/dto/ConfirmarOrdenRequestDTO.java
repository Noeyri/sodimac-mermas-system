package pe.sodimac.mermas.dto;

import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/** Cantidad opcional: si es nula se confirma la cantidad sugerida (CU-09, flujo 4a). */
public record ConfirmarOrdenRequestDTO(
        @Positive(message = "La cantidad debe ser mayor que cero") Integer cantidad,
        @Size(max = 255, message = "La observación admite máximo 255 caracteres") String observacion) {
}
