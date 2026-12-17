import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";
//import Stats from "three/examples/jsm/libs/stats.module";

export default class SceneInit {
  constructor(fov = 75, camera, scene, stats, controls, renderer) {
    this.fov = fov;
    this.scene = scene;
    //this.stats = stats;
    this.camera = camera;
    this.controls = controls;
    this.renderer = renderer;
    this.rayCaster = null;
    this.INTERSECTED = null;
    this.pointer = null;

    this.initialDistance = 20;
    this.moveActive = false;
    this.previousPosition = {
      x: 0,
      y: 0,
      z: 0
    };

    this.currentRotation = {
      x: 0,
      y: 0,
      z: 0
    }

    this.sunInitialDistance = 128;
    this.systemMap = 0;
    this.targetCamera = 0;
  }

  /** Tamaño real del contenedor del canvas (no el de la ventana). */
  getSize() {
    const parent = this.element?.parentElement;
    const width = parent?.clientWidth || window.innerWidth;
    const height = parent?.clientHeight || window.innerHeight;
    return { width, height };
  }

  initScene(setStopOrbitRotation, element) {
    this.element = element;
    const { width, height } = this.getSize();

    this.camera = new THREE.PerspectiveCamera(this.fov, width / height, 0.01, 10000);
    this.camera.position.set(0, 60, 220);

    this.scene = new THREE.Scene();

    this.rayCaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();

    this.renderer = new THREE.WebGLRenderer({ canvas: element, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(width, height, false);
    element.classList.add('canvas-init');

    // Cámara: arrastrar = girar, rueda = zoom, botón derecho = desplazar.
    // Con un planeta seleccionado, la cámara lo sigue y se gira a su alrededor.
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.rotateSpeed = 0.6;
    this.controls.zoomSpeed = 0.9;
    this.controls.minDistance = 2;
    this.controls.maxDistance = 3000;
    this.controls.target.set(0, 0, 0);
    this.controls.update();

    this.followPosition = new THREE.Vector3();

    // Selección por clic (solo si no se arrastró para girar la cámara).
    this.pickables = [];
    this.pickMap = new Map();
    this.onSelect = null;
    this.renderer.domElement.addEventListener('pointerdown', (event) => {
      this.pointerStart = { x: event.clientX, y: event.clientY };
    });
    this.renderer.domElement.addEventListener('click', (event) => this.onPointerClick(event), false);
    this.renderer.domElement.addEventListener('pointermove', (event) => this.onPointerHover(event));

    // Ajustar al contenedor (ventana o modal de vista previa).
    this.onWindowResize = this.onWindowResize.bind(this);
    if (typeof ResizeObserver !== 'undefined' && element.parentElement) {
      this.resizeObserver = new ResizeObserver(this.onWindowResize);
      this.resizeObserver.observe(element.parentElement);
    } else {
      window.addEventListener('resize', this.onWindowResize, false);
    }
  }

  resetScene() {
    this.scene = new THREE.Scene();
    this.resetView();
    this.onWindowResize();
  }

  /** Registra un objeto que se puede seleccionar con clic. */
  addPickable(mesh, payload) {
    this.pickables.push(mesh);
    this.pickMap.set(mesh.uuid, payload);
  }

  /** Centra un cuerpo (planeta, luna, estrella) y la cámara pasa a seguirlo. */
  focus(mesh, radius = 5) {
    if (!mesh) return;
    this.INTERSECTED = { mesh };
    mesh.updateWorldMatrix(true, false);
    const position = this.planetPosition(mesh);
    const distance = Math.max(radius * 6, 6);

    // Mantiene el ángulo desde el que se miraba, a la nueva distancia.
    const direction = this.camera.position.clone().sub(this.controls.target).normalize();
    if (direction.lengthSq() === 0) direction.set(0, 0.3, 1).normalize();

    this.controls.target.copy(position);
    this.camera.position.copy(position).add(direction.multiplyScalar(distance));
    this.controls.minDistance = radius * 1.3;
    this.followPosition.copy(position);
    this.controls.update();
  }

  /**
   * Ajusta la vista general al tamaño del sistema: `extent` es la distancia
   * del centro al borde del cuerpo más lejano.
   */
  setOverview(extent) {
    const r = Math.max(200, Number(extent) || 0);
    this.overview = new THREE.Vector3(0, r * 0.34, r * 0.82);
    this.controls.maxDistance = Math.max(3000, r * 4);
    if (!this.INTERSECTED) this.resetView();
  }

  /** Vuelve a la vista general del sistema. */
  resetView() {
    this.INTERSECTED = null;
    this.controls.minDistance = 2;
    this.controls.target.set(0, 0, 0);
    if (this.overview) this.camera.position.copy(this.overview);
    else this.camera.position.set(0, 60, 220);
    this.controls.update();
  }

  pick(event) {
    // Coordenadas relativas al canvas (no a la ventana).
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.rayCaster.setFromCamera(this.pointer, this.camera);
    const hit = this.rayCaster.intersectObjects(this.pickables, false).find((h) => this.isVisible(h.object));
    return hit ? this.pickMap.get(hit.object.uuid) : null;
  }

  isVisible(object) {
    for (let o = object; o; o = o.parent) if (!o.visible) return false;
    return true;
  }

  onPointerClick(event) {
    const start = this.pointerStart;
    if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 5) return;
    const payload = this.pick(event);
    if (payload) this.onSelect?.(payload);
  }

  onPointerHover(event) {
    if (event.buttons) return;
    this.renderer.domElement.style.cursor = this.pick(event) ? 'pointer' : '';
  }

  planetPosition(planetMesh) {
    const planetPosition = new THREE.Vector3();
    planetPosition.setFromMatrixPosition(planetMesh.matrixWorld);
    return planetPosition;
  }

  /** Si hay un planeta seleccionado, desplaza cámara y objetivo con él. */
  updateCamera() {
    if (!this.INTERSECTED) return;
    const position = this.planetPosition(this.INTERSECTED.mesh);
    const delta = position.clone().sub(this.followPosition);
    this.camera.position.add(delta);
    this.controls.target.add(delta);
    this.followPosition.copy(position);
  }

  animate() {
    if (this.disposed) return;
    requestAnimationFrame(this.animate.bind(this));
    this.render();
  }

  render() {
    this.updateCamera();
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  onWindowResize() {
    if (!this.renderer) return;
    const { width, height } = this.getSize();
    if (!width || !height) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  dispose() {
    this.disposed = true;
    this.resizeObserver?.disconnect();
    window.removeEventListener('resize', this.onWindowResize);
    this.controls?.dispose();
    this.renderer?.dispose();
  }
}
