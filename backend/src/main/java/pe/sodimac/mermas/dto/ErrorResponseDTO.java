package pe.sodimac.mermas.dto;

import org.springframework.http.HttpStatus;

import java.time.LocalDateTime;
import java.util.Map;

public record ErrorResponseDTO(LocalDateTime timestamp, int status, String error, String mensaje,
                               Map<String, String> campos) {

    public static ErrorResponseDTO of(HttpStatus status, String mensaje) {
        return new ErrorResponseDTO(LocalDateTime.now(), status.value(), status.getReasonPhrase(), mensaje, null);
    }

    public static ErrorResponseDTO of(HttpStatus status, String mensaje, Map<String, String> campos) {
        return new ErrorResponseDTO(LocalDateTime.now(), status.value(), status.getReasonPhrase(), mensaje, campos);
    }
}
