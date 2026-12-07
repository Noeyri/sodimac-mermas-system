package pe.sodimac.mermas.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RechazoRequestDTO(
        @NotBlank(message = "El motivo del rechazo es obligatorio")
        @Size(max = 255, message = "El motivo admite máximo 255 caracteres") String motivo) {
}
