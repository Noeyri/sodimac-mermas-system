package pe.sodimac.mermas.common;

/** Estados y tipos de la sección 3.2 (resumen de estados del Reporte Digital de Merma). */
public final class Estados {
    private Estados() {}

    // ReporteMerma
    public static final String PENDIENTE_VALIDACION = "Pendiente de validacion";
    public static final String APROBADO = "Aprobado";
    public static final String RECHAZADO = "Rechazado";
    public static final String AJUSTADO = "Ajustado";
    public static final String PENDIENTE_AJUSTE = "Pendiente de ajuste";

    // MovimientoKardex
    public static final String SALIDA_MERMA = "SALIDA_MERMA";

    // AlertaReposicion
    public static final String ALERTA_PENDIENTE = "Pendiente";
    public static final String ALERTA_ATENDIDA = "Atendida";
    public static final String ALERTA_DESCARTADA = "Descartada";

    // OrdenReabastecimiento
    public static final String ORDEN_PENDIENTE = "Pendiente";
    public static final String ORDEN_CONFIRMADA = "Confirmada";
    public static final String ORDEN_ENVIADA = "Enviada";
    public static final String ORDEN_DESCARTADA = "Descartada";

    // Usuario
    public static final String USUARIO_ACTIVO = "ACTIVO";

    // Regla de CU-05: resaltar reportes próximos a superar las 24 h
    public static final long HORAS_ALERTA = 20;
    public static final long HORAS_LIMITE = 24;
}
