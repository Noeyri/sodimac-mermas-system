package pe.sodimac.mermas.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.sodimac.mermas.entity.UbicacionAlmacen;

import java.util.List;

public interface UbicacionAlmacenRepository extends JpaRepository<UbicacionAlmacen, Integer> {
    List<UbicacionAlmacen> findAllByOrderByCodigoAsc();
}
