import * as THREE from 'three';
import { BuildingPieceBase } from './BuildingPieceBase';
import type { BuildingType } from '@/shared/types';

/**
 * Floor piece - horizontal platform
 * Dimensions: 1m wide × 0.2m tall × 1m deep
 */
export class Floor extends BuildingPieceBase {
  constructor(position: THREE.Vector3, rotation: number, ownerId: string) {
    super('floor' as BuildingType, position, rotation, ownerId);
  }

  createGeometry(): THREE.BufferGeometry {
    // 1m wide, 0.2m tall, 1m deep
    return new THREE.BoxGeometry(1.0, 0.2, 1.0);
  }

  getCollisionBox(): THREE.Box3 {
    const box = new THREE.Box3();
    const halfWidth = 0.5;
    const halfHeight = 0.1;
    const halfDepth = 0.5;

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
    // Floors can be placed on ground or walls (for elevated platforms)
    return surface === 'ground' || surface === 'wall';
  }
}
