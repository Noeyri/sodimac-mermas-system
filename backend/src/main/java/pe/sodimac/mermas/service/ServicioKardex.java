package pe.sodimac.mermas.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import pe.sodimac.mermas.common.ApiException;
import pe.sodimac.mermas.common.Estados;
import pe.sodimac.mermas.dto.AjusteResultadoDTO;
import pe.sodimac.mermas.dto.MovimientoKardexDTO;
import pe.sodimac.mermas.dto.ReporteMermaDetalleDTO;
import pe.sodimac.mermas.entity.*;
import pe.sodimac.mermas.mapper.MapeadorDTO;
import pe.sodimac.mermas.repository.*;

import java.time.LocalDateTime;
import java.util.List;

/**
 * CU-06, CU-07, CU-08 y CU-09 (generación de alerta y orden): aprobar o rechazar bajas y mantener el Kardex.
 * La aprobación se ejecuta en UNA sola transacción: estado Aprobado, descuento de stock, movimiento SALIDA_MERMA
 * y estado Ajustado. Si algo falla se revierte todo y el reporte queda en "Pendiente de ajuste" (flujo 2a).
 */
@Service
public class ServicioKardex {

    private static final Logger log = LoggerFactory.getLogger(ServicioKardex.class);

    private final ReporteMermaRepository reporteRepo;
    private final ProductoRepository productoRepo;
    private final UsuarioRepository usuarioRepo;
    private final MovimientoKardexRepository movimientoRepo;
    private final AlertaReposicionRepository alertaRepo;
    private final OrdenReabastecimientoRepository ordenRepo;
    private final MapeadorDTO mapeador;
    private final TransactionTemplate tx;
    private final TransactionTemplate txNueva;

    public ServicioKardex(ReporteMermaRepository reporteRepo, ProductoRepository productoRepo,
                          UsuarioRepository usuarioRepo, MovimientoKardexRepository movimientoRepo,
                          AlertaReposicionRepository alertaRepo, OrdenReabastecimientoRepository ordenRepo,
                          MapeadorDTO mapeador, PlatformTransactionManager transactionManager) {
        this.reporteRepo = reporteRepo;
        this.productoRepo = productoRepo;
        this.usuarioRepo = usuarioRepo;
        this.movimientoRepo = movimientoRepo;
        this.alertaRepo = alertaRepo;
        this.ordenRepo = ordenRepo;
        this.mapeador = mapeador;
        this.tx = new TransactionTemplate(transactionManager);
        this.txNueva = new TransactionTemplate(transactionManager);
        this.txNueva.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    private record Reposicion(AlertaReposicion alerta, OrdenReabastecimiento orden, String mensaje) {}

    // ------------------------------------------------------------------
    // CU-06 + CU-08 (+ CU-09): aprobar baja. También sirve para reintentar un "Pendiente de ajuste".
    // ------------------------------------------------------------------
    public AjusteResultadoDTO aprobarBaja(Integer idReporte, String username) {
        try {
            return tx.execute(status -> aplicarAprobacion(idReporte, username));
        } catch (ApiException e) {
            throw e;   // reglas de negocio: nada que marcar
        } catch (RuntimeException e) {
            log.error("Falló el ajuste del Kardex para el reporte {}", idReporte, e);
            try {
                txNueva.executeWithoutResult(s -> marcarPendienteDeAjuste(idReporte, username));
            } catch (RuntimeException ex) {
                log.error("No se pudo marcar el reporte {} como 'Pendiente de ajuste'", idReporte, ex);
            }
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "No se pudo actualizar el Kardex. La operación se revirtió y el reporte quedó como "
                            + "'Pendiente de ajuste' para reintentarlo.");
        }
    }

    private AjusteResultadoDTO aplicarAprobacion(Integer idReporte, String username) {
        ReporteMerma reporte = reporteRepo.findById(idReporte)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Reporte de merma no encontrado"));
        if (!Estados.PENDIENTE_VALIDACION.equals(reporte.getEstado())
                && !Estados.PENDIENTE_AJUSTE.equals(reporte.getEstado())) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "El reporte ya fue atendido (estado actual: " + reporte.getEstado() + ")");
        }
        Usuario jefe = usuarioRepo.findByUsername(username)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Usuario no encontrado"));
        Producto producto = productoRepo.findByIdForUpdate(reporte.getProducto().getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Producto no encontrado"));

        int anterior = producto.getStockActual();
        if (reporte.getCantidad() > anterior) {
            throw new ApiException(HttpStatus.CONFLICT, "No se puede aprobar: la cantidad de la merma ("
                    + reporte.getCantidad() + ") supera el stock actual (" + anterior + ")");
        }
        LocalDateTime ahora = LocalDateTime.now();

        // CU-06: aprobar
        reporte.setEstado(Estados.APROBADO);
        reporte.setUsuarioValida(jefe);
        reporte.setFechaValidacion(ahora);
        reporte.setMotivoRechazo(null);

        // CU-08: descontar stock y registrar el movimiento en el Kardex
        int nuevo = anterior - reporte.getCantidad();
        producto.setStockActual(nuevo);
        productoRepo.save(producto);

        MovimientoKardex mov = new MovimientoKardex();
        mov.setProducto(producto);
        mov.setReporte(reporte);
        mov.setTipoMovimiento(Estados.SALIDA_MERMA);
        mov.setCantidad(reporte.getCantidad());
        mov.setStockAnterior(anterior);
        mov.setStockNuevo(nuevo);
        mov.setFechaMovimiento(ahora);
        mov.setUsuario(jefe);
        mov.setObservacion(recortar("Baja por merma - " + reporte.getMotivo().getDescripcion(), 255));
        movimientoRepo.save(mov);

        reporte.setEstado(Estados.AJUSTADO);
        reporteRepo.save(reporte);

        // CU-09 (extiende a CU-08): stock bajo el mínimo
        Reposicion repos = null;
        if (nuevo < producto.getStockMinimo()) {
            repos = generarReposicion(producto, mov, nuevo, reporte.getId());
        }

        ReporteMermaDetalleDTO detalle = mapeador.aReporte(reporte);
        String mensaje = repos != null ? repos.mensaje() : "Baja aprobada y Kardex actualizado.";
        return new AjusteResultadoDTO(detalle, anterior, nuevo,
                repos != null && repos.alerta() != null,
                repos != null && repos.alerta() != null ? repos.alerta().getId() : null,
                repos != null && repos.orden() != null ? repos.orden().getId() : null,
                mensaje);
    }

    private Reposicion generarReposicion(Producto producto, MovimientoKardex mov, int stockNuevo, Integer idReporte) {
        // Evita duplicar órdenes mientras exista una abierta para el mismo producto.
        if (ordenRepo.existsByProductoIdAndEstadoIn(producto.getId(),
                List.of(Estados.ORDEN_PENDIENTE, Estados.ORDEN_CONFIRMADA))) {
            return new Reposicion(null, null, "Baja aprobada. El stock sigue bajo el mínimo, pero ya existe una "
                    + "orden de reabastecimiento abierta para este producto.");
        }
        AlertaReposicion alerta = new AlertaReposicion();
        alerta.setProducto(producto);
        alerta.setMovimiento(mov);
        alerta.setFechaGeneracion(LocalDateTime.now());
        alerta.setEstado(Estados.ALERTA_PENDIENTE);
        alerta.setStockAlMomento(stockNuevo);
        alerta.setMensaje(recortar(String.format(
                "Stock de %s (%s) quedó en %d unidades, por debajo del mínimo de %d.",
                producto.getSku(), producto.getNombre(), stockNuevo, producto.getStockMinimo()), 255));
        alerta = alertaRepo.save(alerta);

        if (producto.getProveedor() == null) {
            return new Reposicion(alerta, null, "Baja aprobada. Se generó la alerta de reposición, pero el producto "
                    + "no tiene proveedor asignado, por lo que no se creó la orden.");
        }
        OrdenReabastecimiento orden = new OrdenReabastecimiento();
        orden.setProveedor(producto.getProveedor());
        orden.setProducto(producto);
        orden.setAlerta(alerta);
        // Sugerencia: reponer hasta el doble del stock mínimo.
        orden.setCantidadSugerida(Math.max(producto.getStockMinimo() * 2 - stockNuevo, 1));
        orden.setFechaGeneracion(LocalDateTime.now());
        orden.setEstado(Estados.ORDEN_PENDIENTE);
        orden.setObservacion("Generada automáticamente tras la merma aprobada (reporte #" + idReporte + ")");
        orden = ordenRepo.save(orden);

        return new Reposicion(alerta, orden, "Baja aprobada. El stock quedó bajo el mínimo: se generó la alerta "
                + "y la orden de reabastecimiento para su confirmación.");
    }

    private void marcarPendienteDeAjuste(Integer idReporte, String username) {
        ReporteMerma r = reporteRepo.findById(idReporte).orElse(null);
        if (r == null) return;
        if (Estados.PENDIENTE_VALIDACION.equals(r.getEstado()) || Estados.APROBADO.equals(r.getEstado())) {
            r.setEstado(Estados.PENDIENTE_AJUSTE);
            usuarioRepo.findByUsername(username).ifPresent(r::setUsuarioValida);
            r.setFechaValidacion(LocalDateTime.now());
            reporteRepo.save(r);
        }
    }

    // ------------------------------------------------------------------
    // CU-07: rechazar reporte (motivo obligatorio, sin cambios en el Kardex)
    // ------------------------------------------------------------------
    @Transactional
    public ReporteMermaDetalleDTO rechazarBaja(Integer idReporte, String motivo, String username) {
        if (motivo == null || motivo.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "El motivo del rechazo es obligatorio");
        }
        ReporteMerma reporte = reporteRepo.findById(idReporte)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Reporte de merma no encontrado"));
        if (!Estados.PENDIENTE_VALIDACION.equals(reporte.getEstado())) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "El reporte ya fue atendido (estado actual: " + reporte.getEstado() + ")");
        }
        Usuario jefe = usuarioRepo.findByUsername(username)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Usuario no encontrado"));
        reporte.setEstado(Estados.RECHAZADO);
        reporte.setUsuarioValida(jefe);
        reporte.setFechaValidacion(LocalDateTime.now());
        reporte.setMotivoRechazo(motivo.trim());
        return mapeador.aReporte(reporteRepo.save(reporte));
    }

    // ------------------------------------------------------------------
    // Consulta del Kardex (CU-08, paso 5)
    // ------------------------------------------------------------------
    @Transactional(readOnly = true)
    public List<MovimientoKardexDTO> listarMovimientos(String sku) {
        List<MovimientoKardex> lista = (sku == null || sku.isBlank())
                ? movimientoRepo.findAllByOrderByFechaMovimientoDesc()
                : movimientoRepo.findByProductoSkuOrderByFechaMovimientoDesc(sku.trim());
        return lista.stream().map(mapeador::aMovimiento).toList();
    }

    private static String recortar(String texto, int max) {
        return texto.length() <= max ? texto : texto.substring(0, max);
    }
}
