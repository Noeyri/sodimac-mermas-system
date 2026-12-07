package pe.sodimac.mermas.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import pe.sodimac.mermas.common.Estados;

import java.time.LocalDateTime;

@Entity
@Table(name = "reporte_merma")
@Getter @Setter @NoArgsConstructor
public class ReporteMerma {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_reporte")
    private Integer id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "id_producto")
    private Producto producto;

    @ManyToOne(optional = false)
    @JoinColumn(name = "id_ubicacion")
    private UbicacionAlmacen ubicacion;

    @ManyToOne(optional = false)
    @JoinColumn(name = "id_motivo")
    private MotivoMerma motivo;

    @ManyToOne(optional = false)
    @JoinColumn(name = "id_usuario_registra")
    private Usuario usuarioRegistra;

    @Column(name = "cantidad", nullable = false)
    private Integer cantidad;

    @Column(name = "fecha_registro", nullable = false)
    private LocalDateTime fechaRegistro;

    @Column(name = "estado", nullable = false, length = 30)
    private String estado = Estados.PENDIENTE_VALIDACION;

    @ManyToOne
    @JoinColumn(name = "id_usuario_valida")
    private Usuario usuarioValida;

    @Column(name = "fecha_validacion")
    private LocalDateTime fechaValidacion;

    @Column(name = "motivo_rechazo", length = 255)
    private String motivoRechazo;

    @Column(name = "observaciones", length = 255)
    private String observaciones;

    @PrePersist
    void antesDeGuardar() {
        if (fechaRegistro == null) fechaRegistro = LocalDateTime.now();
    }
}
