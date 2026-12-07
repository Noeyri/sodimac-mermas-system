package pe.sodimac.mermas.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.sodimac.mermas.entity.MovimientoKardex;

import java.util.List;

public interface MovimientoKardexRepository extends JpaRepository<MovimientoKardex, Integer> {
    List<MovimientoKardex> findAllByOrderByFechaMovimientoDesc();

    List<MovimientoKardex> findByProductoSkuOrderByFechaMovimientoDesc(String sku);

    boolean existsByReporteId(Integer idReporte);
}
