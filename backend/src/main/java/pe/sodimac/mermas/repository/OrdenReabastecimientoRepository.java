package pe.sodimac.mermas.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.sodimac.mermas.entity.OrdenReabastecimiento;

import java.util.Collection;
import java.util.List;

public interface OrdenReabastecimientoRepository extends JpaRepository<OrdenReabastecimiento, Integer> {
    List<OrdenReabastecimiento> findAllByOrderByFechaGeneracionDesc();

    boolean existsByProductoIdAndEstadoIn(Integer idProducto, Collection<String> estados);
}
