package pe.sodimac.mermas.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.sodimac.mermas.common.ApiException;
import pe.sodimac.mermas.common.Estados;
import pe.sodimac.mermas.dto.AlertaReposicionDTO;
import pe.sodimac.mermas.dto.ConfirmarOrdenRequestDTO;
import pe.sodimac.mermas.dto.OrdenReabastecimientoDTO;
import pe.sodimac.mermas.entity.AlertaReposicion;
import pe.sodimac.mermas.entity.OrdenReabastecimiento;
import pe.sodimac.mermas.entity.Usuario;
import pe.sodimac.mermas.mapper.MapeadorDTO;
import pe.sodimac.mermas.port.PortProveedor;
import pe.sodimac.mermas.repository.AlertaReposicionRepository;
import pe.sodimac.mermas.repository.OrdenReabastecimientoRepository;
import pe.sodimac.mermas.repository.UsuarioRepository;

import java.time.LocalDateTime;
import java.util.List;

/** CU-09: el administrador revisa, modifica, confirma, descarta o envía la orden de reabastecimiento. */
@Service
public class ServicioReposicion {

    private final AlertaReposicionRepository alertaRepo;
    private final OrdenReabastecimientoRepository ordenRepo;
    private final UsuarioRepository usuarioRepo;
    private final PortProveedor portProveedor;
    private final MapeadorDTO mapeador;

    public ServicioReposicion(AlertaReposicionRepository alertaRepo, OrdenReabastecimientoRepository ordenRepo,
                              UsuarioRepository usuarioRepo, PortProveedor portProveedor, MapeadorDTO mapeador) {
        this.alertaRepo = alertaRepo;
        this.ordenRepo = ordenRepo;
        this.usuarioRepo = usuarioRepo;
        this.portProveedor = portProveedor;
        this.mapeador = mapeador;
    }

    @Transactional(readOnly = true)
    public List<AlertaReposicionDTO> listarAlertas() {
        return alertaRepo.findAllByOrderByFechaGeneracionDesc().stream().map(mapeador::aAlerta).toList();
    }

    @Transactional(readOnly = true)
    public List<OrdenReabastecimientoDTO> listarOrdenes() {
        return ordenRepo.findAllByOrderByFechaGeneracionDesc().stream().map(mapeador::aOrden).toList();
    }

    /** Pasos 4 y 4a: confirma la orden, opcionalmente con otra cantidad. */
    @Transactional
    public OrdenReabastecimientoDTO confirmar(Integer idOrden, ConfirmarOrdenRequestDTO dto, String username) {
        OrdenReabastecimiento orden = buscar(idOrden);
        exigirEstado(orden, "confirmar", Estados.ORDEN_PENDIENTE);
        Usuario admin = usuarioRepo.findByUsername(username)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Usuario no encontrado"));
        Integer cantidad = dto != null && dto.cantidad() != null ? dto.cantidad() : orden.getCantidadSugerida();
        orden.setCantidadConfirmada(cantidad);
        orden.setUsuarioConfirma(admin);
        orden.setEstado(Estados.ORDEN_CONFIRMADA);
        if (dto != null && dto.observacion() != null && !dto.observacion().isBlank()) {
            orden.setObservacion(dto.observacion().trim());
        }
        return mapeador.aOrden(ordenRepo.save(orden));
    }

    /** Paso 5: envía la orden confirmada al proveedor por el PortProveedor (simulado). */
    @Transactional
    public OrdenReabastecimientoDTO enviar(Integer idOrden) {
        OrdenReabastecimiento orden = buscar(idOrden);
        exigirEstado(orden, "enviar", Estados.ORDEN_CONFIRMADA);
        try {
            portProveedor.enviar(orden);
        } catch (RuntimeException e) {   // flujo 5a
            throw new ApiException(HttpStatus.BAD_GATEWAY,
                    "No se pudo enviar la orden al proveedor. Queda pendiente de reenvío.");
        }
        orden.setEstado(Estados.ORDEN_ENVIADA);
        orden.setFechaEnvio(LocalDateTime.now());
        AlertaReposicion alerta = orden.getAlerta();
        if (alerta != null) {
            alerta.setEstado(Estados.ALERTA_ATENDIDA);
            alertaRepo.save(alerta);
        }
        return mapeador.aOrden(ordenRepo.save(orden));
    }

    /** Flujo 4b: descarta la orden; la alerta queda registrada con estado Descartada. */
    @Transactional
    public OrdenReabastecimientoDTO descartar(Integer idOrden) {
        OrdenReabastecimiento orden = buscar(idOrden);
        exigirEstado(orden, "descartar", Estados.ORDEN_PENDIENTE, Estados.ORDEN_CONFIRMADA);
        orden.setEstado(Estados.ORDEN_DESCARTADA);
        AlertaReposicion alerta = orden.getAlerta();
        if (alerta != null) {
            alerta.setEstado(Estados.ALERTA_DESCARTADA);
            alertaRepo.save(alerta);
        }
        return mapeador.aOrden(ordenRepo.save(orden));
    }

    private OrdenReabastecimiento buscar(Integer id) {
        return ordenRepo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Orden de reabastecimiento no encontrada"));
    }

    private void exigirEstado(OrdenReabastecimiento orden, String accion, String... permitidos) {
        for (String estado : permitidos) {
            if (estado.equals(orden.getEstado())) return;
        }
        throw new ApiException(HttpStatus.CONFLICT,
                "No se puede " + accion + " una orden en estado " + orden.getEstado());
    }
}
