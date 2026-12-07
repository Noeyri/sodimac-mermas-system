package pe.sodimac.mermas.dto;

public record LoginResponseDTO(String token, String tipo, String username, String nombre,
                               String rol, long expiraEnMinutos) {
}
