package pe.sodimac.mermas.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/** Datos del formulario multipart de CU-02 (la foto viaja aparte, en la parte "foto"). */
public record ReporteMermaRequestDTO(
        @NotBlank(message = "El SKU es obligatorio") String sku,
        @NotNull(message = "La ubicación es obligatoria") Integer idUbicacion,
        @NotNull(message = "El motivo del daño es obligatorio") Integer idMotivo,
        @NotNull(message = "La cantidad es obligatoria")
        @Positive(message = "La cantidad debe ser mayor que cero") Integer cantidad,
        @Size(max = 255, message = "Las observaciones admiten máximo 255 caracteres") String observaciones) {
}
