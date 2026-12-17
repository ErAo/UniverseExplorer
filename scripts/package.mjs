// Arma deploy/ con lo que se sube a la carpeta del subdominio en cPanel:
// el sitio estático (out/), la API PHP (api/) y el .htaccess raíz.
import { cpSync, existsSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const out = path.join(root, 'out');
const deploy = path.join(root, 'deploy');

if (!existsSync(out)) {
	console.error('Falta out/: ejecuta antes "npm run build".');
	process.exit(1);
}
rmSync(deploy, { recursive: true, force: true });
cpSync(out, deploy, { recursive: true });
cpSync(path.join(root, 'api'), path.join(deploy, 'api'), { recursive: true });
cpSync(path.join(root, 'hosting', '.htaccess'), path.join(deploy, '.htaccess'));
console.log('✔ deploy/ listo para subir a la carpeta del subdominio');
