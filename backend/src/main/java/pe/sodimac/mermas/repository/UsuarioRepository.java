package pe.sodimac.mermas.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.sodimac.mermas.entity.Usuario;

import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Integer> {
    Optional<Usuario> findByUsername(String username);
}
