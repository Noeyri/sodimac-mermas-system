package pe.sodimac.mermas.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import pe.sodimac.mermas.common.ApiException;
import pe.sodimac.mermas.common.Estados;
import pe.sodimac.mermas.dto.LoginRequestDTO;
import pe.sodimac.mermas.dto.LoginResponseDTO;
import pe.sodimac.mermas.dto.UsuarioActualDTO;
import pe.sodimac.mermas.entity.Usuario;
import pe.sodimac.mermas.repository.UsuarioRepository;
import pe.sodimac.mermas.security.JwtService;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** CU-01: autenticar usuario y controlar acceso por rol (RNF-03). */
@Service
public class ServicioAuth {

    private record Intento(int fallos, LocalDateTime bloqueadoHasta) {}

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final int maxIntentos;
    private final long minutosBloqueo;

    /** Contador de intentos fallidos en memoria (la tabla usuario del modelo físico no tiene columnas para esto). */
    private final Map<String, Intento> intentos = new ConcurrentHashMap<>();

    public ServicioAuth(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder, JwtService jwtService,
                        @Value("${app.security.max-login-attempts}") int maxIntentos,
                        @Value("${app.security.lock-minutes}") long minutosBloqueo) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.maxIntentos = maxIntentos;
        this.minutosBloqueo = minutosBloqueo;
    }

    public LoginResponseDTO autenticar(LoginRequestDTO dto) {
        String username = dto.username().trim();
        String clave = username.toLowerCase();

        verificarBloqueo(clave);

        Usuario usuario = usuarioRepository.findByUsername(username).orElse(null);
        if (usuario == null || !passwordEncoder.matches(dto.password(), usuario.getPasswordHash())) {
            registrarFallo(clave);   // 3a / 3b
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Usuario o contraseña incorrectos");
        }
        if (!Estados.USUARIO_ACTIVO.equals(usuario.getEstado())) {   // 3c
            throw new ApiException(HttpStatus.FORBIDDEN, "La cuenta está inactiva. Contacte al administrador.");
        }

        intentos.remove(clave);
        String rol = usuario.getRol().getNombreRol();
        return new LoginResponseDTO(jwtService.generar(usuario.getUsername(), rol), "Bearer",
                usuario.getUsername(), usuario.nombreCompleto(), rol, jwtService.getMinutosExpiracion());
    }

    public UsuarioActualDTO usuarioActual(String username) {
        Usuario u = usuarioRepository.findByUsername(username)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Usuario no encontrado"));
        return new UsuarioActualDTO(u.getId(), u.getUsername(), u.nombreCompleto(), u.getRol().getNombreRol());
    }

    private void verificarBloqueo(String clave) {
        Intento actual = intentos.get(clave);
        if (actual == null || actual.bloqueadoHasta() == null) return;
        LocalDateTime ahora = LocalDateTime.now();
        if (ahora.isBefore(actual.bloqueadoHasta())) {
            long minutos = Math.max(1, Duration.between(ahora, actual.bloqueadoHasta()).toMinutes() + 1);
            throw new ApiException(HttpStatus.LOCKED,
                    "Cuenta bloqueada temporalmente por intentos fallidos. Intente nuevamente en "
                            + minutos + " minuto(s).");
        }
        intentos.remove(clave);
    }

    private void registrarFallo(String clave) {
        Intento nuevo = intentos.merge(clave, new Intento(1, null), (previo, unoMas) -> {
            int fallos = previo.fallos() + 1;
            return new Intento(fallos, fallos >= maxIntentos
                    ? LocalDateTime.now().plusMinutes(minutosBloqueo) : null);
        });
        if (nuevo.bloqueadoHasta() != null) {
            throw new ApiException(HttpStatus.LOCKED,
                    "Se alcanzó el máximo de " + maxIntentos + " intentos fallidos. La cuenta fue bloqueada por "
                            + minutosBloqueo + " minutos.");
        }
    }
}
