package pe.sodimac.mermas.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import pe.sodimac.mermas.common.ApiException;
import pe.sodimac.mermas.common.Estados;
import pe.sodimac.mermas.dto.*;
import pe.sodimac.mermas.entity.*;
import pe.sodimac.mermas.mapper.MapeadorDTO;
import pe.sodimac.mermas.repository.*;

import java.time.LocalDateTime;
import java.util.List;

/** CU-02, CU-03, CU-04 (registro de mermas) y CU-05 (consulta de pendientes). */
@Service
public class ServicioMermas {

    private final ReporteMermaRepository reporteRepo;
    private final ProductoRepository productoRepo;
    private final UbicacionAlmacenRepository ubicacionRepo;
    private final MotivoMermaRepository motivoRepo;
    private final UsuarioRepository usuarioRepo;
    private final EvidenciaFotograficaRepository evidenciaRepo;
    private final AlmacenEvidencias almacen;
    private final MapeadorDTO mapeador;

    public ServicioMermas(ReporteMermaRepository reporteRepo, ProductoRepository productoRepo,
                          UbicacionAlmacenRepository ubicacionRepo, MotivoMermaRepository motivoRepo,
                          UsuarioRepository usuarioRepo, EvidenciaFotograficaRepository evidenciaRepo,
                          AlmacenEvidencias almacen, MapeadorDTO mapeador) {
        this.reporteRepo = reporteRepo;
        this.productoRepo = productoRepo;
        this.ubicacionRepo = ubicacionRepo;
        this.motivoRepo = motivoRepo;
        this.usuarioRepo = usuarioRepo;
        this.evidenciaRepo = evidenciaRepo;
        this.almacen = almacen;
        this.mapeador = mapeador;
    }

    // ---------------- CU-03: escanear SKU ----------------
    @Transactional(readOnly = true)
    public ProductoDTO buscarPorSku(String sku) {
        Producto p = productoRepo.findBySku(sku.trim())
                .filter(x -> Boolean.TRUE.equals(x.getActivo()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "SKU no registrado: " + sku.trim()));
        return mapeador.aProducto(p);
    }

    // ---------------- Catálogos ----------------
    @Transactional(readOnly = true)
    public List<ProductoDTO> listarProductos() {
        return productoRepo.findByActivoTrueOrderBySkuAsc().stream().map(mapeador::aProducto).toList();
    }

    @Transactional(readOnly = true)
    public List<CatalogoItemDTO> listarUbicaciones() {
        return ubicacionRepo.findAllByOrderByCodigoAsc().stream().map(mapeador::aUbicacion).toList();
    }

    @Transactional(readOnly = true)
    public List<CatalogoItemDTO> listarMotivos() {
        return motivoRepo.findByActivoTrueOrderByDescripcionAsc().stream().map(mapeador::aMotivo).toList();
    }

    // ---------------- CU-02 + CU-04: registrar merma con foto obligatoria ----------------
    @Transactional
    public ReporteMermaResponseDTO registrarMerma(ReporteMermaRequestDTO dto, MultipartFile foto, String username) {
        if (foto == null || foto.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Debe adjuntar la foto del producto dañado");
        }
        Producto producto = productoRepo.findBySku(dto.sku().trim())
                .filter(p -> Boolean.TRUE.equals(p.getActivo()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "SKU no registrado"));
        if (dto.cantidad() > producto.getStockActual()) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "La cantidad supera el stock registrado (" + producto.getStockActual() + " unidades)");
        }
        UbicacionAlmacen ubicacion = ubicacionRepo.findById(dto.idUbicacion())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "La ubicación indicada no existe"));
        MotivoMerma motivo = motivoRepo.findById(dto.idMotivo())
                .filter(m -> Boolean.TRUE.equals(m.getActivo()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "El motivo indicado no existe"));
        Usuario operario = usuarioRepo.findByUsername(username)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Usuario no encontrado"));

        String archivo = almacen.guardar(foto);   // valida el tipo de imagen
        try {
            ReporteMerma reporte = new ReporteMerma();
            reporte.setProducto(producto);
            reporte.setUbicacion(ubicacion);
            reporte.setMotivo(motivo);
            reporte.setUsuarioRegistra(operario);
            reporte.setCantidad(dto.cantidad());
            reporte.setEstado(Estados.PENDIENTE_VALIDACION);
            reporte.setFechaRegistro(LocalDateTime.now());
            reporte.setObservaciones(dto.observaciones() == null || dto.observaciones().isBlank()
                    ? null : dto.observaciones().trim());
            ReporteMerma guardado = reporteRepo.save(reporte);

            EvidenciaFotografica evidencia = new EvidenciaFotografica();
            evidencia.setReporte(guardado);
            evidencia.setRutaArchivo(archivo);
            evidencia.setFechaCaptura(LocalDateTime.now());
            evidenciaRepo.save(evidencia);

            return new ReporteMermaResponseDTO(guardado.getId(), guardado.getEstado());
        } catch (RuntimeException e) {
            almacen.eliminar(archivo);
            throw e;
        }
    }

    // ---------------- Consultas ----------------
    /** CU-05: reportes pendientes de validación, de más antiguo a más reciente. */
    @Transactional(readOnly = true)
    public List<ReporteMermaDetalleDTO> listarPendientes() {
        return listarPorEstado(Estados.PENDIENTE_VALIDACION);
    }

    /** Reportes cuyo ajuste de Kardex falló y deben reintentarse (CU-08, flujo 2a). */
    @Transactional(readOnly = true)
    public List<ReporteMermaDetalleDTO> listarPendientesDeAjuste() {
        return listarPorEstado(Estados.PENDIENTE_AJUSTE);
    }

    private List<ReporteMermaDetalleDTO> listarPorEstado(String estado) {
        return reporteRepo.findByEstadoOrderByFechaRegistroAsc(estado).stream().map(mapeador::aReporte).toList();
    }

    @Transactional(readOnly = true)
    public List<ReporteMermaDetalleDTO> listarMisReportes(String username) {
        return reporteRepo.findByUsuarioRegistraUsernameOrderByFechaRegistroDesc(username)
                .stream().map(mapeador::aReporte).toList();
    }

    /** Un operario solo puede ver sus propios reportes; la jefatura y administración ven todos. */
    @Transactional(readOnly = true)
    public ReporteMermaDetalleDTO obtener(Integer id, String username, boolean esOperario) {
        ReporteMerma r = reporteRepo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Reporte de merma no encontrado"));
        if (esOperario && !r.getUsuarioRegistra().getUsername().equals(username)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "No puede consultar reportes de otros operarios");
        }
        return mapeador.aReporte(r);
    }
}
