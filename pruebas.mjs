// Pruebas del sistema. Requiere el backend encendido. Uso: node pruebas.mjs
const API = 'http://localhost:8080/api';
let fallas = 0;

async function pedir(metodo, ruta, token, cuerpo) {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  if (cuerpo && !(cuerpo instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    cuerpo = JSON.stringify(cuerpo);
  }
  const r = await fetch(API + ruta, { method: metodo, headers, body: cuerpo });
  const texto = await r.text();
  let datos; try { datos = JSON.parse(texto); } catch { datos = texto; }
  return { status: r.status, datos };
}

function revisar(id, nombre, ok, detalle) {
  if (!ok) fallas++;
  console.log(`${id} | ${ok ? 'APROBADO' : 'FALLO   '} | ${nombre} | ${detalle}`);
}

const login = (username, password = '123456') => pedir('POST', '/auth/login', null, { username, password });

function merma(cantidad, conFoto = true) {
  const f = new FormData();
  Object.entries({ sku: 'SKU-1001', idUbicacion: 1, idMotivo: 1, cantidad }).forEach(([k, v]) => f.append(k, v));
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  if (conFoto) f.append('foto', new Blob([png], { type: 'image/png' }), 'foto.png');
  return f;
}

const stock = async (t) => (await pedir('GET', '/productos/sku/SKU-1001', t)).datos.stockActual;

const op = await login('operario1');
const jefe = await login('jefe1');
revisar('CP-01', 'Login correcto', op.status === 200 && jefe.status === 200, `HTTP ${op.status}`);
const O = op.datos.token, J = jefe.datos.token;

let r = await login('admin1', 'mala');
revisar('CP-02', 'Clave incorrecta', r.status === 401, `HTTP ${r.status}`);
await login('admin1'); // reinicia el contador de intentos

const alta = await pedir('POST', '/mermas', O, merma(2));
revisar('CP-03', 'Registrar merma', alta.status === 201, `HTTP ${alta.status}, estado: ${alta.datos.estado}`);

r = await pedir('POST', '/mermas', O, merma(2, false));
revisar('CP-04', 'Registrar sin foto', r.status === 400, `HTTP ${r.status}`);

r = await pedir('POST', '/mermas', O, merma(99999));
revisar('CP-05', 'Cantidad mayor al stock', r.status === 400, `HTTP ${r.status}`);

r = await pedir('POST', '/mermas', O, merma(0));
revisar('CP-06', 'Cantidad cero', r.status === 400, `HTTP ${r.status}`);

r = await pedir('PUT', `/mermas/${alta.datos.idReporte}/aprobar`, O);
revisar('CP-07', 'Operario no puede aprobar', r.status === 403, `HTTP ${r.status}`);

const antes = await stock(J);
r = await pedir('PUT', `/mermas/${alta.datos.idReporte}/aprobar`, J);
const despues = await stock(J);
revisar('CP-08', 'Aprobar baja y descontar stock', r.status === 200 && despues === antes - 2, `HTTP ${r.status}, stock ${antes} -> ${despues}`);

const otra = await pedir('POST', '/mermas', O, merma(1));
r = await pedir('PUT', `/mermas/${otra.datos.idReporte}/rechazar`, J, { motivo: 'Foto no corresponde' });
const final = await stock(J);
revisar('CP-09', 'Rechazar sin cambiar stock', r.status === 200 && final === despues, `HTTP ${r.status}, estado: ${r.datos.estado}, stock ${final}`);

r = await pedir('GET', '/reportes/mermas?idMotivo=1', J);
revisar('CP-10', 'Consultar reporte con filtro', r.status === 200, `HTTP ${r.status}, registros: ${r.datos.length}`);

let s;
for (let i = 0; i < 3; i++) s = (await login('admin1', 'mala')).status;
revisar('CP-11', 'Bloqueo tras 3 intentos', s === 423, `HTTP ${s}`);

console.log(`\nTotal: 11 | Aprobadas: ${11 - fallas} | Fallidas: ${fallas}`);