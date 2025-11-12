import * as THREE from 'three';
import AssetLoader from './AssetLoader';

export default class MaterialLibrary {
  assetLoader: AssetLoader;
  materials: Map<string, THREE.Material> = new Map();

  constructor(assetLoader: AssetLoader) {
    this.assetLoader = assetLoader;
    this.createBasicMaterials();
  }

  createBasicMaterials(): void {
    const grass = new THREE.MeshStandardMaterial({ color: 0x3a7d44, roughness: 0.9, metalness: 0.0 });
    this.materials.set('grass', grass);
    const dirt = new THREE.MeshStandardMaterial({ color: 0x8b7355, roughness: 0.95, metalness: 0.0 });
    this.materials.set('dirt', dirt);
    const rock = new THREE.MeshStandardMaterial({ color: 0x808080, roughness: 0.85, metalness: 0.1 });
    this.materials.set('rock', rock);
    const concrete = new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.8, metalness: 0.2 });
    this.materials.set('concrete', concrete);
    const water = new THREE.MeshStandardMaterial({ color: 0x1e90ff, transparent: true, opacity: 0.7, roughness: 0.1, metalness: 0.1 });
    this.materials.set('water', water);
  }

  getMaterial(name: string): THREE.Material {
    const m = this.materials.get(name);
    if (!m) return new THREE.MeshStandardMaterial({ color: 0x777777 });
    return (m as THREE.Material).clone();
  }

  createEmissiveMaterial(color: number, intensity = 1.0) {
    return new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity });
  }

  dispose(): void {
    this.materials.forEach((m) => m.dispose());
    this.materials.clear();
  }
}
