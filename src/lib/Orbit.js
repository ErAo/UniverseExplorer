import * as THREE from "three";
import Sphere from "./Sphere";
import Ring from "./Ring";

// Ángulo áureo: reparte la posición inicial de los cuerpos para que no
// arranquen todos alineados.
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/**
 * Construye un cuerpo y su órbita:
 *
 *   orbit (Group, gira alrededor del padre: traslación)
 *     └─ anchor (Group en x = distancia, no gira)
 *          ├─ mesh (esfera, gira sobre sí misma: rotación)
 *          │    ├─ capas (nubes…)
 *          │    └─ anillos
 *          └─ órbitas de las lunas  ← no heredan la rotación del planeta
 */
export default class Orbit {
    constructor({ config, scene, phase = 0 }) {
        // Copia: no se modifican los datos del sistema (antes se acumulaban
        // distancias cada vez que se abría la vista previa).
        this.config = { ...config };
        this.scene = scene;
        this.phase = phase;
        this.orbit = null;
        this.mesh = null;
        this.systemMap = {
            orbit: null,
            mesh: null,
            name: "",
            planets: {},
            rings: {},
            moons: {},
            layers: {},
            config: this.config,
        };
    }

    setLights() {
        // Una sola luz puntual en la estrella y algo de luz ambiente.
        const light = new THREE.PointLight(0xffffff, 1.4, 0, 0);
        this.scene.add(light);
        this.scene.add(new THREE.AmbientLight(0xffffff, 0.12));
    }

    static orbitPath(radius) {
        const points = [];
        const segments = 128;
        for (let i = 0; i <= segments; i++) {
            const a = (i / segments) * Math.PI * 2;
            points.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
        }
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12 });
        const line = new THREE.Line(geometry, material);
        line.name = "orbit_path";
        return line;
    }

    getMesh() {
        if (this.orbit) return this;
        const config = this.config;
        const distance = Number(config.distance) || 0;

        const sphere = new Sphere(Number(config.radius) || 1, 0, config.texture, config.prefix);
        this.mesh = sphere.getMesh();
        this.mesh.name += (config.prefix ? "_" : "") + config.name;

        if (config.isMainStar) {
            const texture = new THREE.TextureLoader().load(config.texture);
            this.mesh.material.emissiveIntensity = 1;
            this.mesh.material.emissive = new THREE.Color(0xffffff);
            this.mesh.material.emissiveMap = texture;
            this.setLights();
        }

        this.anchor = new THREE.Group();
        this.anchor.position.x = distance;
        this.anchor.add(this.mesh);

        this.orbit = new THREE.Group();
        this.orbit.name = "orbit_" + this.mesh.name;
        this.orbit.rotation.y = this.phase;
        this.orbit.add(this.anchor);

        Object.assign(this.systemMap, { orbit: this.orbit, mesh: this.mesh, anchor: this.anchor, name: this.mesh.name });

        (config.planets || []).forEach((planet, index) => {
            const child = new Orbit({
                config: { ...planet, prefix: "planet" },
                scene: this.scene,
                phase: index * GOLDEN_ANGLE,
            }).getMesh();
            this.anchor.add(child.orbit);
            this.anchor.add(Orbit.orbitPath(Number(planet.distance) || 0));
            const key = this.systemMap.planets[child.mesh.name] ? `${child.mesh.name}_${index}` : child.mesh.name;
            this.systemMap.planets[key] = child.systemMap;
        });

        (config.moons || []).forEach((moon, index) => {
            // La distancia de la luna se mide desde la superficie del planeta.
            const moonDistance = (Number(moon.distance) || 0) + (Number(config.radius) || 0);
            const child = new Orbit({
                config: { ...moon, prefix: "moon", distance: moonDistance },
                scene: this.scene,
                phase: index * GOLDEN_ANGLE + 1,
            }).getMesh();
            this.anchor.add(child.orbit);
            const key = this.systemMap.moons[child.mesh.name] ? `${child.mesh.name}_${index}` : child.mesh.name;
            this.systemMap.moons[key] = child.systemMap;
        });

        (config.rings || []).forEach((ring, index) => {
            const inner = Number(ring.inside_radius) || 0;
            const outer = Number(ring.outside_radius) || 0;
            const { mesh } = new Ring(Math.min(inner, outer), Math.max(inner, outer), Math.max(3, Number(ring.segments) || 64)).getMesh();
            this.mesh.add(mesh);
            const key = this.systemMap.rings[mesh.name] ? `${mesh.name}_${index}` : mesh.name;
            this.systemMap.rings[key] = { mesh, config: ring };
        });

        (config.layers || []).forEach((layer, index) => {
            const layerMesh = new Sphere(Number(layer.radius) || 1, 0, layer.texture, "layer").getMesh();
            layerMesh.material.transparent = true;
            layerMesh.material.opacity = Number(layer.opacity);
            layerMesh.material.depthWrite = false;
            this.mesh.add(layerMesh);
            const key = this.systemMap.layers[layerMesh.name] ? `${layerMesh.name}_${index}` : layerMesh.name;
            this.systemMap.layers[key] = { mesh: layerMesh, config: layer };
        });

        return this;
    }
}
