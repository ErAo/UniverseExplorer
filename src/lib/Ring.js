import * as THREE from "three";

export default class Ring {
  constructor(insideRadius, outsideRadius, segments) {
    this.insideRadius = insideRadius;
    this.outsideRadius = outsideRadius;
    this.segments = segments;
  }

  getMesh() {
    if (!this.mesh) {
      const geometry = new THREE.RingGeometry(this.insideRadius, this.outsideRadius, this.segments);
      const material = new THREE.MeshStandardMaterial({
        color: 0xd8c8a8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75,
      });
      this.mesh = new THREE.Mesh(geometry, material);
      this.mesh.rotation.x = Math.PI / 2;
      this.mesh.name = "ring";
    }
    return this;
  }
}
