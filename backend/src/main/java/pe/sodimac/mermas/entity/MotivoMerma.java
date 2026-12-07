package pe.sodimac.mermas.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "motivo_merma")
@Getter @Setter @NoArgsConstructor
public class MotivoMerma {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_motivo")
    private Integer id;

    @Column(name = "descripcion", nullable = false, unique = true, length = 100)
    private String descripcion;

    @Column(name = "activo", nullable = false)
    private Boolean activo = true;
}
