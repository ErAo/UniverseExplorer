/**
 * Animación del sistema basada en el tiempo real (no en fotogramas),
 * para que vaya igual en una pantalla de 60 Hz que en una de 144 Hz.
 *
 * - Traslación: una vuelta cada `year` días simulados.
 * - Rotación: una vuelta cada `day` horas simuladas (se pasan a días).
 * - `orbit_speed` y `rotation_speed` son multiplicadores de cada animación.
 *
 * Con los valores del ejemplo (año 365,25 días, orbit_speed 0,1) la Tierra
 * da una vuelta al Sol en ~1 minuto y gira sobre sí misma cada ~8 s
 * (día 24 h, rotation_speed 0,01).
 */
const ORBIT_DAYS_PER_SECOND = 60;
const SPIN_DAYS_PER_SECOND = 12.5;
const TAU = Math.PI * 2;

const num = (value, fallback) => {
	const n = Number(value);
	return Number.isFinite(n) ? n : fallback;
};

function orbitStep(config, seconds) {
	const year = num(config.year, 0);
	if (year <= 0) return 0;
	return (TAU / year) * ORBIT_DAYS_PER_SECOND * num(config.orbit_speed, 1) * seconds;
}

function spinStep(dayHours, multiplier, seconds) {
	const days = num(dayHours, 0) / 24;
	if (days <= 0) return 0;
	return (TAU / days) * SPIN_DAYS_PER_SECOND * num(multiplier, 1) * seconds;
}

function animateBodies(bodies, seconds) {
	for (const key in bodies) {
		const body = bodies[key];
		const { config } = body;
		body.orbit.rotation.y += orbitStep(config, seconds);
		body.mesh.rotation.y += spinStep(config.day, config.rotation_speed, seconds);

		for (const layerKey in body.layers) {
			const layer = body.layers[layerKey];
			layer.mesh.rotation.y += spinStep(config.day, layer.config.rotation_speed, seconds);
		}
		animateBodies(body.moons, seconds);
	}
}

export default function animateSystem(systemMap, star, seconds) {
	// La estrella gira lentamente sobre sí misma.
	systemMap.mesh.rotation.y += 0.05 * num(star?.speed, 1) * seconds;
	animateBodies(systemMap.planets, seconds);
}
