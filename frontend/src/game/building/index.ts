/**
 * Building pieces barrel export
 * Factory and type exports for all building piece types
 */

import { Wall } from './Wall';
import { Floor } from './Floor';
import { Ramp } from './Ramp';
import { Roof } from './Roof';
import { BuildingPieceBase } from './BuildingPieceBase';
import type { BuildingType } from '@/shared/types';
import * as THREE from 'three';

export { BuildingPieceBase, Wall, Floor, Ramp, Roof };

/**
 * Factory function to create building pieces by type
 */
export function createBuildingPiece(
  type: BuildingType,
  position: THREE.Vector3,
  rotation: number,
  ownerId: string
): BuildingPieceBase {
  switch (type) {
    case 'wall':
      return new Wall(position, rotation, ownerId);
    case 'floor':
      return new Floor(position, rotation, ownerId);
    case 'ramp':
      return new Ramp(position, rotation, ownerId);
    case 'roof':
      return new Roof(position, rotation, ownerId);
    default:
      throw new Error(`Unknown building piece type: ${type}`);
  }
}

/**
 * Get piece type from string (case-insensitive)
 */
export function getPieceType(typeString: string): BuildingType {
  const normalized = typeString.toLowerCase();
  if (normalized === 'wall') return 'wall' as BuildingType;
  if (normalized === 'floor') return 'floor' as BuildingType;
  if (normalized === 'ramp') return 'ramp' as BuildingType;
  if (normalized === 'roof') return 'roof' as BuildingType;
  throw new Error(`Invalid piece type: ${typeString}`);
}

/**
 * Get piece dimensions by type
 */
export const PIECE_TYPES = {
  wall: {
    name: 'Wall',
    description: 'Vertical protection',
    width: 1,
    height: 3,
    depth: 0.2,
  },
  floor: {
    name: 'Floor',
    description: 'Horizontal platform',
    width: 1,
    height: 0.2,
    depth: 1,
  },
  ramp: {
    name: 'Ramp',
    description: 'Angled slope for mobility',
    width: 1,
    height: 3,
    depth: 1,
  },
  roof: {
    name: 'Roof',
    description: 'Sloped protective covering',
    width: 1,
    height: 0.5,
    depth: 1,
  },
} as const;
