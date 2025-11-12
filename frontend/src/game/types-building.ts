/**
 * frontend/src/game/types.ts - Building System TypeScript interfaces
 * Add these to existing game types file
 */

import type { BuildingType, Surface } from '@/shared/types';

/**
 * Building System Configuration
 */
export interface BuildingSystemConfig {
  buildDistance: number;
  gridSize: number;
  maxBuildHeight: number;
  maxPiecesPerPlayer: number;
  previewOpacity: number;
  validColor: number;
  invalidColor: number;
}

/**
 * Building System State
 */
export interface BuildingSystemState {
  isBuildMode: boolean;
  selectedType: BuildingType;
  canPlace: boolean;
  previewPosition: THREE.Vector3 | null;
  placedPieceCount: number;
}

/**
 * Building Piece Display Data (for UI/rendering)
 */
export interface BuildingPieceDisplay {
  id: string;
  type: BuildingType;
  position: {
    x: number;
    y: number;
    z: number;
  };
  rotation: number;
  health: number;
  maxHealth: number;
  ownerId: string;
  isOwned: boolean;
  healthPercentage: number;
}

/**
 * Harvest State
 */
export interface HarvestState {
  isHarvesting: boolean;
  progress: number;
  currentTarget: HarvestableObject | null;
  targetId: string | null;
}

/**
 * Harvestable Object Data
 */
export interface HarvestableObject {
  id: string;
  type: 'tree' | 'crate';
  position: {
    x: number;
    y: number;
    z: number;
  };
  health: number;
  maxHealth: number;
  lastDamage: number;
  ownerId?: string;
}

/**
 * Material Settings
 */
export interface MaterialSettings {
  maxMaterials: number;
  harvestDistance: number;
  harvestRate: number; // Progress per second
  treeHealth: number;
  treeYield: number;
  crateHealth: number;
  crateYield: number;
  pickaxeDamage: number;
}

/**
 * Building UI State
 */
export interface BuildingUIState {
  isBuildMode: boolean;
  selectedType: BuildingType;
  materials: number;
  maxMaterials: number;
  canPlace: boolean;
  errorMessage: string | null;
  isHarvesting: boolean;
  harvestProgress: number;
}

/**
 * Building Event Data
 */
export interface BuildingEventData {
  type: string;
  data: any;
  timestamp: number;
}

/**
 * Piece Placement Validation Result
 */
export interface PlacementValidation {
  isValid: boolean;
  reasons: string[];
  canAfford: boolean;
  distanceOk: boolean;
  collisionFree: boolean;
  surfaceOk: boolean;
  heightOk: boolean;
}

/**
 * Building Stats (for debugging/UI)
 */
export interface BuildingStats {
  totalPieces: number;
  playerPieces: number;
  materialsUsed: number;
  materialsAvailable: number;
  harvestedAmount: number;
}

/**
 * Network Building Events
 */
export interface NetworkBuildingEvent {
  type: 'piece_built' | 'piece_destroyed' | 'piece_damaged' | 'object_harvested';
  playerId: string;
  data: any;
  timestamp: number;
}

/**
 * Building System Debug Info
 */
export interface BuildingDebugInfo {
  systemActive: boolean;
  buildMode: boolean;
  selectedPiece: BuildingType;
  previewValid: boolean;
  previewPosition: THREE.Vector3 | null;
  playerMaterials: number;
  placedPieceCount: number;
  nearbyPieces: BuildingPieceDisplay[];
  harvestTargets: HarvestableObject[];
}
