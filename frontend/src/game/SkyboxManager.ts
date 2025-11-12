import * as THREE from 'three';
import AssetLoader from './AssetLoader';

export default class SkyboxManager {
  scene: THREE.Scene;
  assetLoader: AssetLoader;
  skybox: THREE.Mesh | null = null;
  clouds: THREE.Group = new THREE.Group();
  stars: THREE.Points | null = null;
  sun: THREE.Mesh | null = null;
  moon: THREE.Mesh | null = null;
  currentSkyType: 'day' | 'night' | 'sunset' | 'stormy' = 'day';

  constructor(scene: THREE.Scene, assetLoader: AssetLoader) {
    this.scene = scene;
    this.assetLoader = assetLoader;
    this.scene.add(this.clouds);
  }

  async loadSkybox(type: 'day' | 'night' | 'sunset' | 'stormy' = 'day'): Promise<void> {
    this.currentSkyType = type;
    // Procedural sphere-based skybox for lightweight usage
    if (this.skybox) this.scene.remove(this.skybox);
    const geom = new THREE.SphereGeometry(500, 32, 32);
    const mat = new THREE.ShaderMaterial({ side: THREE.BackSide });
    this.skybox = new THREE.Mesh(geom, mat as any);
    this.scene.add(this.skybox);
    this.createClouds();
    if (type === 'night') this.createStars();
    this.createSun();
  }

  createClouds(): void {
    this.clouds.clear();
    for (let i = 0; i < 20; i++) {
      const cgeo = new THREE.SphereGeometry(5 + Math.random() * 10, 8, 8);
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, roughness: 1 });
      const mesh = new THREE.Mesh(cgeo, mat);
      mesh.position.set((Math.random() - 0.5) * 300, 80 + Math.random() * 40, (Math.random() - 0.5) * 300);
      mesh.scale.setScalar(0.8 + Math.random() * 1.5);
      this.clouds.add(mesh);
    }
    this.scene.add(this.clouds);
  }

  createStars(): void {
    const count = 1000;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const phi = Math.acos((Math.random() * 2) - 1);
      const theta = Math.random() * Math.PI * 2;
      const r = 400;
      positions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      positions[i * 3 + 1] = Math.cos(phi) * r;
      positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.8, transparent: true, opacity: 0.9 });
    this.stars = new THREE.Points(geom, mat);
    this.scene.add(this.stars);
  }

  createSun(): void {
    if (this.sun) this.scene.remove(this.sun);
    const geom = new THREE.SphereGeometry(10, 16, 16);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffff55, emissive: 0xffff55 });
    this.sun = new THREE.Mesh(geom, mat);
    this.sun.position.set(100, 100, 50);
    this.scene.add(this.sun);
  }

  update(delta: number): void {
    this.clouds.children.forEach((c, i) => {
      c.position.x += delta * 2 * (0.5 + (i % 3) * 0.2);
      if (c.position.x > 400) c.position.x = -400;
    });
    if (this.stars) this.stars.rotation.y += delta * 0.01;
  }

  setSkyType(type: 'day' | 'night' | 'sunset' | 'stormy') {
    this.currentSkyType = type;
    // simple immediate switch for now
    if (type === 'night' && !this.stars) this.createStars();
    if (type !== 'night' && this.stars) {
      this.scene.remove(this.stars);
      this.stars = null;
    }
  }

  addWeatherEffect(_effect: 'rain' | 'snow' | 'fog') {
    // placeholder: complex particle systems omitted for brevity
  }

  dispose(): void {
    try {
      if (this.skybox) {
        // @ts-ignore
        this.skybox.geometry.dispose();
        // @ts-ignore
        this.skybox.material.dispose();
        this.scene.remove(this.skybox);
        this.skybox = null;
      }
      this.clouds.children.forEach((c) => {
        // @ts-ignore
        c.geometry.dispose();
        // @ts-ignore
        (c.material as THREE.Material).dispose();
      });
      this.scene.remove(this.clouds);
      if (this.stars) {
        // @ts-ignore
        this.stars.geometry.dispose();
        // @ts-ignore
        (this.stars.material as THREE.Material).dispose();
        this.scene.remove(this.stars);
        this.stars = null;
      }
      if (this.sun) this.scene.remove(this.sun);
      if (this.moon) this.scene.remove(this.moon);
    } catch (err) {
      console.warn('Skybox dispose error', err);
    }
  }
}
