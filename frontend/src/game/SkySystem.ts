import * as THREE from 'three';
import type AssetLoader from '@/game/AssetLoader';

export default class SkySystem {
  public scene: THREE.Scene;
  public skyMesh: THREE.Mesh | null = null;
  public clouds: THREE.Group;
  public fog: THREE.Fog | null = null;
  public cloudSpeed = 0.5;
  public cloudOffset = 0;
  public timeOfDay = 12;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.clouds = new THREE.Group();
  }

  public async initialize(assetLoader?: AssetLoader): Promise<void> {
    this.createSkyboxProcedural();
    this.createClouds();
    this.createFog();
  }

  private createSkyboxProcedural(): void {
    const geom = new THREE.SphereGeometry(1000, 32, 15);
    geom.scale(-1, 1, 1);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        topColor: { value: new THREE.Color(0x87CEEB) },
        bottomColor: { value: new THREE.Color(0xE0F6FF) },
        offset: { value: 0 },
        exponent: { value: 0.6 }
      },
      vertexShader: `varying vec3 vWorldPosition; void main(){ vec4 worldPosition = modelMatrix * vec4(position, 1.0); vWorldPosition = worldPosition.xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform vec3 topColor; uniform vec3 bottomColor; varying vec3 vWorldPosition; void main(){ float h = normalize(vWorldPosition).y; float t = smoothstep(-0.2, 1.0, h); gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0); }`,
      side: THREE.BackSide,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geom, mat);
    this.skyMesh = mesh;
    this.scene.add(mesh);
  }

  private createClouds(): void {
    const count = 20;
    for (let i = 0; i < count; i++) {
      const g = new THREE.Group();
      const pieces = 3 + Math.floor(Math.random() * 3);
      for (let p = 0; p < pieces; p++) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(10 + Math.random() * 20, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }));
        s.position.set((Math.random() - 0.5) * 30, (Math.random() * 20) + 120, (Math.random() - 0.5) * 30);
        g.add(s);
      }
      g.position.set((Math.random() - 0.5) * 1000, 100 + Math.random() * 100, (Math.random() - 0.5) * 1000);
      this.clouds.add(g);
    }
    this.scene.add(this.clouds);
  }

  private createFog(): void {
    this.fog = new THREE.Fog(0x87CEEB, 100, 800);
    this.scene.fog = this.fog;
  }

  public update(delta: number): void {
    this.cloudOffset += delta * this.cloudSpeed;
    for (const c of this.clouds.children) {
      // @ts-expect-error
      c.position.x += delta * this.cloudSpeed * 10;
      if ((c as any).position.x > 600) (c as any).position.x = -600;
    }
  }

  public setSkyColor(topColor: THREE.Color, bottomColor: THREE.Color): void {
    if (!this.skyMesh) return;
    const mat = this.skyMesh.material as any;
    if (mat && mat.uniforms) {
      mat.uniforms.topColor.value = topColor;
      mat.uniforms.bottomColor.value = bottomColor;
    }
  }

  public setFogDensity(near: number, far: number): void {
    if (this.fog) { this.fog.near = near; this.fog.far = far; }
  }

  public dispose(): void {
    this.scene.remove(this.skyMesh as THREE.Object3D);
    this.skyMesh?.geometry.dispose();
    (this.skyMesh?.material as any)?.dispose?.();
    this.clouds.traverse((c: any) => { if (c.isMesh) { c.geometry?.dispose?.(); c.material?.dispose?.(); } });
    this.scene.remove(this.clouds);
    if (this.scene.fog) this.scene.fog = null;
  }
}
