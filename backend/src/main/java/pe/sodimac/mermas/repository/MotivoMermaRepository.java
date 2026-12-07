package pe.sodimac.mermas.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.sodimac.mermas.entity.MotivoMerma;

import java.util.List;

public interface MotivoMermaRepository extends JpaRepository<MotivoMerma, Integer> {
    List<MotivoMerma> findByActivoTrueOrderByDescripcionAsc();
}
