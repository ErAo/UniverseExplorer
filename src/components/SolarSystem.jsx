'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import SceneInit from '../lib/SceneInit';
import Orbit from '../lib/Orbit';
import animateSystem from '../lib/animateSystem';
import BodyPanel from './BodyPanel';

/**
 * Escena 3D del sistema. Se puede seleccionar una estrella, un planeta o una luna
 * (clic en la escena o en la barra inferior) y ver sus detalles en un panel lateral.
 *
 * selection: { kind: 'star' } | { kind: 'planet', planet } | { kind: 'moon', planet, moon }
 */
export default function SolarSystem({ solarSystemDB }) {
	const canvasElement = useRef(null);
	const sceneRef = useRef(null);
	const mapRef = useRef(null);
	const [system] = useState(() => solarSystemDB);
	const [ready, setReady] = useState(false);
	const [selection, setSelection] = useState(null);
	const [hidden, setHidden] = useState({});

	// Construye la escena una vez por sistema.
	useEffect(() => {
		const stars = system?.stars || [];
		const planets = system?.planets || [];
		if (!stars.length || !canvasElement.current) return;

		const scene = new SceneInit();
		scene.initScene(() => {}, canvasElement.current);
		scene.animate();
		sceneRef.current = scene;

		const root = new Orbit({ config: { ...stars[0], planets, isMainStar: true }, scene: scene.scene }).getMesh();
		scene.scene.add(root.orbit);
		const sm = root.systemMap;
		scene.systemMap = sm;

		// Las entradas del mapa siguen el orden de los datos.
		const map = {
			star: sm,
			planets: Object.values(sm.planets).map((entry) => ({
				entry,
				layers: Object.values(entry.layers),
				moons: Object.values(entry.moons),
				rings: Object.values(entry.rings),
			})),
		};
		mapRef.current = map;

		scene.addPickable(sm.mesh, { kind: 'star' });
		map.planets.forEach((p, planet) => {
			scene.addPickable(p.entry.mesh, { kind: 'planet', planet });
			p.layers.forEach((l) => scene.addPickable(l.mesh, { kind: 'planet', planet }));
			p.rings.forEach((r) => scene.addPickable(r.mesh, { kind: 'planet', planet }));
			p.moons.forEach((m, moon) => scene.addPickable(m.mesh, { kind: 'moon', planet, moon }));
		});
		scene.onSelect = setSelection;

		// Vista general a la medida del sistema (el planeta más lejano y sus lunas).
		const extent = planets.reduce((max, p) => {
			const moons = (p.moons || []).reduce((m, moon) => Math.max(m, (Number(moon.distance) || 0) + (Number(moon.radius) || 0)), 0);
			const rings = (p.rings || []).reduce((m, ring) => Math.max(m, Number(ring.outside_radius) || 0, Number(ring.inside_radius) || 0), 0);
			return Math.max(max, (Number(p.distance) || 0) + (Number(p.radius) || 0) + Math.max(moons, rings));
		}, Number(stars[0].radius) || 30);
		scene.setOverview(extent);

		const clock = new THREE.Clock();
		let frame;
		const loop = () => {
			if (scene.disposed) return;
			// Máx. 0,1 s por paso: al volver a una pestaña oculta no "salta".
			animateSystem(sm, stars[0], Math.min(clock.getDelta(), 0.1));
			frame = requestAnimationFrame(loop);
		};
		loop();
		setReady(true);

		return () => {
			cancelAnimationFrame(frame);
			scene.dispose();
			sceneRef.current = null;
			mapRef.current = null;
		};
	}, [system]);

	// La cámara sigue al cuerpo seleccionado.
	useEffect(() => {
		const scene = sceneRef.current;
		const map = mapRef.current;
		if (!ready || !scene || !map) return;
		if (!selection) return scene.resetView();
		if (selection.kind === 'star') return scene.focus(map.star.mesh, Number(system.stars[0]?.radius) || 30);
		const planet = map.planets[selection.planet];
		if (selection.kind === 'moon') {
			const moon = planet?.moons[selection.moon];
			return scene.focus(moon?.mesh, Number(system.planets[selection.planet]?.moons?.[selection.moon]?.radius) || 1);
		}
		scene.focus(planet?.entry.mesh, Number(system.planets[selection.planet]?.radius) || 5);
	}, [selection, ready, system]);

	// Mostrar u ocultar capas y anillos.
	useEffect(() => {
		mapRef.current?.planets.forEach((p, i) => {
			p.layers.forEach((l, j) => (l.mesh.visible = !hidden[`${i}.layers.${j}`]));
			p.rings.forEach((r, j) => (r.mesh.visible = !hidden[`${i}.rings.${j}`]));
		});
	}, [hidden, ready]);

	const toggleHidden = (key) => setHidden((h) => ({ ...h, [key]: !h[key] }));
	const isSelectedPlanet = (i) => selection && selection.kind !== 'star' && selection.planet === i;

	return (
		<div className='SolarSystem'>
			<canvas ref={canvasElement} id='myThreeJsCanvas' />

			{selection && (
				<BodyPanel system={system} selection={selection} onSelect={setSelection} hidden={hidden} onToggle={toggleHidden} onClose={() => setSelection(null)} />
			)}

			<div id='planets-list'>
				{selection && (
					<button type='button' className='planets-list__reset' onClick={() => setSelection(null)}>
						← Vista general
					</button>
				)}
				{system?.planets?.map((planet, index) => (
					<div
						key={`planet-${planet.name}_${index}`}
						id={planet.name}
						title={planet.display_name}
						className={isSelectedPlanet(index) ? 'is-selected' : ''}
						onClick={() => setSelection({ kind: 'planet', planet: index })}>
						<figure className='sphere' style={{ '--sphere_bg': `url(${planet.texture}) repeat-x` }}></figure>
					</div>
				))}
			</div>
		</div>
	);
}
