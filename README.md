# Sistema de Control de Inventarios y Gestión de Mermas

Aplicación para el almacén de Sodimac Perú, sede Ica. El proyecto contiene una API REST Spring Boot y una interfaz React.

## Requisitos

- JDK 21
- PostgreSQL 14+
- Node.js 20.19+ o 22.12+ y npm

## Instalar Apache Maven en Windows

El proyecto usa Maven para construir y ejecutar el backend. Sigue estos pasos si el comando `mvn` todavía no está disponible:

1. Descarga el archivo **Binary zip archive** de Apache Maven 3.10.2 (apache-maven-3.10.2-bin.zip) desde [la página oficial de descargas](https://maven.apache.org/download.cgi).
2. En el Explorador de archivos, abre `C:\Program Files`. Si no existen, crea las carpetas `Apache` y dentro de ella `maven`, para obtener `C:\Program Files\Apache\maven`. Windows puede pedir permiso de administrador.
3. Extrae el ZIP descargado dentro de `C:\Program Files\Apache\maven`. Comprueba que exista este archivo:

   ```text
   C:\Program Files\Apache\maven\apache-maven-3.10.2\bin\mvn.cmd
   ```

   Si la carpeta `apache-maven-3.10.2` no se creó al extraer, crea esa carpeta y extrae dentro de ella el contenido del ZIP. Evita que quede una carpeta duplicada como `apache-maven-3.10.2\apache-maven-3.10.2`.

4. Agrega Maven al `Path` de Windows:
   - Abre Inicio y busca **Editar las variables de entorno de esta cuenta**.
   - En **Variables de usuario**, selecciona `Path` y pulsa **Editar**. Si `Path` no existe, créala.
   - Pulsa **Nuevo** y agrega exactamente esta ruta:

     ```text
     C:\Program Files\Apache\maven\apache-maven-3.10.2\bin
     ```

   - Acepta todas las ventanas para guardar los cambios.
5. Cierra y vuelve a abrir PowerShell o VS Code para que cargue el nuevo `Path`. Comprueba la instalación:

```powershell
mvn -version
```

La salida debe mostrar Apache Maven 3.10.2 y una versión de Java instalada.

## Iniciar el sistema

### 1. Preparar la base de datos

Inicia PostgreSQL. Crea la base de datos una sola vez; si ya existe, omite este comando:

En la terminal de la raiz del proyecto:

```powershell
psql -U postgres -c "CREATE DATABASE sodimac_mermas;"
```

El backend usa `postgres` como usuario y contraseña por defecto. Si tus credenciales son distintas, configura `DB_USER` y `DB_PASSWORD` en la terminal donde iniciarás el backend.

### 2. Iniciar el backend

Abre una terminal en la raíz del proyecto:

```powershell
cd backend
mvn spring-boot:run
```

La API estará disponible en `http://localhost:8080/api`. Flyway crea las tablas y carga los datos de prueba al iniciar.

### 3. Iniciar el frontend

Abre una segunda terminal en la raíz del proyecto:

```powershell
cd frontend
npm install
npm run dev
```

Abre `http://localhost:5173`. El frontend se conecta al backend en `http://localhost:8080/api`.

## Cuentas de prueba

Contraseña para todas: `123456`.

| Usuario | Rol |
|---|---|
| `operario1` | Operario |
| `jefe1` | Jefe de almacén |
| `admin1` | Administrador |

## Validar el frontend

Desde la carpeta `frontend/`:

```powershell
npm test
npm run build
```
