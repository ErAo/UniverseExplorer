'use client';

import SceneInit from '../lib/SceneInit';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import Orbit from '../lib/Orbit';
import animateSystem from '../lib/animateSystem';

export default function SolarSystem({ solarSystemDB, cta = () => { } }) {
	const canvasElement = useRef(null);
	const [threeScene, setThreeScene] = useState(null);
	const [planets, setPlanets] = useState(null);
	const [LocalSolarSystem, setLocalSolarSystem] = useState(null);
	const [selected, setSelected] = useState(null);

	// Libera WebGL y los controles al desmontar (p. ej. al cerrar la vista previa).
	useEffect(() => () => threeScene?.dispose?.(), [threeScene]);

	useEffect(() => {
		if (!threeScene && LocalSolarSystem) {
			const { stars, planets } = LocalSolarSystem;
			setPlanets([...planets]);
			const initScene = async () => {
				let newScene = new SceneInit();
				newScene.initScene(() => {}, canvasElement.current);
				newScene.animate();

				setThreeScene(newScene);

				const configOrbit = {
					...stars[0],
					planets,
					ambientLight: true,
					directionalLight: true,
					isMainStar: true,
				};

				const orbit = new Orbit({
					config: configOrbit,
					scene: newScene.scene,
				});

				const { mesh, orbit: orbit_system, systemMap } = orbit.getMesh();
				//console.log(orbit_system)
				orbit_system.matrixAutoUpdate = true;
				newScene.scene.add(orbit_system);
				newScene.systemMap = systemMap

				const clock = new THREE.Clock();
				const animate = () => {
					if (newScene.disposed) return;
					// Máx. 0,1 s por paso: al volver a una pestaña oculta no "salta".
					animateSystem(systemMap, stars[0], Math.min(clock.getDelta(), 0.1));
					requestAnimationFrame(animate);
				};
				animate();

				cta(() => {
					return {
						newScene,
						setThreeScene,
						planets,
						LocalSolarSystem,
						setLocalSolarSystem,
						element: canvasElement.current
					}
				})
			};

			initScene();
		} else if (threeScene === null) {
			setLocalSolarSystem({ ...solarSystemDB });
		}
	}, [LocalSolarSystem]);

	return (
		<div className='SolarSystem'>
			<canvas ref={canvasElement} id='myThreeJsCanvas' />
			<div id='planets-list'>
				{selected && (
					<button
						type='button'
						className='planets-list__reset'
						onClick={() => {
							threeScene?.resetView();
							setSelected(null);
						}}>
						← Vista general
					</button>
				)}
				{planets?.map((planet, index) => (
					<div
						key={`planet-${planet.name}_${index}`}
						id={planet.name}
						title={planet.display_name}
						className={selected === planet.name ? 'is-selected' : ''}
						onClick={function () {
							threeScene?.selectPlanet(planet.name);
							setSelected(planet.name);
						}}>
						<figure
							className='sphere'
							style={{
								'--sphere_bg': `url(${planet.texture}) repeat-x`,
							}}></figure>
					</div>
				))}
			</div>
		</div>
	);
}
