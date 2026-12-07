package pe.sodimac.mermas.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.sodimac.mermas.entity.AlertaReposicion;

import java.util.List;

public interface AlertaReposicionRepository extends JpaRepository<AlertaReposicion, Integer> {
    List<AlertaReposicion> findAllByOrderByFechaGeneracionDesc();
}
