package pe.sodimac.mermas.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "evidencia_fotografica")
@Getter @Setter @NoArgsConstructor
public class EvidenciaFotografica {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_evidencia")
    private Integer id;

    @OneToOne(optional = false)
    @JoinColumn(name = "id_reporte", unique = true)
    private ReporteMerma reporte;

    /** Nombre del archivo dentro de ./uploads/evidencias */
    @Column(name = "ruta_archivo", nullable = false, length = 255)
    private String rutaArchivo;

    @Column(name = "fecha_captura", nullable = false)
    private LocalDateTime fechaCaptura;

    @PrePersist
    void antesDeGuardar() {
        if (fechaCaptura == null) fechaCaptura = LocalDateTime.now();
    }
}
