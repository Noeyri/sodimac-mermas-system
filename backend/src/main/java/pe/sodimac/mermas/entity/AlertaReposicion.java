package pe.sodimac.mermas.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import pe.sodimac.mermas.common.Estados;

import java.time.LocalDateTime;

@Entity
@Table(name = "alerta_reposicion")
@Getter @Setter @NoArgsConstructor
public class AlertaReposicion {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_alerta")
    private Integer id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "id_producto")
    private Producto producto;

    @ManyToOne
    @JoinColumn(name = "id_movimiento")
    private MovimientoKardex movimiento;

    @Column(name = "fecha_generacion", nullable = false)
    private LocalDateTime fechaGeneracion;

    @Column(name = "estado", nullable = false, length = 20)
    private String estado = Estados.ALERTA_PENDIENTE;

    @Column(name = "mensaje", length = 255)
    private String mensaje;

    @Column(name = "stock_al_momento", nullable = false)
    private Integer stockAlMomento;

    @PrePersist
    void antesDeGuardar() {
        if (fechaGeneracion == null) fechaGeneracion = LocalDateTime.now();
    }
}
