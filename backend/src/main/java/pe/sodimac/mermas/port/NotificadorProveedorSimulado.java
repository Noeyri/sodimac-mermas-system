package pe.sodimac.mermas.port;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import pe.sodimac.mermas.entity.OrdenReabastecimiento;

/** Simula el envío de la orden al proveedor escribiéndola en el log. */
@Component
public class NotificadorProveedorSimulado implements PortProveedor {

    private static final Logger log = LoggerFactory.getLogger(NotificadorProveedorSimulado.class);

    @Override
    public void enviar(OrdenReabastecimiento o) {
        log.info("[PortProveedor] Orden #{} enviada a {} (RUC {}): {} x {} unidades",
                o.getId(), o.getProveedor().getRazonSocial(), o.getProveedor().getRuc(),
                o.getProducto().getSku(), o.getCantidadConfirmada());
    }
}
