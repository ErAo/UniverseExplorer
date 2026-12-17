# UniverseExplorer ✨

Aplicación web para explorar sistemas solares en 3D (Three.js) y crear los tuyos: cada usuario diseña estrellas, planetas, lunas, capas y anillos desde un formulario y los ve en una vista previa 3D. Cada sistema tiene un enlace público para compartirlo.

## Cómo empezó y qué cambió

**v1 · versión original del equipo** (etiqueta [`v1-nextjs-mongodb`](../../tree/v1-nextjs-mongodb))

- Next.js 14 con rutas API (`/api/solarSytstem`, `/api/auth/*`) en un servidor Node.
- NextAuth (credenciales) para la sesión y un middleware para proteger `/dashboard`.
- MongoDB + Mongoose con documentos anidados (sistema → planetas → lunas/capas/anillos).
- Necesitaba un hosting con Node y una base MongoDB.

**v2 · migración a hosting compartido (cPanel)**

El objetivo era desplegarlo en un hosting cPanel con Apache, PHP y MySQL, que no ejecuta Node. Para eso:

| Antes | Después |
| --- | --- |
| Rutas API de Next.js en Node | API REST en PHP 8.1+ (`api/`) con PDO |
| MongoDB + Mongoose | MySQL: tablas `users` y `solar_systems` (el sistema anidado se guarda como JSON validado) |
| NextAuth + JWT | Sesión PHP con cookie HttpOnly/SameSite y protección CSRF por cabecera |
| Middleware de Next | Guardia en el cliente + la API exige sesión y verifica que el sistema sea del usuario |
| Páginas dinámicas `/dashboard/model/[id]` | Exportación estática con el id en la query: `/dashboard/model/edit/?id=…`, `/model/?id=…` |
| `fetch('http://localhost:3000/…')` | Cliente único `src/lib/api.js` (mismo dominio) |

Además:

- Contraseñas con `password_hash` (bcrypt). Los hashes de bcryptjs son compatibles, así que usuarios importados de Mongo conservan su contraseña.
- Validación del sistema en el servidor (números, nombres, texturas: rutas del sitio o imágenes `data:` de hasta ~2 MB).
- Límite de intentos de login por IP, ids públicos aleatorios (no secuenciales) y solo el dueño puede editar o borrar.
- Se puede explorar un sistema de ejemplo sin registrarse (`/model/`): el sistema inventado «Áurea», con 8 planetas, 14 lunas, anillos, capas de nubes y descripciones. Sus texturas son procedurales y se regeneran con `node scripts/textures/serve.mjs` (también aparecen en el selector de texturas del editor).
- Visor interactivo: clic en una estrella, planeta o luna (en la escena o en la barra inferior) abre un panel con sus datos, su descripción, sus lunas (que se pueden enfocar como planetas) y sus capas y anillos, que se pueden ocultar.
- Descripciones por bloques al estilo Gutenberg (párrafo, título, lista, cita e imagen) para estrellas, planetas, lunas, capas y anillos, validadas en la API. El texto plano antiguo se convierte en un párrafo.
- Panel de administración rediseñado: listado con miniaturas y acciones (editar, ver, copiar enlace, eliminar), y un editor propio en lugar del formulario genérico de `@rjsf` (secciones plegables, selector de texturas, errores en cada campo, aviso de cambios sin guardar y Ctrl + S).
- Se corrigió el canvas 3D, que se volvía a montar y quedaba en negro en la vista pública.

## API

| Método | Ruta | Descripción |
| --- | --- | --- |
| POST | `/api/auth/signup` | Registro (inicia sesión) |
| POST | `/api/auth/login` | Inicio de sesión |
| POST | `/api/auth/logout` | Cierre de sesión |
| GET | `/api/auth/me` | Usuario actual o `null` |
| GET | `/api/systems` | Sistemas del usuario |
| POST | `/api/systems` | Crear sistema |
| GET | `/api/systems/{id}` | Ver un sistema (público) |
| PUT | `/api/systems/{id}` | Actualizar (dueño) |
| DELETE | `/api/systems/{id}` | Borrar (dueño) |

Las peticiones que modifican datos deben llevar `X-Requested-With: fetch`. Las tablas se crean solas en la primera petición.

## Desarrollo local

Requiere Node 20+, PHP 8.1+ con `pdo_mysql` y un MySQL/MariaDB.

1. Crea una base de datos y un archivo de configuración a partir de `api/config.example.php`.
2. `npm install`
3. `npm run build` (una vez, para tener `out/`)
4. En una terminal, la API: `UE_CONFIG=/ruta/a/tu-config.php npm run api` (sirve `out/` y `/api` en http://127.0.0.1:8000)
5. En otra, `npm run dev` (http://localhost:3000; `/api/*` se redirige a la API local)

## Despliegue en cPanel

1. **Subdominio**: cPanel → Dominios → crea p. ej. `universe.richarenas.com` (su carpeta suele ser `/home/USUARIO/universe.richarenas.com`).
2. **Base de datos**: cPanel → Bases de datos MySQL → crea base y usuario, y asigna todos los privilegios.
3. **Configuración**: tras subir los archivos (paso 5), en la carpeta `api/` del subdominio copia `config.example.php` como `config.php` y rellénalo.
4. **PHP**: en «Seleccionar versión de PHP» elige 8.1 o superior con `pdo_mysql`.
5. **Archivos**:
   - Manual: `npm run build && npm run package` y sube el contenido de `deploy/` a la carpeta del subdominio.
   - Automático: el workflow `.github/workflows/deploy.yml` lo hace en cada push a `main`. Configura los secretos `FTP_SERVER`, `FTP_USERNAME` y `FTP_PASSWORD` y, si hace falta, las variables `FTP_SERVER_DIR` (por defecto `universe.richarenas.com/`) y `FTP_PROTOCOL` (por defecto `ftps`).
6. **HTTPS**: activa AutoSSL y descomenta el bloque «Forzar HTTPS» de `hosting/.htaccess`.

La API busca la configuración en `UE_CONFIG` (desarrollo local) o en `api/config.php`. `api/.htaccess` impide abrir ese archivo (y `api/src/`) desde la web. Como `config.php` no está en Git ni en el paquete, desplegar no lo sobrescribe.

## Autores

- [@SantiagoCode](https://www.github.com/SantiagoCode)
- [@Ruth200218](https://github.com/Ruth200218)
- [@ErAo](https://github.com/ErAo) · migración a PHP + MySQL
