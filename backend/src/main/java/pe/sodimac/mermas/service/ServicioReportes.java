package pe.sodimac.mermas.service;

import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.sodimac.mermas.common.ApiException;
import pe.sodimac.mermas.dto.ReporteMermaDetalleDTO;
import pe.sodimac.mermas.dto.ResumenCausaDTO;
import pe.sodimac.mermas.entity.ReporteMerma;
import pe.sodimac.mermas.mapper.MapeadorDTO;
import pe.sodimac.mermas.repository.ReporteMermaRepository;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** CU-10: reporte de mermas por causa, ubicación e historial por producto (filtros dinámicos + CSV). */
@Service
public class ServicioReportes {

    private final ReporteMermaRepository reporteRepo;
    private final MapeadorDTO mapeador;

    public ServicioReportes(ReporteMermaRepository reporteRepo, MapeadorDTO mapeador) {
        this.reporteRepo = reporteRepo;
        this.mapeador = mapeador;
    }

    @Transactional(readOnly = true)
    public List<ReporteMermaDetalleDTO> consultar(LocalDate desde, LocalDate hasta, Integer idMotivo,
                                                  Integer idUbicacion, String sku) {
        if (desde != null && hasta != null && desde.isAfter(hasta)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "La fecha inicial no puede ser posterior a la final");
        }
        Specification<ReporteMerma> filtro = (root, query, cb) -> {
            List<Predicate> p = new ArrayList<>();
            if (desde != null) {
                p.add(cb.greaterThanOrEqualTo(root.<LocalDateTime>get("fechaRegistro"), desde.atStartOfDay()));
            }
            if (hasta != null) {
                p.add(cb.lessThan(root.<LocalDateTime>get("fechaRegistro"), hasta.plusDays(1).atStartOfDay()));
            }
            if (idMotivo != null) p.add(cb.equal(root.get("motivo").get("id"), idMotivo));
            if (idUbicacion != null) p.add(cb.equal(root.get("ubicacion").get("id"), idUbicacion));
            if (sku != null && !sku.isBlank()) {
                p.add(cb.equal(cb.upper(root.get("producto").get("sku")), sku.trim().toUpperCase()));
            }
            return cb.and(p.toArray(new Predicate[0]));
        };
        return reporteRepo.findAll(filtro, Sort.by(Sort.Direction.DESC, "fechaRegistro"))
                .stream().map(mapeador::aReporte).toList();
    }

    @Transactional(readOnly = true)
    public List<ResumenCausaDTO> resumenPorCausa(LocalDate desde, LocalDate hasta, Integer idMotivo,
                                                 Integer idUbicacion, String sku) {
        Map<String, List<ReporteMermaDetalleDTO>> porMotivo = consultar(desde, hasta, idMotivo, idUbicacion, sku)
                .stream().collect(Collectors.groupingBy(ReporteMermaDetalleDTO::motivo));
        return porMotivo.entrySet().stream()
                .map(e -> new ResumenCausaDTO(e.getKey(), e.getValue().size(),
                        e.getValue().stream().mapToLong(ReporteMermaDetalleDTO::cantidad).sum()))
                .sorted((a, b) -> Long.compare(b.unidades(), a.unidades()))
                .toList();
    }

    /** CSV en UTF-8 con BOM para que Excel respete las tildes. */
    @Transactional(readOnly = true)
    public byte[] exportarCsv(LocalDate desde, LocalDate hasta, Integer idMotivo, Integer idUbicacion, String sku) {
        StringBuilder sb = new StringBuilder("\uFEFF");
        sb.append("ID,Fecha registro,SKU,Producto,Cantidad,Motivo,Ubicacion,Operario,Estado,")
          .append("Validado por,Fecha validacion,Motivo rechazo,Observaciones\r\n");
        for (ReporteMermaDetalleDTO r : consultar(desde, hasta, idMotivo, idUbicacion, sku)) {
            sb.append(String.join(",",
                    csv(r.id()), csv(r.fechaRegistro()), csv(r.sku()), csv(r.producto()), csv(r.cantidad()),
                    csv(r.motivo()), csv(r.ubicacion()), csv(r.operario()), csv(r.estado()),
                    csv(r.validadoPor()), csv(r.fechaValidacion()), csv(r.motivoRechazo()),
                    csv(r.observaciones()))).append("\r\n");
        }
        return sb.toString().getBytes(StandardCharsets.UTF_8);
    }

    private static String csv(Object valor) {
        if (valor == null) return "";
        String s = valor.toString();
        return s.contains(",") || s.contains("\"") || s.contains("\n") || s.contains("\r")
                ? "\"" + s.replace("\"", "\"\"") + "\"" : s;
    }
}
