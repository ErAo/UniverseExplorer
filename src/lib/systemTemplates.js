// Plantillas y utilidades del editor de sistemas solares.
import exampleSystem from '../mocks/solar_system.json';

export const TEXTURES = [
	{ src: '/sun.jpg', label: 'Sol' },
	{ src: '/sun-1.gif', label: 'Sol animado' },
	{ src: '/mercury.png', label: 'Mercurio' },
	{ src: '/venus.jpeg', label: 'Venus' },
	{ src: '/earth1.jpg', label: 'Tierra' },
	{ src: '/earth.jpeg', label: 'Tierra (noche)' },
	{ src: '/mars.jpeg', label: 'Marte' },
	{ src: '/earth_clouds.jpg', label: 'Nubes' },
	// Texturas procedurales (scripts/textures)
	{ src: '/textures/ignis.jpg', label: 'Lava' },
	{ src: '/textures/velia.jpg', label: 'Nubes ácidas' },
	{ src: '/textures/thalassa.jpg', label: 'Océano' },
	{ src: '/textures/rubra.jpg', label: 'Desierto rojo' },
	{ src: '/textures/titanor.jpg', label: 'Gigante gaseoso' },
	{ src: '/textures/celestine.jpg', label: 'Gigante dorado' },
	{ src: '/textures/boreas.jpg', label: 'Gigante de hielo' },
	{ src: '/textures/nyx.jpg', label: 'Planeta enano' },
	{ src: '/textures/haze.jpg', label: 'Bruma' },
	{ src: '/textures/moon_grey.jpg', label: 'Luna gris' },
	{ src: '/textures/moon_ice.jpg', label: 'Luna helada' },
	{ src: '/textures/moon_sulfur.jpg', label: 'Luna volcánica' },
	{ src: '/textures/moon_dark.jpg', label: 'Luna oscura' },
	{ src: '/textures/moon_rust.jpg', label: 'Luna rojiza' },
	{ src: '/textures/moon_jade.jpg', label: 'Luna jade' },
];

export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

export const newStar = () => ({ name: '', display_name: 'Nueva estrella', radius: 30, texture: '/sun.jpg', speed: 1, description: [] });

// 3.ª ley de Kepler: el periodo crece con la distancia^1,5 (la Tierra del ejemplo: 200 → 365,25 días).
export const keplerYear = (distance) => Math.round(365.25 * Math.pow(Math.max(Number(distance) || 1, 1) / 200, 1.5) * 100) / 100;

export const newPlanet = (planets = []) => {
	const distance = Math.max(0, ...planets.map((p) => Number(p.distance) || 0)) + 80;
	return {
	name: '',
	display_name: `Planeta ${planets.length + 1}`,
	radius: 5,
	texture: '/mars.jpeg',
	distance,
	orbit_speed: 0.1,
	rotation_speed: 0.01,
	year: keplerYear(distance),
	day: 24,
	description: [],
	layers: [],
	moons: [],
	rings: [],
	};
};

export const newMoon = (planet) => ({
	name: '',
	display_name: `Luna ${(planet.moons?.length ?? 0) + 1}`,
	radius: 1,
	distance: (Number(planet.radius) || 5) * 4,
	orbit_speed: 0.01,
	rotation_speed: 0.01,
	texture: '/mercury.png',
	year: 30,
	day: 24,
	description: [],
});

export const newLayer = (planet) => ({
	name: '',
	display_name: 'Nubes',
	radius: Math.round((Number(planet.radius) || 5) * 1.02 * 100) / 100,
	opacity: 0.3,
	texture: '/earth_clouds.jpg',
	rotation_speed: 0.01,
	description: [],
});

export const newRing = (planet) => ({
	name: '',
	display_name: 'Anillo',
	inside_radius: (Number(planet.radius) || 5) * 1.4,
	outside_radius: (Number(planet.radius) || 5) * 2.2,
	segments: 64,
	description: [],
});

export const newSystem = () => ({ ...structuredClone(exampleSystem), name: '', display_name: 'Mi sistema solar' });

/** Quita los campos que añade la API y que no se editan. */
export function stripMeta(system) {
	const { _id, is_owner, created_at, updated_at, ...rest } = system;
	return rest;
}

// ---- Rutas inmutables (para editar objetos anidados) ----
export const getIn = (obj, path) => path.reduce((o, k) => (o == null ? o : o[k]), obj);

export function setIn(obj, path, value) {
	if (!path.length) return value;
	const [key, ...rest] = path;
	const copy = Array.isArray(obj) ? [...obj] : { ...obj };
	copy[key] = setIn(obj?.[key], rest, value);
	return copy;
}

// ---- Identificadores internos derivados del nombre ----
function slug(text) {
	const s = String(text || '')
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '_')
		.replace(/^_+|_+$/g, '')
		.slice(0, 80);
	return s || 'elemento';
}

function nameList(items = []) {
	const used = new Set();
	return items.map((item) => {
		let base = slug(item.display_name);
		let name = base;
		for (let i = 2; used.has(name); i++) name = `${base}_${i}`;
		used.add(name);
		return { ...item, name };
	});
}

/** El usuario solo edita el nombre visible; el identificador se genera al guardar. */
export function withNames(system) {
	return {
		...system,
		name: slug(system.display_name),
		stars: nameList(system.stars),
		planets: nameList(system.planets).map((p) => ({
			...p,
			layers: nameList(p.layers),
			moons: nameList(p.moons),
			rings: nameList(p.rings),
		})),
	};
}

export function countMoons(system) {
	return (system.planets || []).reduce((n, p) => n + (p.moons?.length ?? 0), 0);
}
