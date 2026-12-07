-- =====================================================================
-- V1: Modelo físico (sección 3.6) - 11 tablas
-- Sistema de Control de Inventarios y Gestión de Mermas - Sodimac Ica
-- =====================================================================

CREATE TABLE rol (
    id_rol INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre_rol VARCHAR(50) NOT NULL UNIQUE,
    descripcion VARCHAR(255)
);

CREATE TABLE proveedor (
    id_proveedor INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    razon_social VARCHAR(150) NOT NULL,
    ruc VARCHAR(11) NOT NULL UNIQUE,
    contacto VARCHAR(100),
    telefono VARCHAR(20),
    email VARCHAR(100),
    direccion VARCHAR(255),
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE usuario (
    id_usuario INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100),
    email VARCHAR(100),
    estado VARCHAR(20) NOT NULL DEFAULT 'ACTIVO',
    id_rol INT NOT NULL,
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_rol) REFERENCES rol(id_rol)
);

CREATE TABLE producto (
    id_producto INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sku VARCHAR(50) NOT NULL UNIQUE,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT,
    stock_actual INT NOT NULL DEFAULT 0,
    stock_minimo INT NOT NULL DEFAULT 0,
    id_proveedor INT,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_proveedor) REFERENCES proveedor(id_proveedor)
);

CREATE TABLE ubicacion_almacen (
    id_ubicacion INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo VARCHAR(30) NOT NULL UNIQUE,
    descripcion VARCHAR(100),
    zona VARCHAR(50)
);

CREATE TABLE motivo_merma (
    id_motivo INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    descripcion VARCHAR(100) NOT NULL UNIQUE,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE reporte_merma (
    id_reporte INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_producto INT NOT NULL,
    id_ubicacion INT NOT NULL,
    id_motivo INT NOT NULL,
    id_usuario_registra INT NOT NULL,
    cantidad INT NOT NULL,
    fecha_registro TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    estado VARCHAR(30) NOT NULL DEFAULT 'Pendiente de validacion',
    id_usuario_valida INT,
    fecha_validacion TIMESTAMP,
    motivo_rechazo VARCHAR(255),
    observaciones VARCHAR(255),
    FOREIGN KEY (id_producto) REFERENCES producto(id_producto),
    FOREIGN KEY (id_ubicacion) REFERENCES ubicacion_almacen(id_ubicacion),
    FOREIGN KEY (id_motivo) REFERENCES motivo_merma(id_motivo),
    FOREIGN KEY (id_usuario_registra) REFERENCES usuario(id_usuario),
    FOREIGN KEY (id_usuario_valida) REFERENCES usuario(id_usuario)
);

CREATE TABLE evidencia_fotografica (
    id_evidencia INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_reporte INT NOT NULL UNIQUE,
    ruta_archivo VARCHAR(255) NOT NULL,
    fecha_captura TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_reporte) REFERENCES reporte_merma(id_reporte) ON DELETE CASCADE
);

CREATE TABLE movimiento_kardex (
    id_movimiento INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_producto INT NOT NULL,
    id_reporte INT UNIQUE,
    tipo_movimiento VARCHAR(30) NOT NULL DEFAULT 'SALIDA_MERMA',
    cantidad INT NOT NULL,
    stock_anterior INT NOT NULL,
    stock_nuevo INT NOT NULL,
    fecha_movimiento TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id_usuario INT,
    observacion VARCHAR(255),
    FOREIGN KEY (id_producto) REFERENCES producto(id_producto),
    FOREIGN KEY (id_reporte) REFERENCES reporte_merma(id_reporte),
    FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
);

CREATE TABLE alerta_reposicion (
    id_alerta INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_producto INT NOT NULL,
    id_movimiento INT,
    fecha_generacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    estado VARCHAR(20) NOT NULL DEFAULT 'Pendiente',
    mensaje VARCHAR(255),
    stock_al_momento INT NOT NULL,
    FOREIGN KEY (id_producto) REFERENCES producto(id_producto),
    FOREIGN KEY (id_movimiento) REFERENCES movimiento_kardex(id_movimiento)
);

CREATE TABLE orden_reabastecimiento (
    id_orden INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_proveedor INT NOT NULL,
    id_producto INT NOT NULL,
    id_alerta INT,
    cantidad_sugerida INT NOT NULL,
    cantidad_confirmada INT,
    fecha_generacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_envio TIMESTAMP,
    estado VARCHAR(20) NOT NULL DEFAULT 'Pendiente',
    id_usuario_confirma INT,
    observacion VARCHAR(255),
    FOREIGN KEY (id_proveedor) REFERENCES proveedor(id_proveedor),
    FOREIGN KEY (id_producto) REFERENCES producto(id_producto),
    FOREIGN KEY (id_alerta) REFERENCES alerta_reposicion(id_alerta),
    FOREIGN KEY (id_usuario_confirma) REFERENCES usuario(id_usuario)
);
