package pe.sodimac.mermas.controller;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import pe.sodimac.mermas.dto.*;
import pe.sodimac.mermas.service.ServicioMermas;

import java.util.List;

/** CU-02, CU-03, CU-04: registro de mermas desde el celular/PDA, y catálogos de apoyo. */
@RestController
@RequestMapping("/api")
public class ControladorRegistroMerma {

    private static final String CUALQUIER_ROL = "hasAnyRole('OPERARIO','JEFE_ALMACEN','ADMINISTRADOR')";

    private final ServicioMermas servicioMermas;

    public ControladorRegistroMerma(ServicioMermas servicioMermas) {
        this.servicioMermas = servicioMermas;
    }

    // ----- CU-03: escaneo / búsqueda del SKU -----
    @GetMapping("/productos/sku/{sku}")
    @PreAuthorize(CUALQUIER_ROL)
    public ProductoDTO buscarPorSku(@PathVariable String sku) {
        return servicioMermas.buscarPorSku(sku);
    }

    @GetMapping("/productos")
    @PreAuthorize(CUALQUIER_ROL)
    public List<ProductoDTO> productos() {
        return servicioMermas.listarProductos();
    }

    // ----- Catálogos -----
    @GetMapping("/catalogos/ubicaciones")
    @PreAuthorize(CUALQUIER_ROL)
    public List<CatalogoItemDTO> ubicaciones() {
        return servicioMermas.listarUbicaciones();
    }

    @GetMapping("/catalogos/motivos")
    @PreAuthorize(CUALQUIER_ROL)
    public List<CatalogoItemDTO> motivos() {
        return servicioMermas.listarMotivos();
    }

    // ----- CU-02 + CU-04: multipart/form-data con foto obligatoria -----
    @PostMapping(value = "/mermas", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('OPERARIO')")
    public ResponseEntity<ReporteMermaResponseDTO> registrar(
            @Valid @ModelAttribute ReporteMermaRequestDTO dto,
            @RequestPart(value = "foto", required = false) MultipartFile foto,
            Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(servicioMermas.registrarMerma(dto, foto, auth.getName()));
    }

    @GetMapping("/mermas/mis-reportes")
    @PreAuthorize("hasRole('OPERARIO')")
    public List<ReporteMermaDetalleDTO> misReportes(Authentication auth) {
        return servicioMermas.listarMisReportes(auth.getName());
    }

    @GetMapping("/mermas/{id}")
    @PreAuthorize(CUALQUIER_ROL)
    public ReporteMermaDetalleDTO detalle(@PathVariable Integer id, Authentication auth) {
        boolean esOperario = auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_OPERARIO"));
        return servicioMermas.obtener(id, auth.getName(), esOperario);
    }
}
