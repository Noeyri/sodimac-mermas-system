# Sodimac Ica · Control de mermas

Frontend responsive para el Sistema de Control de Inventarios y Gestión de Mermas. La interfaz cambia entre operación táctil PDA y gestión web, y consume los contratos REST implementados en `backend/`.

## Requisitos

- Node.js 20.19+ o 22.12+ (Node.js 24 recomendado)
- npm
- Backend disponible en `http://localhost:8080/api`

## Ejecutar localmente

Consulta el [README global](../README.md) para crear la base de datos e iniciar el backend y frontend desde la raíz del proyecto. La API predeterminada del frontend es `http://localhost:8080/api`.

## Validación

```powershell
npm test
npm run build
```

## Cuentas de prueba

Las cuentas las crea la migración `V2__seed_data.sql`. La contraseña de las tres es `123456`:

| Usuario | Rol |
|---|---|
| `operario1` | `OPERARIO` |
| `jefe1` | `JEFE_ALMACEN` |
| `admin1` | `ADMINISTRADOR` |

El backend aplica el bloqueo temporal después de tres intentos fallidos y responde HTTP 423. El formulario informa los intentos restantes y bloquea el botón al alcanzar el límite.

## Funcionalidad conectada

- Operario: catálogo de productos y ubicaciones, registro multipart con parte `foto`, y consulta de `/api/mermas/mis-reportes`.
- Jefatura: bandeja de pendientes y ajustes, detalle con evidencia, aprobación y rechazo con `motivo` obligatorio.
- Administración: movimientos de `/api/kardex`, alertas y órdenes; confirmar cantidades y observaciones, enviar al proveedor o descartar.
- Jefatura y administración: filtros de reportes, resumen por motivo, CSV autenticado e impresión.
- El cliente en `src/services/api.ts` adjunta JWT, resuelve URLs de fotos y notifica respuestas 401/403.

El endpoint de alertas de reposición está restringido por el backend al rol `ADMINISTRADOR`; por eso el indicador de alertas activas en reportes no muestra un total para jefatura.
