package pe.sodimac.mermas.controller;

import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import pe.sodimac.mermas.dto.AjusteResultadoDTO;
import pe.sodimac.mermas.dto.RechazoRequestDTO;
import pe.sodimac.mermas.dto.ReporteMermaDetalleDTO;
import pe.sodimac.mermas.service.ServicioKardex;
import pe.sodimac.mermas.service.ServicioMermas;

import java.util.List;

/** CU-05, CU-06, CU-07 (y CU-08 al aprobar): solo el rol Jefe de Almacén valida bajas. */
@RestController
@RequestMapping("/api/mermas")
@PreAuthorize("hasRole('JEFE_ALMACEN')")
public class ControladorValidacion {

    private final ServicioMermas servicioMermas;
    private final ServicioKardex servicioKardex;

    public ControladorValidacion(ServicioMermas servicioMermas, ServicioKardex servicioKardex) {
        this.servicioMermas = servicioMermas;
        this.servicioKardex = servicioKardex;
    }

    /** CU-05: pendientes ordenados por antigüedad (con nivelUrgencia para resaltar los próximos a 24 h). */
    @GetMapping("/pendientes")
    public List<ReporteMermaDetalleDTO> pendientes() {
        return servicioMermas.listarPendientes();
    }

    /** Reportes cuyo ajuste de Kardex falló; se reintentan con PUT /{id}/aprobar. */
    @GetMapping("/pendientes-ajuste")
    public List<ReporteMermaDetalleDTO> pendientesDeAjuste() {
        return servicioMermas.listarPendientesDeAjuste();
    }

    /** CU-06 + CU-08 + CU-09 en una sola transacción. También reintenta un "Pendiente de ajuste". */
    @PutMapping("/{id}/aprobar")
    public AjusteResultadoDTO aprobar(@PathVariable Integer id, Authentication auth) {
        return servicioKardex.aprobarBaja(id, auth.getName());
    }

    /** CU-07: rechazo con motivo obligatorio. */
    @PutMapping("/{id}/rechazar")
    public ReporteMermaDetalleDTO rechazar(@PathVariable Integer id,
                                           @Valid @RequestBody RechazoRequestDTO dto, Authentication auth) {
        return servicioKardex.rechazarBaja(id, dto.motivo(), auth.getName());
    }
}
