import * as THREE from 'three';
import { BufferGeometryUtils } from 'three/examples/jsm/utils/BufferGeometryUtils';

export function createBuilding(width: number, height: number, depth: number, type: 'house' | 'warehouse' | 'tower' = 'house'): THREE.Group {
  const g = new THREE.Group();
  const geom = new THREE.BoxGeometry(width, height, depth);
  const mat = new THREE.MeshStandardMaterial({ color: 0x888888 });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  return g;
}

export function createTree(trunkHeight = 5, crownRadius = 3): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, trunkHeight), new THREE.MeshStandardMaterial({ color: 0x8b5a2b }));
  trunk.position.y = trunkHeight / 2;
  const crown = new THREE.Mesh(new THREE.ConeGeometry(crownRadius, crownRadius * 2, 8), new THREE.MeshStandardMaterial({ color: 0x2e8b57 }));
  crown.position.y = trunkHeight + crownRadius / 2;
  g.add(trunk, crown);
  return g;
}

export function createRock(size = 1): THREE.Mesh {
  const geom = new THREE.IcosahedronGeometry(size, 0);
  // perturb vertices slightly
  const pos = geom.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    pos.setX(i, pos.getX(i) + (Math.random() - 0.5) * 0.1);
    pos.setY(i, pos.getY(i) + (Math.random() - 0.5) * 0.1);
    pos.setZ(i, pos.getZ(i) + (Math.random() - 0.5) * 0.1);
  }
  geom.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: 0x666666, roughness: 0.9 });
  return new THREE.Mesh(geom, mat);
}

export function createLootBox(size = 1): THREE.Mesh {
  const geom = new THREE.BoxGeometry(size, size, size);
  const mat = new THREE.MeshStandardMaterial({ color: 0x8b4513, emissive: 0x222222 });
  return new THREE.Mesh(geom, mat);
}

export function applyNoise(geometry: THREE.BufferGeometry, scale = 0.1, strength = 1): void {
  const pos = geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    pos.setX(i, pos.getX(i) + (Math.random() - 0.5) * strength * scale);
    pos.setY(i, pos.getY(i) + (Math.random() - 0.5) * strength * scale);
    pos.setZ(i, pos.getZ(i) + (Math.random() - 0.5) * strength * scale);
  }
  geometry.attributes.position.needsUpdate = true;
  geometry.computeVertexNormals();
}

export function mergeGeometries(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry {
  // @ts-ignore - BufferGeometryUtils typing may not be available in environment
  return BufferGeometryUtils.mergeBufferGeometries(geometries, false) as THREE.BufferGeometry;
}

export function createInstancedMesh(geometry: THREE.BufferGeometry, material: THREE.Material, count: number): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.castShadow = true;
  return mesh;
}

export function disposeObject(object: THREE.Object3D): void {
  object.traverse((child: any) => {
    if (child.isMesh) {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
        else child.material.dispose();
      }
    }
  });
  if (object.parent) object.parent.remove(object);
}
