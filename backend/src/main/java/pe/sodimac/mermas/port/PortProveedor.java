package pe.sodimac.mermas.port;

import pe.sodimac.mermas.entity.OrdenReabastecimiento;

/**
 * Puerto de salida hacia el Sistema del Proveedor (sección 3.8.2 / 3.8.4).
 * En producción se implementaría con SMTP/TLS o una API HTTPS; aquí se simula.
 */
public interface PortProveedor {
    void enviar(OrdenReabastecimiento orden);
}
