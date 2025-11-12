import * as THREE from 'three';
import { BuildingPieceBase } from './BuildingPieceBase';
import type { BuildingType } from '@/shared/types';

/**
 * Wall piece - vertical protection
 * Dimensions: 1m wide × 3m tall × 0.2m deep
 */
export class Wall extends BuildingPieceBase {
  constructor(position: THREE.Vector3, rotation: number, ownerId: string) {
    // Assuming BuildingType enum has WALL value
    super('wall' as BuildingType, position, rotation, ownerId);
  }

  createGeometry(): THREE.BufferGeometry {
    // 1m wide, 3m tall, 0.2m deep
    return new THREE.BoxGeometry(1.0, 3.0, 0.2);
  }

  getCollisionBox(): THREE.Box3 {
    const box = new THREE.Box3();
    const halfWidth = 0.5;
    const halfHeight = 1.5;
    const halfDepth = 0.1;

    const min = new THREE.Vector3(
      this.position.x - halfWidth,
      this.position.y - halfHeight,
      this.position.z - halfDepth
    );
    const max = new THREE.Vector3(
      this.position.x + halfWidth,
      this.position.y + halfHeight,
      this.position.z + halfDepth
    );

    box.setFromPoints([min, max]);
    return box;
  }

  canPlaceOn(surface: 'ground' | 'wall' | 'floor'): boolean {
    // Walls can be placed on ground or floor
    return surface === 'ground' || surface === 'floor';
  }
}
