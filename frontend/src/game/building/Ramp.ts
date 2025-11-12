import * as THREE from 'three';
import { BuildingPieceBase } from './BuildingPieceBase';
import type { BuildingType } from '@/shared/types';

/**
 * Ramp piece - angled slope for vertical mobility
 * Dimensions: 1m wide × 3m tall × 1m deep (angled)
 */
export class Ramp extends BuildingPieceBase {
  constructor(position: THREE.Vector3, rotation: number, ownerId: string) {
    super('ramp' as BuildingType, position, rotation, ownerId);
  }

  createGeometry(): THREE.BufferGeometry {
    // Create an angled ramp geometry
    // Base: 1m wide, extends 1m forward, angles up 1m
    const geometry = new THREE.BufferGeometry();

    const vertices = new Float32Array([
      // Front bottom-left
      -0.5, 0, 0.5,
      // Front bottom-right
      0.5, 0, 0.5,
      // Back top-left
      -0.5, 1, -0.5,
      // Back top-right
      0.5, 1, -0.5,
      // Front top-left
      -0.5, 1, 0.5,
      // Front top-right
      0.5, 1, 0.5,
      // Back bottom-left
      -0.5, 0, -0.5,
      // Back bottom-right
      0.5, 0, -0.5,
    ]);

    const indices = new Uint32Array([
      // Front face (vertical)
      0, 4, 1,
      1, 4, 5,
      // Back face (vertical)
      6, 7, 2,
      7, 3, 2,
      // Left face (angled)
      0, 6, 2,
      0, 2, 4,
      // Right face (angled)
      1, 5, 3,
      1, 3, 7,
      // Bottom
      0, 1, 7,
      0, 7, 6,
      // Top
      4, 3, 5,
      4, 2, 3,
    ]);

    geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    geometry.setIndex(new THREE.BufferAttribute(indices, 1));
    geometry.computeVertexNormals();

    return geometry;
  }

  getCollisionBox(): THREE.Box3 {
    const box = new THREE.Box3();
    const min = new THREE.Vector3(
      this.position.x - 0.5,
      this.position.y,
      this.position.z - 0.5
    );
    const max = new THREE.Vector3(
      this.position.x + 0.5,
      this.position.y + 1.0,
      this.position.z + 0.5
    );

    box.setFromPoints([min, max]);
    return box;
  }

  canPlaceOn(surface: 'ground' | 'wall' | 'floor'): boolean {
    // Ramps can be placed on ground or floor
    return surface === 'ground' || surface === 'floor';
  }
}
