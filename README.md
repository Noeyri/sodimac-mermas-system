# Sistema de Control de Inventarios y Gestión de Mermas

Aplicación para el almacén de Sodimac Perú, sede Ica: API REST Spring Boot y cliente React/TypeScript.

## Requisitos

- JDK 21 y Apache Maven 3.9 o posterior.
- PostgreSQL 14 o posterior, iniciado localmente.
- Node.js 20.19+ o 22.12+ y npm.
- PowerShell en Windows; Bash en macOS/Linux.

## Preparar la base de datos

Crea la base de datos una sola vez (omite el comando si ya existe):

```sh
psql -U postgres -c "CREATE DATABASE sodimac_mermas;"
```

La configuración local usa el usuario `postgres` y la contraseña `admin` como valores predeterminados del backend. Si tus credenciales difieren, define `DB_USER` y `DB_PASSWORD` antes de iniciar el backend.

## Iniciar el sistema

Inicia PostgreSQL y, desde la raíz del repositorio, ejecuta los dos servicios en terminales separadas:

| Servicio | Windows (PowerShell) | macOS/Linux (Bash) |
|---|---|---|
| Backend | `.\scripts\start-backend.ps1` | `bash ./scripts/start-backend.sh` |
| Frontend | `.\scripts\start-frontend.ps1` | `bash ./scripts/start-frontend.sh` |

En Windows, si la política local bloquea scripts, usa `powershell -ExecutionPolicy Bypass -File .\scripts\start-backend.ps1` (y el mismo comando con `start-frontend.ps1`). El script del frontend ejecuta `npm ci` la primera vez que no existe `frontend/node_modules`.

- API: `http://localhost:8080/api`. Flyway crea el esquema y carga datos de prueba al iniciar.
- Interfaz: `http://localhost:5173`.
- Evidencias: `GET http://localhost:8080/uploads/evidencias/<archivo>`; estas imágenes son públicas para que `<img>` pueda cargarlas sin enviar JWT.
- Variables opcionales: `DB_USER`, `DB_PASSWORD`, `JWT_SECRET`. Cambia `JWT_SECRET` fuera de desarrollo.

## Cuentas de prueba

Contraseña de las cuentas semilla: `123456`.

| Usuario | Rol de API |
|---|---|
| `operario1` | `OPERARIO` |
| `jefe1` | `JEFE_ALMACEN` |
| `admin1` | `ADMINISTRADOR` |

## Contrato REST que consume React

Todas las rutas API están bajo `/api`; las rutas de imágenes estáticas usan `/uploads/evidencias/**`. El cliente envía `Authorization: Bearer <token>` salvo en `POST /auth/login`. Las propiedades JSON usan `camelCase`, igual que los records Java y las interfaces en `frontend/src/types.ts`.

| Método y ruta | Rol | Petición / respuesta principal |
|---|---|---|
| `POST /auth/login` | Público | `LoginRequest { username, password }` → `LoginResponse { token, tipo, username, nombre, rol, expiraEnMinutos }` |
| `GET /auth/me` | Autenticado | → usuario `{ id, username, nombre, rol }` |
| `GET /productos`, `GET /productos/sku/{sku}` | Los tres roles | → productos `{ id, sku, nombre, descripcion, stockActual, stockMinimo, proveedor }` |
| `GET /catalogos/ubicaciones`, `GET /catalogos/motivos` | Los tres roles | → `{ id, codigo, descripcion, zona }` (`codigo`/`zona` pueden ser `null`) |
| `POST /mermas` | `OPERARIO` | `multipart/form-data`: `sku`, `idUbicacion`, `idMotivo`, `cantidad`, `observaciones` opcional y `foto` obligatoria → HTTP 201 `{ idReporte, estado }` |
| `GET /mermas/mis-reportes` | `OPERARIO` | → lista de detalles de merma |
| `GET /mermas/{id}` | Los tres roles | → detalle; el operario solo puede consultar sus propios reportes |
| `GET /mermas/pendientes`, `GET /mermas/pendientes-ajuste` | `JEFE_ALMACEN` | → lista de detalles de merma |
| `PUT /mermas/{id}/aprobar` | `JEFE_ALMACEN` | Sin cuerpo → `{ reporte, stockAnterior, stockNuevo, alertaGenerada, idAlerta, idOrden, mensaje }` |
| `PUT /mermas/{id}/rechazar` | `JEFE_ALMACEN` | `{ motivo }` → detalle actualizado |
| `GET /kardex?sku=` | `JEFE_ALMACEN`, `ADMINISTRADOR` | → movimientos de Kardex |
| `GET /reposicion/alertas`, `GET /reposicion/ordenes` | `ADMINISTRADOR` | → alertas y órdenes |
| `PUT /reposicion/ordenes/{id}/confirmar` | `ADMINISTRADOR` | `{ cantidad?, observacion? }` (cuerpo opcional) → orden |
| `PUT /reposicion/ordenes/{id}/enviar`, `PUT /reposicion/ordenes/{id}/descartar` | `ADMINISTRADOR` | Sin cuerpo → orden actualizada |
| `GET /reportes/mermas`, `GET /reportes/resumen-causas`, `GET /reportes/mermas/csv` | `JEFE_ALMACEN`, `ADMINISTRADOR` | Filtros opcionales: `desde`, `hasta` (ISO `yyyy-MM-dd`), `idMotivo`, `idUbicacion`, `sku`; CSV como descarga |

Los detalles de reporte incluyen `id`, `idProducto`, `sku`, `producto`, `stockActual`, `cantidad`, `motivo`, `ubicacion`, `operario`, `estado`, `fechaRegistro`, `antiguedadHoras`, `nivelUrgencia`, `fotoUrl`, `observaciones`, `validadoPor`, `fechaValidacion` y `motivoRechazo`. Los valores ausentes se serializan como `null`. Los errores API usan `{ timestamp, status, error, mensaje, campos }`.

## Validar compilación y pruebas

Desde la raíz del repositorio:

```sh
mvn -f backend/pom.xml test
npm --prefix frontend test
npm --prefix frontend run build
```

`npm test` ejecuta Vitest y `npm run build` incluye el chequeo TypeScript (`tsc -b`) y el build Vite. El build y las pruebas no sustituyen la comprobación de PostgreSQL, autorización ni los flujos manuales de aceptación.

## 3.9 Validación del sistema frente a RF y RNF

El repositorio no incluye el texto íntegro ni umbrales de la especificación de requisitos. Esta matriz enlaza los identificadores solicitados con capacidades verificables en la implementación; conserva los títulos y umbrales aprobados en la especificación formal al presentar resultados.

### Requisitos funcionales

| ID | Escenario de aceptación | Evidencia esperada |
|---|---|---|
| RF-01 | Iniciar sesión como `operario1`, seleccionar un SKU, ubicación y motivo, indicar cantidad y adjuntar imagen; enviar el reporte. | `POST /api/mermas` responde `201` con `idReporte` y `estado`; el nuevo registro aparece en `GET /api/mermas/mis-reportes`. El campo de archivo es `foto`. |
| RF-02 | Iniciar sesión como `jefe1`, abrir un reporte pendiente y aprobarlo o rechazarlo con motivo. | Las rutas `GET /api/mermas/pendientes`, `PUT /api/mermas/{id}/aprobar` y `PUT /api/mermas/{id}/rechazar` responden según rol; revisar el estado devuelto y el motivo obligatorio de rechazo. |
| RF-03 | Consultar un SKU y revisar el Kardex antes y después de aprobar una baja. | El stock disminuye exactamente por la cantidad aprobada y se registra el movimiento asociado al reporte; `GET /api/kardex?sku=...` refleja el cambio. |
| RF-04 | Iniciar sesión como `admin1`; consultar alertas y órdenes, confirmar, enviar o descartar una orden según su estado. | `GET /api/reposicion/alertas`, `GET /api/reposicion/ordenes` y sus tres rutas `PUT` devuelven datos coherentes con cada transición. |
| RF-05 | Filtrar reportes por fechas, motivo, ubicación y SKU; exportar con los mismos filtros. | `GET /api/reportes/mermas` y `/resumen-causas` muestran resultados filtrados y `/mermas/csv` descarga el CSV correspondiente. |

### Requisitos no funcionales

| ID | Verificación operativa | Evidencia |
|---|---|---|
| RNF-01 | Arranque reproducible del backend y frontend desde PowerShell y Bash, con las versiones requeridas y PostgreSQL activo. | Los scripts `scripts/start-*.ps1` y `scripts/start-*.sh` levantan los servicios; API en puerto 8080 e interfaz en 5173. |
| RNF-02 | Integridad y manejo de evidencia: validar una foto obligatoria dentro del límite configurado y completar la aprobación de una baja. | Las pruebas Java/TypeScript pasan; el formulario envía `foto` como multipart y la aprobación actualiza estado, stock y Kardex. No se fija un umbral de rendimiento en este repositorio. |
| RNF-03 | Verificar autenticación JWT y autorización por rol: sin token, con token válido y con un rol no autorizado. | Solicitud protegida sin token → `401`; rol no autorizado → `403`; revisar que solo `OPERARIO` registre, solo `JEFE_ALMACEN` valide y solo `ADMINISTRADOR` gestione reposición. |

Ejecuta primero las verificaciones automatizadas de compilación y pruebas anteriores. Después, con los dos servicios y PostgreSQL activos, recorre los escenarios de aceptación y registra método, ruta, rol utilizado, código HTTP y resultado. No pruebes aprobaciones sobre datos que deban conservarse: el proceso modifica el stock y el Kardex.
