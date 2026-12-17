// Generador de texturas procedurales del sistema de ejemplo.
//
//   node scripts/textures/serve.mjs
//   → abre http://127.0.0.1:5199 en el navegador y pulsa «Generar y guardar».
//
// La página dibuja cada textura con canvas (ruido fractal sobre la esfera, así
// que no hay costuras ni polos deformados) y la envía aquí, que la guarda como
// public/textures/<nombre>.jpg.
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, '../../public/textures');
mkdirSync(outDir, { recursive: true });

createServer((req, res) => {
	if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
		res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
		return res.end(readFileSync(path.join(here, 'generator.html')));
	}
	const m = req.method === 'POST' && req.url.match(/^\/save\/([a-z0-9_]+)$/);
	if (m) {
		const chunks = [];
		req.on('data', (c) => chunks.push(c));
		req.on('end', () => {
			const file = path.join(outDir, `${m[1]}.jpg`);
			writeFileSync(file, Buffer.concat(chunks));
			console.log(`✔ ${path.relative(process.cwd(), file)} (${Math.round(Buffer.concat(chunks).length / 1024)} KB)`);
			res.end('ok');
		});
		return;
	}
	res.writeHead(404).end();
}).listen(5199, '127.0.0.1', () => console.log('Generador en http://127.0.0.1:5199'));
