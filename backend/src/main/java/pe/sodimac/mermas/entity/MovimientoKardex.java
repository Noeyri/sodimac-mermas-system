package pe.sodimac.mermas.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import pe.sodimac.mermas.common.Estados;

import java.time.LocalDateTime;

@Entity
@Table(name = "movimiento_kardex")
@Getter @Setter @NoArgsConstructor
public class MovimientoKardex {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_movimiento")
    private Integer id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "id_producto")
    private Producto producto;

    @OneToOne
    @JoinColumn(name = "id_reporte", unique = true)
    private ReporteMerma reporte;

    @Column(name = "tipo_movimiento", nullable = false, length = 30)
    private String tipoMovimiento = Estados.SALIDA_MERMA;

    @Column(name = "cantidad", nullable = false)
    private Integer cantidad;

    @Column(name = "stock_anterior", nullable = false)
    private Integer stockAnterior;

    @Column(name = "stock_nuevo", nullable = false)
    private Integer stockNuevo;

    @Column(name = "fecha_movimiento", nullable = false)
    private LocalDateTime fechaMovimiento;

    @ManyToOne
    @JoinColumn(name = "id_usuario")
    private Usuario usuario;

    @Column(name = "observacion", length = 255)
    private String observacion;

    @PrePersist
    void antesDeGuardar() {
        if (fechaMovimiento == null) fechaMovimiento = LocalDateTime.now();
    }
}
