/**
 * shared/types.ts - Building System type definitions
 * Add to existing types file with these new definitions
 */

// Building piece types
export type BuildingType = 'wall' | 'floor' | 'ramp' | 'roof';

export type Surface = 'ground' | 'wall' | 'floor';

// Building piece network data
export interface BuildingPieceData {
  id: string;
  type: BuildingType;
  position: {
    x: number;
    y: number;
    z: number;
  };
  rotation: number;
  ownerId: string;
  health: number;
  createdAt: number;
}

// Building event from client to server
export interface BuildEvent {
  type: BuildingType;
  position: {
    x: number;
    y: number;
    z: number;
  };
  rotation: number;
  ownerId: string;
}

// Build destroy event
export interface BuildDestroyEvent {
  pieceId: string;
  damage: number;
  ownerId: string;
  destroyedBy?: string;
}

// Harvest event
export interface HarvestEvent {
  objectId: string;
  objectType: 'tree' | 'crate';
  harvesterId: string;
  amount: number;
}

// Material data for UI/network
export interface MaterialData {
  wood: number;
  maxWood: number;
}

// Building piece preview data
export interface BuildingPiecePreview {
  type: BuildingType;
  position: {
    x: number;
    y: number;
    z: number;
  };
  rotation: number;
  isValid: boolean;
}

// Game message types (add to existing MessageType enum)
export enum BuildingMessageType {
  PIECE_BUILT = 'piece_built',
  PIECE_DESTROYED = 'piece_destroyed',
  PIECE_DAMAGED = 'piece_damaged',
  OBJECT_HARVESTED = 'object_harvested',
  MATERIALS_COLLECTED = 'materials_collected',
  MATERIALS_UPDATE = 'materials_update',
}

// Player state additions
export interface PlayerMaterials {
  wood: number;
  maxWood: number;
}

// Harvestable object in world
export interface HarvestableObjectData {
  id: string;
  type: 'tree' | 'crate';
  position: {
    x: number;
    y: number;
    z: number;
  };
  health: number;
  maxHealth: number;
}
