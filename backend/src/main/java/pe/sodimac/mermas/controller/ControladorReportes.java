package pe.sodimac.mermas.controller;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import pe.sodimac.mermas.dto.ReporteMermaDetalleDTO;
import pe.sodimac.mermas.dto.ResumenCausaDTO;
import pe.sodimac.mermas.service.ServicioReportes;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;

/** CU-10: reportes de mermas filtrables por fecha, motivo, ubicación y SKU, con exportación CSV. */
@RestController
@RequestMapping("/api/reportes")
@PreAuthorize("hasAnyRole('JEFE_ALMACEN','ADMINISTRADOR')")
public class ControladorReportes {

    private final ServicioReportes servicioReportes;

    public ControladorReportes(ServicioReportes servicioReportes) {
        this.servicioReportes = servicioReportes;
    }

    @GetMapping("/mermas")
    public List<ReporteMermaDetalleDTO> mermas(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
            @RequestParam(required = false) Integer idMotivo,
            @RequestParam(required = false) Integer idUbicacion,
            @RequestParam(required = false) String sku) {
        return servicioReportes.consultar(desde, hasta, idMotivo, idUbicacion, sku);
    }

    @GetMapping("/resumen-causas")
    public List<ResumenCausaDTO> resumenCausas(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
            @RequestParam(required = false) Integer idMotivo,
            @RequestParam(required = false) Integer idUbicacion,
            @RequestParam(required = false) String sku) {
        return servicioReportes.resumenPorCausa(desde, hasta, idMotivo, idUbicacion, sku);
    }

    @GetMapping("/mermas/csv")
    public ResponseEntity<byte[]> csv(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
            @RequestParam(required = false) Integer idMotivo,
            @RequestParam(required = false) Integer idUbicacion,
            @RequestParam(required = false) String sku) {
        byte[] contenido = servicioReportes.exportarCsv(desde, hasta, idMotivo, idUbicacion, sku);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename("reporte-mermas.csv", StandardCharsets.UTF_8).build().toString())
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(contenido);
    }
}
