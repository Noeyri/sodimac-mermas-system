# Sodimac Mermas – Backend (Etapa 1)

Backend del **Sistema de Control de Inventarios y Gestión de Mermas** (Sodimac Perú, sede Ica).
Java 21 · Spring Boot 3.4 · Spring Data JPA · Spring Security + JWT · PostgreSQL · Flyway · Maven.

## Requisitos
- JDK 21 y Maven 3.9+
- PostgreSQL 14+ en `localhost:5432`

## Puesta en marcha
```bash
# 1) Crear la base de datos vacía (Flyway crea las tablas y los datos de prueba)
psql -U postgres -c "CREATE DATABASE sodimac_mermas;"

# 2) (opcional) configura tus credenciales si difieren de postgres/admin
# export DB_USER=tu_usuario
# export DB_PASSWORD=tu_clave

# 3) Ejecutar
mvn spring-boot:run
```
API en `http://localhost:8080`. CORS habilitado para `http://localhost:5173` (frontend de la Etapa 2).
Las fotos se guardan en `./uploads/evidencias` y se sirven en `/uploads/evidencias/<archivo>`.

## Usuarios de prueba (clave `123456`)
| Usuario | Rol |
|---|---|
| `operario1` | OPERARIO |
| `jefe1` | JEFE_ALMACEN |
| `admin1` | ADMINISTRADOR |

Tras 3 intentos fallidos de login la cuenta se bloquea 15 minutos (HTTP 423).

## Datos semilla
- 8 productos `SKU-1001` … `SKU-1008`; `SKU-1002`, `SKU-1004`, `SKU-1007` y `SKU-1008` están cerca del mínimo.
- Reporte #1 pendiente con **22 h** de antigüedad (`nivelUrgencia = PROXIMO_A_VENCER`). Al aprobarlo, `SKU-1002` baja de 62 a 58 (mínimo 60) y se genera la alerta + orden de reabastecimiento (CU-09).
- Reporte #2 pendiente reciente y reporte #3 ya `Ajustado` con su movimiento de Kardex.

## Endpoints
| Método y ruta | Rol | CU |
|---|---|---|
| `POST /api/auth/login` | público | CU-01 |
| `GET /api/auth/me` | autenticado | CU-01 |
| `GET /api/productos/sku/{sku}` · `GET /api/productos` | cualquiera | CU-03 |
| `GET /api/catalogos/ubicaciones` · `/motivos` | cualquiera | CU-02 |
| `POST /api/mermas` (multipart: `sku, idUbicacion, idMotivo, cantidad, observaciones?, foto`) | OPERARIO | CU-02/03/04 |
| `GET /api/mermas/mis-reportes` | OPERARIO | CU-02 |
| `GET /api/mermas/{id}` | cualquiera (operario: solo los suyos) | CU-05 |
| `GET /api/mermas/pendientes` | JEFE_ALMACEN | CU-05 |
| `GET /api/mermas/pendientes-ajuste` | JEFE_ALMACEN | CU-08 (2a) |
| `PUT /api/mermas/{id}/aprobar` | JEFE_ALMACEN | CU-06/08/09 |
| `PUT /api/mermas/{id}/rechazar` `{ "motivo": "..." }` | JEFE_ALMACEN | CU-07 |
| `GET /api/kardex?sku=` | JEFE_ALMACEN, ADMINISTRADOR | CU-08 |
| `GET /api/reposicion/alertas` · `/ordenes` | ADMINISTRADOR | CU-09 |
| `PUT /api/reposicion/ordenes/{id}/confirmar` `{ "cantidad": 120 }` (cuerpo opcional) | ADMINISTRADOR | CU-09 |
| `PUT /api/reposicion/ordenes/{id}/enviar` | ADMINISTRADOR | CU-09 |
| `PUT /api/reposicion/ordenes/{id}/descartar` | ADMINISTRADOR | CU-09 (4b) |
| `GET /api/reportes/mermas` · `/resumen-causas` · `/mermas/csv` (`desde, hasta, idMotivo, idUbicacion, sku`) | JEFE_ALMACEN, ADMINISTRADOR | CU-10 |

Errores: JSON `{ timestamp, status, error, mensaje, campos }`.

## Prueba rápida con curl
```bash
# Login del jefe
TOKEN=$(curl -s -X POST localhost:8080/api/auth/login -H 'Content-Type: application/json' \
  -d '{"username":"jefe1","password":"123456"}' | sed 's/.*"token":"\([^"]*\)".*/\1/')

# CU-05: pendientes por antigüedad
curl -s localhost:8080/api/mermas/pendientes -H "Authorization: Bearer $TOKEN"

# CU-06 + CU-08 + CU-09: aprobar el reporte 1 (SKU-1002 queda bajo el mínimo)
curl -s -X PUT localhost:8080/api/mermas/1/aprobar -H "Authorization: Bearer $TOKEN"

# Registrar una merma como operario (foto obligatoria)
OP=$(curl -s -X POST localhost:8080/api/auth/login -H 'Content-Type: application/json' \
  -d '{"username":"operario1","password":"123456"}' | sed 's/.*"token":"\([^"]*\)".*/\1/')
curl -s -X POST localhost:8080/api/mermas -H "Authorization: Bearer $OP" \
  -F sku=SKU-1001 -F idUbicacion=1 -F idMotivo=1 -F cantidad=2 -F observaciones="Bolsa rota" -F foto=@foto.jpg
```

## Estructura (Capas + MVC + DAO)
```
entity/      Entidades JPA (11 tablas)           repository/  DAO (Spring Data JPA)
dto/         Records de request/response         service/     ServicioAuth, ServicioMermas, ServicioKardex,
mapper/      Entidad -> DTO                                   ServicioReposicion, ServicioReportes, AlmacenEvidencias
security/    JWT, SecurityTokenFilter            controller/  Controladores REST + GlobalExceptionHandler
port/        PortProveedor (envío simulado)      config/      SecurityConfig, WebConfig
```

## Decisiones a tener en cuenta
- **Bloqueo de login**: la tabla `usuario` del modelo físico no tiene columnas de intentos, así que el contador vive en memoria (se reinicia al reiniciar el servidor).
- **Fotos**: `GET /uploads/evidencias/**` es público (las etiquetas `<img>` no envían el JWT); los nombres son UUID. La BD guarda solo el nombre del archivo en `ruta_archivo`.
- **Aprobar baja** es una sola transacción (estado, stock, Kardex, reporte `Ajustado`). Si falla, se revierte y el reporte queda en `Pendiente de ajuste`; se reintenta con el mismo `PUT /aprobar`.
- **CU-09**: si ya existe una orden `Pendiente` o `Confirmada` del producto no se duplica la alerta/orden. Cantidad sugerida = `2 × stock_mínimo − stock_actual`.
- Los RUC de los proveedores semilla son ilustrativos.
