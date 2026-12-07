package pe.sodimac.mermas.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;
import pe.sodimac.mermas.common.ApiException;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

/** Guarda las fotos de evidencia en ./uploads/evidencias (CU-04). La BD solo conserva el nombre del archivo. */
@Component
public class AlmacenEvidencias {

    private final Path directorio;

    public AlmacenEvidencias(@Value("${app.uploads.dir}") String ruta) throws IOException {
        this.directorio = Path.of(ruta).toAbsolutePath().normalize();
        Files.createDirectories(this.directorio);
    }

    public Path getDirectorio() {
        return directorio;
    }

    /** Valida que sea imagen JPG, PNG o WEBP y la guarda con un nombre UUID. Devuelve el nombre del archivo. */
    public String guardar(MultipartFile archivo) {
        String tipo = archivo.getContentType() == null ? "" : archivo.getContentType().toLowerCase();
        String extension = switch (tipo) {
            case "image/jpeg", "image/jpg" -> ".jpg";
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> throw new ApiException(HttpStatus.BAD_REQUEST,
                    "La evidencia debe ser una imagen JPG, PNG o WEBP");
        };
        String nombre = UUID.randomUUID() + extension;
        try (InputStream in = archivo.getInputStream()) {
            Files.copy(in, directorio.resolve(nombre), StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "No se pudo guardar la foto de evidencia");
        }
        return nombre;
    }

    public void eliminar(String nombre) {
        try {
            Files.deleteIfExists(directorio.resolve(nombre).normalize());
        } catch (IOException ignorada) {
            // Limpieza de mejor esfuerzo.
        }
    }
}
