package pe.sodimac.mermas.controller;

import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import pe.sodimac.mermas.dto.LoginRequestDTO;
import pe.sodimac.mermas.dto.LoginResponseDTO;
import pe.sodimac.mermas.dto.UsuarioActualDTO;
import pe.sodimac.mermas.service.ServicioAuth;

/** CU-01: autenticación. */
@RestController
@RequestMapping("/api/auth")
public class ControladorAuth {

    private final ServicioAuth servicioAuth;

    public ControladorAuth(ServicioAuth servicioAuth) {
        this.servicioAuth = servicioAuth;
    }

    @PostMapping("/login")
    public LoginResponseDTO login(@Valid @RequestBody LoginRequestDTO dto) {
        return servicioAuth.autenticar(dto);
    }

    @GetMapping("/me")
    public UsuarioActualDTO me(Authentication auth) {
        return servicioAuth.usuarioActual(auth.getName());
    }
}
