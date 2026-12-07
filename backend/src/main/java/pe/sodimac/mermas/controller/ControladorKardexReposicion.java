package pe.sodimac.mermas.controller;

import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import pe.sodimac.mermas.dto.AlertaReposicionDTO;
import pe.sodimac.mermas.dto.ConfirmarOrdenRequestDTO;
import pe.sodimac.mermas.dto.MovimientoKardexDTO;
import pe.sodimac.mermas.dto.OrdenReabastecimientoDTO;
import pe.sodimac.mermas.service.ServicioKardex;
import pe.sodimac.mermas.service.ServicioReposicion;

import java.util.List;

/** Consulta del Kardex (CU-08) y gestión de alertas y órdenes de reabastecimiento (CU-09). */
@RestController
@RequestMapping("/api")
public class ControladorKardexReposicion {

    private final ServicioKardex servicioKardex;
    private final ServicioReposicion servicioReposicion;

    public ControladorKardexReposicion(ServicioKardex servicioKardex, ServicioReposicion servicioReposicion) {
        this.servicioKardex = servicioKardex;
        this.servicioReposicion = servicioReposicion;
    }

    @GetMapping("/kardex")
    @PreAuthorize("hasAnyRole('JEFE_ALMACEN','ADMINISTRADOR')")
    public List<MovimientoKardexDTO> kardex(@RequestParam(required = false) String sku) {
        return servicioKardex.listarMovimientos(sku);
    }

    @GetMapping("/reposicion/alertas")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public List<AlertaReposicionDTO> alertas() {
        return servicioReposicion.listarAlertas();
    }

    @GetMapping("/reposicion/ordenes")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public List<OrdenReabastecimientoDTO> ordenes() {
        return servicioReposicion.listarOrdenes();
    }

    /** Confirma la orden; el cuerpo es opcional (cantidad modificada u observación). */
    @PutMapping("/reposicion/ordenes/{id}/confirmar")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public OrdenReabastecimientoDTO confirmar(@PathVariable Integer id,
                                              @Valid @RequestBody(required = false) ConfirmarOrdenRequestDTO dto,
                                              Authentication auth) {
        return servicioReposicion.confirmar(id, dto, auth.getName());
    }

    /** Simula el envío al proveedor (PortProveedor) y deja la orden en estado Enviada con fecha_envio. */
    @PutMapping("/reposicion/ordenes/{id}/enviar")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public OrdenReabastecimientoDTO enviar(@PathVariable Integer id) {
        return servicioReposicion.enviar(id);
    }

    @PutMapping("/reposicion/ordenes/{id}/descartar")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public OrdenReabastecimientoDTO descartar(@PathVariable Integer id) {
        return servicioReposicion.descartar(id);
    }
}
