package pe.sodimac.mermas.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import pe.sodimac.mermas.common.Estados;

import java.time.LocalDateTime;

@Entity
@Table(name = "orden_reabastecimiento")
@Getter @Setter @NoArgsConstructor
public class OrdenReabastecimiento {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_orden")
    private Integer id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "id_proveedor")
    private Proveedor proveedor;

    @ManyToOne(optional = false)
    @JoinColumn(name = "id_producto")
    private Producto producto;

    @ManyToOne
    @JoinColumn(name = "id_alerta")
    private AlertaReposicion alerta;

    @Column(name = "cantidad_sugerida", nullable = false)
    private Integer cantidadSugerida;

    @Column(name = "cantidad_confirmada")
    private Integer cantidadConfirmada;

    @Column(name = "fecha_generacion", nullable = false)
    private LocalDateTime fechaGeneracion;

    @Column(name = "fecha_envio")
    private LocalDateTime fechaEnvio;

    @Column(name = "estado", nullable = false, length = 20)
    private String estado = Estados.ORDEN_PENDIENTE;

    @ManyToOne
    @JoinColumn(name = "id_usuario_confirma")
    private Usuario usuarioConfirma;

    @Column(name = "observacion", length = 255)
    private String observacion;

    @PrePersist
    void antesDeGuardar() {
        if (fechaGeneracion == null) fechaGeneracion = LocalDateTime.now();
    }
}
