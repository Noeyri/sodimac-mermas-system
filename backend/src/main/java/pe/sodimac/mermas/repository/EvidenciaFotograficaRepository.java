package pe.sodimac.mermas.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.sodimac.mermas.entity.EvidenciaFotografica;

import java.util.Optional;

public interface EvidenciaFotograficaRepository extends JpaRepository<EvidenciaFotografica, Integer> {
    Optional<EvidenciaFotografica> findByReporteId(Integer idReporte);
}
