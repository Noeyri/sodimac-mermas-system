package pe.sodimac.mermas.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import pe.sodimac.mermas.entity.ReporteMerma;

import java.util.List;

public interface ReporteMermaRepository extends JpaRepository<ReporteMerma, Integer>,
        JpaSpecificationExecutor<ReporteMerma> {

    /** CU-05: lista las mermas pendientes de la más antigua a la más reciente. */
    List<ReporteMerma> findByEstadoOrderByFechaRegistroAsc(String estado);

    List<ReporteMerma> findByUsuarioRegistraUsernameOrderByFechaRegistroDesc(String username);
}
