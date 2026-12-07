package pe.sodimac.mermas.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.sodimac.mermas.entity.Proveedor;

public interface ProveedorRepository extends JpaRepository<Proveedor, Integer> {
}
