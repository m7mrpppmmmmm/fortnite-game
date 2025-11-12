import * as THREE from 'three';
import SimplexNoise from 'simplex-noise';
import { randomRange } from '@/game/utils/MathUtils';
import type { WorldConfig } from '@/game/types';

export default class World {
  public scene: THREE.Scene;
  public terrain: THREE.Mesh | null = null;
  public buildings: THREE.Group;
  public trees: THREE.Group;
  public props: THREE.Group;
  public mapSize: number;
  public terrainSegments: number;
  public buildingCount: number;
  public treeCount: number;
  public heightMap: Float32Array | null = null;
  private seed: number;
  private noise: SimplexNoise;

  constructor(scene: THREE.Scene, mapSize = 1000, config?: Partial<WorldConfig>) {
    this.scene = scene;
    this.mapSize = mapSize;
    this.terrainSegments = config?.terrainSegments ?? 128;
    this.buildingCount = config?.buildingCount ?? 75;
    this.treeCount = config?.treeCount ?? 250;
    this.buildings = new THREE.Group();
    this.trees = new THREE.Group();
    this.props = new THREE.Group();
    this.seed = config?.seed ?? Math.floor(Math.random() * 100000);
    this.noise = new SimplexNoise(String(this.seed));
    this.scene.add(this.buildings, this.trees, this.props);
  }

  public async generate(): Promise<void> {
    this.generateTerrain();
    this.generateBuildings();
    this.generateTrees();
    this.generateProps();
  }

  private generateTerrain(): void {
    const segments = this.terrainSegments;
    const geometry = new THREE.PlaneGeometry(this.mapSize, this.mapSize, segments, segments);
    geometry.rotateX(-Math.PI / 2);
    const positions = geometry.attributes.position as THREE.BufferAttribute;
    const vertexCount = positions.count;
    const heights = new Float32Array(vertexCount);
    for (let i = 0; i < vertexCount; i++) {
      const x = positions.getX(i);
      const z = positions.getZ(i);
      const nx = x / this.mapSize;
      const nz = z / this.mapSize;
      // octave noise
      let e = 0;
      let amp = 1;
      let freq = 1;
      for (let o = 0; o < 4; o++) {
        e += amp * this.noise.noise2D(nx * freq * 4, nz * freq * 4);
        amp *= 0.5;
        freq *= 2;
      }
      const height = e * 20; // ±20m
      positions.setY(i, height);
      heights[i] = height;
    }
    geometry.computeVertexNormals();
    this.heightMap = heights;
    const material = new THREE.MeshStandardMaterial({ color: 0x3a7d44, roughness: 0.9, metalness: 0.0 });
    const terrain = new THREE.Mesh(geometry, material);
    terrain.receiveShadow = true;
    this.terrain = terrain;
    this.scene.add(terrain);
  }

  private generateBuildings(): void {
    for (let i = 0; i < this.buildingCount; i++) {
      const w = randomRange(10, 30);
      const d = randomRange(10, 30);
      const h = randomRange(10, 50);
      const geometry = new THREE.BoxGeometry(w, h, d);
      const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(Math.random() * 0x444444 + 0x444444), roughness: 0.7 });
      const mesh = new THREE.Mesh(geometry, mat);
      const x = randomRange(-this.mapSize / 2 + 50, this.mapSize / 2 - 50);
      const z = randomRange(-this.mapSize / 2 + 50, this.mapSize / 2 - 50);
      mesh.position.set(x, h / 2, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.buildings.add(mesh);
    }
  }

  private generateTrees(): void {
    for (let i = 0; i < this.treeCount; i++) {
      const trunkGeo = new THREE.CylinderGeometry(0.3, 0.5, randomRange(3, 5), 6);
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x704214 });
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      const foliageGeo = new THREE.ConeGeometry(randomRange(2, 4), randomRange(3, 6), 6);
      const foliageMat = new THREE.MeshStandardMaterial({ color: 0x2f8a2f });
      const foliage = new THREE.Mesh(foliageGeo, foliageMat);
      const g = new THREE.Group();
      g.add(trunk);
      g.add(foliage);
      const x = randomRange(-this.mapSize / 2 + 20, this.mapSize / 2 - 20);
      const z = randomRange(-this.mapSize / 2 + 20, this.mapSize / 2 - 20);
      trunk.position.y = 1.5;
      foliage.position.y = 3.5;
      g.position.set(x, 0, z);
      g.castShadow = true;
      this.trees.add(g);
    }
  }

  private generateProps(): void {
    // rocks
    for (let i = 0; i < 80; i++) {
      const geo = new THREE.DodecahedronGeometry(randomRange(0.5, 3));
      const mat = new THREE.MeshStandardMaterial({ color: 0x777777, roughness: 1 });
      const m = new THREE.Mesh(geo, mat);
      m.position.set(randomRange(-this.mapSize / 2, this.mapSize / 2), 0, randomRange(-this.mapSize / 2, this.mapSize / 2));
      m.castShadow = true;
      this.props.add(m);
    }
  }

  public update(_delta: number): void {
    // placeholder for future dynamic updates (wind, LOD updates...)
  }

  public getHeightAt(x: number, z: number): number {
    if (!this.heightMap || !this.terrain) return 0;
    // simple fallback: sample nearest vertex (approximate)
    const segments = this.terrainSegments;
    const half = this.mapSize / 2;
    const gx = Math.floor(((x + half) / this.mapSize) * segments);
    const gz = Math.floor(((z + half) / this.mapSize) * segments);
    const idx = gz * (segments + 1) + gx;
    if (idx < 0 || idx >= this.heightMap.length) return 0;
    return this.heightMap[idx];
  }

  public isPositionValid(x: number, z: number, radius = 1): boolean {
    // naive check against buildings bounding boxes
    for (const b of this.buildings.children) {
      const box = new THREE.Box3().setFromObject(b);
      if (box.distanceToPoint(new THREE.Vector3(x, 0, z)) < radius + 1) return false;
    }
    return true;
  }

  public getRandomSpawnPoint(): THREE.Vector3 {
    for (let attempt = 0; attempt < 10; attempt++) {
      const x = randomRange(-this.mapSize / 2 + 50, this.mapSize / 2 - 50);
      const z = randomRange(-this.mapSize / 2 + 50, this.mapSize / 2 - 50);
      if (this.isPositionValid(x, z)) {
        const y = this.getHeightAt(x, z) + 2;
        return new THREE.Vector3(x, y, z);
      }
    }
    return new THREE.Vector3(0, (this.getHeightAt(0, 0) || 0) + 2, 0);
  }

  public dispose(): void {
    this.terrain?.geometry.dispose();
    (this.terrain?.material as any)?.dispose?.();
    this.buildings.traverse((c: any) => { if (c.isMesh) { c.geometry?.dispose?.(); c.material?.dispose?.(); } });
    this.trees.traverse((c: any) => { if (c.isMesh) { c.geometry?.dispose?.(); c.material?.dispose?.(); } });
    this.props.traverse((c: any) => { if (c.isMesh) { c.geometry?.dispose?.(); c.material?.dispose?.(); } });
    this.scene.remove(this.buildings, this.trees, this.props, this.terrain as THREE.Object3D);
  }
}
import * as THREE from 'three';
import SimplexNoise from 'simplex-noise';
import AssetLoader from './AssetLoader';
import MaterialLibrary from './MaterialLibrary';
import { GAME_CONFIG } from '@/shared/constants';

export default class World {
  scene: THREE.Scene;
  assetLoader: AssetLoader;
  materialLibrary: MaterialLibrary;
  terrain: THREE.Mesh | null = null;
  buildings: THREE.Group = new THREE.Group();
  trees: THREE.InstancedMesh | null = null;
  rocks: THREE.InstancedMesh | null = null;
  props: THREE.Group = new THREE.Group();
  mapSize: number;
  noise: SimplexNoise;

  constructor(scene: THREE.Scene, assetLoader: AssetLoader, materialLibrary: MaterialLibrary) {
    this.scene = scene;
    this.assetLoader = assetLoader;
    this.materialLibrary = materialLibrary;
    this.mapSize = (GAME_CONFIG && GAME_CONFIG.MAP_SIZE) || 1000;
    this.noise = new SimplexNoise();
    this.scene.add(this.buildings);
    this.scene.add(this.props);
  }

  async generate(): Promise<void> {
    this.generateTerrain();
    this.generateBuildings();
    this.generateTrees();
    this.generateRocks();
  }

  generateTerrain(): void {
    const segments = 128;
    const geometry = new THREE.PlaneGeometry(this.mapSize, this.mapSize, segments, segments);
    const pos = geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const height = this.multiOctaveNoise(x * 0.01, y * 0.01);
      pos.setZ(i, height);
    }
    geometry.computeVertexNormals();
    const material = this.materialLibrary.getMaterial('grass') as THREE.Material;
    this.terrain = new THREE.Mesh(geometry, material as any);
    this.terrain.rotation.x = -Math.PI / 2;
    (this.terrain as any).receiveShadow = true;
    this.scene.add(this.terrain);
  }

  multiOctaveNoise(x: number, y: number): number {
    // 3 octaves
    const o1 = this.noise.noise2D(x * 1, y * 1) * 20;
    const o2 = this.noise.noise2D(x * 3, y * 3) * 5;
    const o3 = this.noise.noise2D(x * 8, y * 8) * 1;
    return o1 + o2 + o3;
  }

  generateBuildings(): void {
    const count = 24;
    for (let i = 0; i < count; i++) {
      const group = new THREE.Group();
      const w = 5 + Math.random() * 15;
      const h = 4 + Math.random() * 20;
      const d = 5 + Math.random() * 15;
      const geom = new THREE.BoxGeometry(w, h, d);
      const mat = this.materialLibrary.getMaterial('concrete');
      const mesh = new THREE.Mesh(geom, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.position.set((Math.random() - 0.5) * this.mapSize * 0.8, h / 2, (Math.random() - 0.5) * this.mapSize * 0.8);
      group.add(mesh);
      this.buildings.add(group);
    }
  }

  generateTrees(): void {
    const treeGeom = new THREE.ConeGeometry(2, 6, 8);
    const trunkGeom = new THREE.CylinderGeometry(0.3, 0.5, 3, 6);
    const material = this.materialLibrary.getMaterial('grass') as any;
    // simple instanced approach: use a single low-poly tree (cone + trunk merged) is omitted for brevity
    const count = 500;
    const instGeom = new THREE.BoxGeometry(1, 1, 1);
    const instanced = new THREE.InstancedMesh(instGeom, material as any, count);
    instanced.castShadow = true;
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * this.mapSize;
      const z = (Math.random() - 0.5) * this.mapSize;
      const y = 0;
      const m = new THREE.Object3D();
      m.position.set(x, y, z);
      m.scale.setScalar(0.8 + Math.random() * 1.4);
      m.updateMatrix();
      instanced.setMatrixAt(i, m.matrix);
    }
    this.trees = instanced;
    this.scene.add(instanced);
  }

  generateRocks(): void {
    const count = 200;
    const geom = new THREE.IcosahedronGeometry(1, 0);
    const mat = this.materialLibrary.getMaterial('rock') as any;
    const inst = new THREE.InstancedMesh(geom, mat, count);
    inst.castShadow = true;
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * this.mapSize;
      const z = (Math.random() - 0.5) * this.mapSize;
      const m = new THREE.Object3D();
      m.position.set(x, 0.1 + Math.random() * 2, z);
      m.scale.setScalar(0.5 + Math.random() * 2);
      m.updateMatrix();
      inst.setMatrixAt(i, m.matrix);
    }
    this.rocks = inst;
    this.scene.add(inst);
  }

  update(delta: number): void {
    // animate water/trees in future
  }

  dispose(): void {
    if (this.terrain) {
      // @ts-ignore
      this.terrain.geometry.dispose();
      // @ts-ignore
      (this.terrain.material as THREE.Material).dispose();
      this.scene.remove(this.terrain);
      this.terrain = null;
    }
    this.buildings.children.forEach((c) => this.scene.remove(c));
    if (this.trees) {
      // @ts-ignore
      this.trees.geometry.dispose();
      // @ts-ignore
      (this.trees.material as THREE.Material).dispose();
      this.scene.remove(this.trees);
      this.trees = null;
    }
    if (this.rocks) {
      // @ts-ignore
      this.rocks.geometry.dispose();
      // @ts-ignore
      (this.rocks.material as THREE.Material).dispose();
      this.scene.remove(this.rocks);
      this.rocks = null;
    }
  }

  getTerrainHeightAt(_x: number, _z: number): number {
    // simple placeholder: use noise function for height
    return this.multiOctaveNoise(_x * 0.01, _z * 0.01);
  }

  isPositionValid(x: number, z: number, _radius = 1): boolean {
    // naive bounds check
    const half = this.mapSize / 2;
    return x > -half && x < half && z > -half && z < half;
  }

  getRandomSpawnPoint(): THREE.Vector3 {
    let x = (Math.random() - 0.5) * this.mapSize;
    let z = (Math.random() - 0.5) * this.mapSize;
    const y = this.getTerrainHeightAt(x, z);
    return new THREE.Vector3(x, y + 2, z);
  }
}
