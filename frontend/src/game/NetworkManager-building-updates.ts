/**
 * NetworkManager.ts updates for Building System integration
 * NOTE: Merge these changes into existing NetworkManager.ts file
 * 
 * Key additions:
 * - Send build_piece events to server
 * - Send destroy events for building damage
 * - Send harvest events for resource collection
 * - Listen for piece_built, piece_destroyed, object_harvested events
 */

import type { BuildEvent, BuildDestroyEvent, HarvestEvent } from '@/shared/types';

/**
 * NetworkManager class additions
 */
export class NetworkManagerUpdates {
  /**
   * Send build event to server
   */
  sendBuildEvent(buildData: BuildEvent): void {
    this.socket?.emit('build_piece', {
      type: buildData.type,
      position: buildData.position,
      rotation: buildData.rotation,
      ownerId: buildData.ownerId,
    });
  }

  /**
   * Send build destroy event (from combat/damage)
   */
  sendBuildDestroyEvent(pieceId: string, damage: number, destroyedBy?: string): void {
    this.socket?.emit('destroy_piece', {
      pieceId,
      damage,
      destroyedBy: destroyedBy || this.playerId,
    });
  }

  /**
   * Send harvest event
   */
  sendHarvestEvent(objectId: string, objectType: 'tree' | 'crate', amount: number): void {
    this.socket?.emit('harvest_object', {
      objectId,
      objectType,
      amount,
    });
  }

  /**
   * Add these event listeners in setupSocketListeners() or initialize()
   */
  setupBuildingEventListeners(): void {
    // Listen for piece built events
    this.socket?.on('piece_built', (data: any) => {
      this.eventEmitter?.emit('network:piece-built', {
        piece: data.piece,
        playerId: data.playerId,
      });
    });

    // Listen for piece destroyed events
    this.socket?.on('piece_destroyed', (data: any) => {
      this.eventEmitter?.emit('network:piece-destroyed', {
        pieceId: data.pieceId,
        destroyedBy: data.destroyedBy,
      });
    });

    // Listen for piece damaged events
    this.socket?.on('piece_damaged', (data: any) => {
      this.eventEmitter?.emit('network:piece-damaged', {
        pieceId: data.pieceId,
        damage: data.damage,
        health: data.health,
        destroyedBy: data.destroyedBy,
      });
    });

    // Listen for object harvested events
    this.socket?.on('object_harvested', (data: any) => {
      this.eventEmitter?.emit('network:object-harvested', {
        objectId: data.objectId,
        objectType: data.objectType,
        playerId: data.playerId,
        amount: data.amount,
      });
    });

    // Listen for materials update
    this.socket?.on('materials_update', (data: any) => {
      this.eventEmitter?.emit('network:materials-updated', {
        playerId: data.playerId,
        materials: data.materials,
      });
    });

    // Listen for materials collected
    this.socket?.on('materials_collected', (data: any) => {
      this.eventEmitter?.emit('network:materials-collected', {
        playerId: data.playerId,
        amount: data.amount,
        type: data.type || 'wood',
      });
    });
  }

  /**
   * Get all pieces from server
   */
  requestBuildingPieces(): void {
    this.socket?.emit('get_building_pieces', {}, (response: any) => {
      this.eventEmitter?.emit('network:building-pieces', response.pieces);
    });
  }

  /**
   * Integration points in main NetworkManager:
   * 
   * 1. In constructor or initialize():
   *    - Call setupBuildingEventListeners()
   * 
   * 2. Add these public methods:
   *    - sendBuildEvent(buildData: BuildEvent)
   *    - sendBuildDestroyEvent(pieceId, damage, destroyedBy)
   *    - sendHarvestEvent(objectId, objectType, amount)
   *    - requestBuildingPieces()
   * 
   * 3. In setupSocketListeners() or similar:
   *    - Register listeners for:
   *      - piece_built
   *      - piece_destroyed
   *      - piece_damaged
   *      - object_harvested
   *      - materials_update
   *      - materials_collected
   * 
   * 4. Emit events on eventEmitter for:
   *    - 'network:piece-built'
   *    - 'network:piece-destroyed'
   *    - 'network:piece-damaged'
   *    - 'network:object-harvested'
   *    - 'network:materials-updated'
   *    - 'network:materials-collected'
   */
}

/**
 * Type definitions for events
 */
export interface BuildEventPayload {
  type: string;
  position: { x: number; y: number; z: number };
  rotation: number;
  ownerId: string;
}

export interface DestroyEventPayload {
  pieceId: string;
  damage: number;
  destroyedBy: string;
}

export interface HarvestEventPayload {
  objectId: string;
  objectType: 'tree' | 'crate';
  amount: number;
}

export interface PieceBuiltData {
  piece: any; // BuildingPieceData
  playerId: string;
}

export interface PieceDestroyedData {
  pieceId: string;
  destroyedBy: string;
}

export interface PieceDamagedData {
  pieceId: string;
  damage: number;
  health: number;
  destroyedBy: string;
}

export interface ObjectHarvestedData {
  objectId: string;
  objectType: 'tree' | 'crate';
  playerId: string;
  amount: number;
}

export interface MaterialsUpdatedData {
  playerId: string;
  materials: number;
}

export interface MaterialsCollectedData {
  playerId: string;
  amount: number;
  type: string;
}
