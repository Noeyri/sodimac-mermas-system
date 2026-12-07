-- =====================================================================
-- V2: Datos de prueba - Sodimac Perú, sede Ica
-- Contraseña de todos los usuarios de prueba: 123456 (BCrypt)
-- Los RUC de proveedores son ilustrativos (datos de prueba).
-- =====================================================================

-- Roles
INSERT INTO rol (nombre_rol, descripcion) VALUES
 ('OPERARIO', 'Operario de Almacén: detecta y registra mermas'),
 ('JEFE_ALMACEN', 'Jefe de Almacén y Mermas: valida o rechaza bajas'),
 ('ADMINISTRADOR', 'Administrador de Logística y Contabilidad: Kardex, reposición y reportes');

-- Usuarios (clave 123456)
INSERT INTO usuario (username, password_hash, nombre, apellido, email, estado, id_rol) VALUES
 ('operario1', '$2a$10$1iNab9HUMZOWvogPJqPRyOMB5bKaI6lLvUyziDZtRT.FYlTCnfQ9O', 'Luis', 'Quispe Huamán', 'operario1@sodimac-ica.pe', 'ACTIVO', (SELECT id_rol FROM rol WHERE nombre_rol = 'OPERARIO')),
 ('jefe1', '$2a$10$1iNab9HUMZOWvogPJqPRyOMB5bKaI6lLvUyziDZtRT.FYlTCnfQ9O', 'Marta', 'Ccahuana Ríos', 'jefe1@sodimac-ica.pe', 'ACTIVO', (SELECT id_rol FROM rol WHERE nombre_rol = 'JEFE_ALMACEN')),
 ('admin1', '$2a$10$1iNab9HUMZOWvogPJqPRyOMB5bKaI6lLvUyziDZtRT.FYlTCnfQ9O', 'Carlos', 'Paredes Loayza', 'admin1@sodimac-ica.pe', 'ACTIVO', (SELECT id_rol FROM rol WHERE nombre_rol = 'ADMINISTRADOR'));

-- Proveedores
INSERT INTO proveedor (razon_social, ruc, contacto, telefono, email, direccion, activo) VALUES
 ('UNACEM S.A.A.', '20100137390', 'Área Comercial Sur', '014124600', 'pedidos@unacem.demo.pe', 'Av. Atocongo 2440, Villa María del Triunfo, Lima', TRUE),
 ('Corporación Aceros Arequipa S.A.', '20370146994', 'Ventas Retail Ica', '012133200', 'ventas@acerosarequipa.demo.pe', 'Av. Antonio Miró Quesada 425, Magdalena, Lima', TRUE),
 ('Pinturas CPPQ S.A.', '20100128056', 'Atención a Cadenas Retail', '016144600', 'retail@cppq.demo.pe', 'Av. Néstor Gambetta Km 14.5, Callao', TRUE);

-- Ubicaciones
INSERT INTO ubicacion_almacen (codigo, descripcion, zona) VALUES
 ('PAS-A01', 'Pasillo A - Cementos y morteros', 'Piso de venta'),
 ('PAS-B04', 'Pasillo B - Fierros y aceros', 'Piso de venta'),
 ('REC-01', 'Andén de recepción de mercadería', 'Recepción'),
 ('PAT-02', 'Patio de materiales pesados', 'Patio'),
 ('EXH-03', 'Exhibición de pinturas', 'Exhibición');

-- Motivos de merma
INSERT INTO motivo_merma (descripcion, activo) VALUES
 ('Transporte', TRUE),
 ('Exhibición', TRUE),
 ('Vencimiento', TRUE),
 ('Defecto de fábrica', TRUE);

-- Productos (algunos cercanos o bajo el stock mínimo para probar alertas)
INSERT INTO producto (sku, nombre, descripcion, stock_actual, stock_minimo, id_proveedor, activo) VALUES
 ('SKU-1001', 'Cemento Sol Tipo I 42.5 kg', 'Bolsa de cemento Portland Tipo I', 120, 50, (SELECT id_proveedor FROM proveedor WHERE ruc = '20100137390'), TRUE),
 ('SKU-1002', 'Cemento Andino Tipo V 42.5 kg', 'Bolsa de cemento resistente a sulfatos', 62, 60, (SELECT id_proveedor FROM proveedor WHERE ruc = '20100137390'), TRUE),
 ('SKU-1003', 'Fierro corrugado 1/2" x 9 m', 'Barra de acero corrugado grado 60', 200, 80, (SELECT id_proveedor FROM proveedor WHERE ruc = '20370146994'), TRUE),
 ('SKU-1004', 'Fierro corrugado 3/8" x 9 m', 'Barra de acero corrugado grado 60', 85, 80, (SELECT id_proveedor FROM proveedor WHERE ruc = '20370146994'), TRUE),
 ('SKU-1005', 'Alambre negro N°16 (kg)', 'Alambre recocido para amarre de acero', 150, 60, (SELECT id_proveedor FROM proveedor WHERE ruc = '20370146994'), TRUE),
 ('SKU-1006', 'Pintura látex CPPQ Blanco 1 gal', 'Pintura látex lavable para interiores', 45, 20, (SELECT id_proveedor FROM proveedor WHERE ruc = '20100128056'), TRUE),
 ('SKU-1007', 'Esmalte sintético CPPQ Gris 1 gal', 'Esmalte sintético brillante', 24, 20, (SELECT id_proveedor FROM proveedor WHERE ruc = '20100128056'), TRUE),
 ('SKU-1008', 'Thinner acrílico CPPQ 1 gal', 'Diluyente para pinturas acrílicas', 18, 15, (SELECT id_proveedor FROM proveedor WHERE ruc = '20100128056'), TRUE);

-- Reporte 1: Pendiente de validación con 22 h de antigüedad (próximo a superar las 24 h, CU-05)
-- Al aprobarlo, SKU-1002 pasa de 62 a 58 (< mínimo 60) y se dispara CU-09.
WITH r AS (
  INSERT INTO reporte_merma (id_producto, id_ubicacion, id_motivo, id_usuario_registra, cantidad, fecha_registro, estado, observaciones)
  VALUES (
    (SELECT id_producto FROM producto WHERE sku = 'SKU-1002'),
    (SELECT id_ubicacion FROM ubicacion_almacen WHERE codigo = 'REC-01'),
    (SELECT id_motivo FROM motivo_merma WHERE descripcion = 'Transporte'),
    (SELECT id_usuario FROM usuario WHERE username = 'operario1'),
    4, CURRENT_TIMESTAMP - INTERVAL '22 hours', 'Pendiente de validacion',
    'Bolsas rotas durante la descarga del camión')
  RETURNING id_reporte
)
INSERT INTO evidencia_fotografica (id_reporte, ruta_archivo, fecha_captura)
SELECT id_reporte, 'seed-merma-1.svg', CURRENT_TIMESTAMP - INTERVAL '22 hours' FROM r;

-- Reporte 2: Pendiente de validación reciente (3 h)
WITH r AS (
  INSERT INTO reporte_merma (id_producto, id_ubicacion, id_motivo, id_usuario_registra, cantidad, fecha_registro, estado, observaciones)
  VALUES (
    (SELECT id_producto FROM producto WHERE sku = 'SKU-1006'),
    (SELECT id_ubicacion FROM ubicacion_almacen WHERE codigo = 'EXH-03'),
    (SELECT id_motivo FROM motivo_merma WHERE descripcion = 'Exhibición'),
    (SELECT id_usuario FROM usuario WHERE username = 'operario1'),
    2, CURRENT_TIMESTAMP - INTERVAL '3 hours', 'Pendiente de validacion',
    'Galones abollados por caída desde la exhibición')
  RETURNING id_reporte
)
INSERT INTO evidencia_fotografica (id_reporte, ruta_archivo, fecha_captura)
SELECT id_reporte, 'seed-merma-2.svg', CURRENT_TIMESTAMP - INTERVAL '3 hours' FROM r;

-- Reporte 3: ya Ajustado, con su movimiento en el Kardex (SKU-1003: 205 -> 200)
WITH r AS (
  INSERT INTO reporte_merma (id_producto, id_ubicacion, id_motivo, id_usuario_registra, cantidad, fecha_registro, estado,
                             id_usuario_valida, fecha_validacion, observaciones)
  VALUES (
    (SELECT id_producto FROM producto WHERE sku = 'SKU-1003'),
    (SELECT id_ubicacion FROM ubicacion_almacen WHERE codigo = 'PAS-B04'),
    (SELECT id_motivo FROM motivo_merma WHERE descripcion = 'Defecto de fábrica'),
    (SELECT id_usuario FROM usuario WHERE username = 'operario1'),
    5, CURRENT_TIMESTAMP - INTERVAL '2 days', 'Ajustado',
    (SELECT id_usuario FROM usuario WHERE username = 'jefe1'),
    CURRENT_TIMESTAMP - INTERVAL '46 hours',
    'Barras con fisuras de laminación')
  RETURNING id_reporte, id_producto
),
e AS (
  INSERT INTO evidencia_fotografica (id_reporte, ruta_archivo, fecha_captura)
  SELECT id_reporte, 'seed-merma-3.svg', CURRENT_TIMESTAMP - INTERVAL '2 days' FROM r
)
INSERT INTO movimiento_kardex (id_producto, id_reporte, tipo_movimiento, cantidad, stock_anterior, stock_nuevo,
                               fecha_movimiento, id_usuario, observacion)
SELECT id_producto, id_reporte, 'SALIDA_MERMA', 5, 205, 200,
       CURRENT_TIMESTAMP - INTERVAL '46 hours',
       (SELECT id_usuario FROM usuario WHERE username = 'jefe1'),
       'Baja por merma - Defecto de fábrica'
FROM r;
