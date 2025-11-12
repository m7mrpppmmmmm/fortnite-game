import * as THREE from 'three';
import { BuildingPieceBase } from './BuildingPieceBase';
import type { BuildingType } from '@/shared/types';

/**
 * Roof piece - sloped protective covering
 * Dimensions: 1m wide × 0.5m tall (peak) × 1m deep (pyramid)
 */
export class Roof extends BuildingPieceBase {
  constructor(position: THREE.Vector3, rotation: number, ownerId: string) {
    super('roof' as BuildingType, position, rotation, ownerId);
  }

  createGeometry(): THREE.BufferGeometry {
    // Create a pyramid-shaped roof
    const geometry = new THREE.BufferGeometry();

    const vertices = new Float32Array([
      // Base corners
      -0.5, 0, -0.5,   // 0: back-left
      0.5, 0, -0.5,    // 1: back-right
      0.5, 0, 0.5,     // 2: front-right
      -0.5, 0, 0.5,    // 3: front-left
      // Peak (center top)
      0, 0.5, 0,       // 4: peak
    ]);

    const indices = new Uint32Array([
      // Base
      0, 2, 1,
      0, 3, 2,
      // Front slope
      3, 4, 2,
      // Back slope
      1, 4, 0,
      // Left slope
      0, 4, 3,
      // Right slope
      2, 4, 1,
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
      this.position.y + 0.5,
      this.position.z + 0.5
    );

    box.setFromPoints([min, max]);
    return box;
  }

  canPlaceOn(surface: 'ground' | 'wall' | 'floor'): boolean {
    // Roofs can only be placed on walls (must be supported from below)
    return surface === 'wall';
  }

  /**
   * Override validatePlacement for roof-specific rules
   * Roofs require support from below
   */
  validatePlacement(nearbyPieces: any[]): boolean {
    const baseValidation = super.validatePlacement(nearbyPieces);
    if (!baseValidation) return false;

    // Check that there's a wall piece directly below
    const basePosition = new THREE.Vector3(
      this.gridPosition.x,
      this.gridPosition.y - 1,
      this.gridPosition.z
    );

    const supportFound = nearbyPieces.some(piece => {
      return (
        piece.gridPosition.x === basePosition.x &&
        piece.gridPosition.y === basePosition.y &&
        piece.gridPosition.z === basePosition.z &&
        piece.type === 'wall'
      );
    });

    return supportFound;
  }
}
