package pe.sodimac.mermas.mapper;

import org.springframework.stereotype.Component;
import pe.sodimac.mermas.common.Estados;
import pe.sodimac.mermas.dto.*;
import pe.sodimac.mermas.entity.*;
import pe.sodimac.mermas.repository.EvidenciaFotograficaRepository;

import java.time.Duration;
import java.time.LocalDateTime;

/** Convierte entidades en DTO para no exponer las entidades completas al frontend. */
@Component
public class MapeadorDTO {

    public static final String URL_EVIDENCIAS = "/uploads/evidencias/";

    private final EvidenciaFotograficaRepository evidenciaRepo;

    public MapeadorDTO(EvidenciaFotograficaRepository evidenciaRepo) {
        this.evidenciaRepo = evidenciaRepo;
    }

    public ProductoDTO aProducto(Producto p) {
        return new ProductoDTO(p.getId(), p.getSku(), p.getNombre(), p.getDescripcion(),
                p.getStockActual(), p.getStockMinimo(),
                p.getProveedor() != null ? p.getProveedor().getRazonSocial() : null);
    }

    public CatalogoItemDTO aUbicacion(UbicacionAlmacen u) {
        return new CatalogoItemDTO(u.getId(), u.getCodigo(), u.getDescripcion(), u.getZona());
    }

    public CatalogoItemDTO aMotivo(MotivoMerma m) {
        return new CatalogoItemDTO(m.getId(), null, m.getDescripcion(), null);
    }

    public ReporteMermaDetalleDTO aReporte(ReporteMerma r) {
        long horas = Math.max(0, Duration.between(r.getFechaRegistro(), LocalDateTime.now()).toHours());
        String urgencia = null;
        if (Estados.PENDIENTE_VALIDACION.equals(r.getEstado())) {
            urgencia = horas >= Estados.HORAS_LIMITE ? "VENCIDO"
                    : horas >= Estados.HORAS_ALERTA ? "PROXIMO_A_VENCER" : "NORMAL";
        }
        String foto = evidenciaRepo.findByReporteId(r.getId())
                .map(e -> URL_EVIDENCIAS + e.getRutaArchivo()).orElse(null);
        Producto p = r.getProducto();
        return new ReporteMermaDetalleDTO(
                r.getId(), p.getId(), p.getSku(), p.getNombre(), p.getStockActual(),
                r.getCantidad(), r.getMotivo().getDescripcion(), r.getUbicacion().getCodigo(),
                r.getUsuarioRegistra().nombreCompleto(), r.getEstado(),
                r.getFechaRegistro(), horas, urgencia, foto, r.getObservaciones(),
                r.getUsuarioValida() != null ? r.getUsuarioValida().nombreCompleto() : null,
                r.getFechaValidacion(), r.getMotivoRechazo());
    }

    public MovimientoKardexDTO aMovimiento(MovimientoKardex m) {
        return new MovimientoKardexDTO(m.getId(), m.getProducto().getId(), m.getProducto().getSku(),
                m.getProducto().getNombre(), m.getTipoMovimiento(), m.getCantidad(), m.getStockAnterior(),
                m.getStockNuevo(), m.getFechaMovimiento(),
                m.getUsuario() != null ? m.getUsuario().nombreCompleto() : null,
                m.getReporte() != null ? m.getReporte().getId() : null, m.getObservacion());
    }

    public AlertaReposicionDTO aAlerta(AlertaReposicion a) {
        return new AlertaReposicionDTO(a.getId(), a.getProducto().getId(), a.getProducto().getSku(),
                a.getProducto().getNombre(), a.getFechaGeneracion(), a.getEstado(), a.getMensaje(),
                a.getStockAlMomento(), a.getProducto().getStockMinimo());
    }

    public OrdenReabastecimientoDTO aOrden(OrdenReabastecimiento o) {
        return new OrdenReabastecimientoDTO(o.getId(),
                o.getAlerta() != null ? o.getAlerta().getId() : null,
                o.getProveedor().getId(), o.getProveedor().getRazonSocial(),
                o.getProducto().getId(), o.getProducto().getSku(), o.getProducto().getNombre(),
                o.getCantidadSugerida(), o.getCantidadConfirmada(), o.getFechaGeneracion(), o.getFechaEnvio(),
                o.getEstado(), o.getUsuarioConfirma() != null ? o.getUsuarioConfirma().nombreCompleto() : null,
                o.getObservacion());
    }
}
