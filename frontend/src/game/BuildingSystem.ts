import * as THREE from 'three';
import { createBuildingPiece } from './building';
import type { BuildingPieceBase } from './building';
import type { BuildingType } from '@/shared/types';
import { BUILDING_CONFIG, BUILDING_COSTS } from '@/shared/constants';
import type { Player } from './Player';
import type { PhysicsEngine } from './PhysicsEngine';
import type { NetworkManager } from './NetworkManager';
import { EventEmitter } from 'events';

/**
 * BuildingSystem - Core building management engine
 * Handles placement validation, preview system, grid snapping, and piece management
 */
export class BuildingSystem extends EventEmitter {
  private camera: THREE.Camera;
  private scene: THREE.Scene;
  private player: Player;
  private physicsEngine: PhysicsEngine;
  private networkManager: NetworkManager;

  // Piece management
  private placedPieces: Map<string, BuildingPieceBase> = new Map();
  private previewPiece: BuildingPieceBase | null = null;
  private previewObjectPool: BuildingPieceBase[] = [];

  // Building state
  private isBuildMode = false;
  private selectedPieceType: BuildingType = 'wall' as BuildingType;
  private buildDistance = BUILDING_CONFIG.BUILD_DISTANCE;
  private gridSize = BUILDING_CONFIG.GRID_SIZE;
  private maxBuildHeight = BUILDING_CONFIG.MAX_BUILD_HEIGHT;

  // Spatial grid for O(1) lookups
  private spatialGrid: Map<string, Set<string>> = new Map();
  private readonly GRID_CELL_SIZE = 5; // 5m cells for spatial partitioning

  // Raycaster for placement detection
  private raycaster = new THREE.Raycaster();
  private mouse = new THREE.Vector2();

  constructor(
    camera: THREE.Camera,
    scene: THREE.Scene,
    player: Player,
    physicsEngine: PhysicsEngine,
    networkManager: NetworkManager
  ) {
    super();
    this.camera = camera;
    this.scene = scene;
    this.player = player;
    this.physicsEngine = physicsEngine;
    this.networkManager = networkManager;

    this.initializePreviewPool();
  }

  /**
   * Initialize object pool for preview pieces (reusable for performance)
   */
  private initializePreviewPool(): void {
    const types: BuildingType[] = ['wall', 'floor', 'ramp', 'roof'] as BuildingType[];
    for (const type of types) {
      for (let i = 0; i < 2; i++) {
        const piece = createBuildingPiece(
          type,
          new THREE.Vector3(),
          0,
          'preview'
        );
        piece.setPreviewMode(true, true);
        this.previewObjectPool.push(piece);
      }
    }
  }

  /**
   * Toggle build mode on/off
   */
  toggleBuildMode(): void {
    this.isBuildMode = !this.isBuildMode;
    if (!this.isBuildMode && this.previewPiece) {
      this.removePreviewPiece();
    }
    this.emit('building:mode-enabled', this.isBuildMode);
  }

  /**
   * Select active piece type (F1-F4 keys)
   */
  selectPieceType(type: BuildingType): void {
    this.selectedPieceType = type;
    if (this.previewPiece) {
      this.removePreviewPiece();
    }
    this.emit('building:type-selected', type);
  }

  /**
   * Main update loop - called every frame
   * Updates preview piece position based on camera raycasting
   */
  update(delta: number, camera: THREE.Camera): void {
    if (!this.isBuildMode) return;

    // Perform raycast from camera
    this.raycaster.setFromCamera(this.mouse, camera);

    // Collect all raycastable objects (terrain, buildings, etc)
    const terrain = this.scene.getObjectByName('terrain');
    const buildingObjects = Array.from(this.placedPieces.values()).map(p => p.mesh);

    const raycastObjects = [
      ...(terrain ? [terrain] : []),
      ...buildingObjects,
    ];

    const intersects = this.raycaster.intersectObjects(raycastObjects);

    if (intersects.length > 0) {
      const intersection = intersects[0];
      const hitPoint = intersection.point;

      // Get surface type from intersection
      const surface = this.getSurfaceType(intersection.object, intersection.face);

      // Snap to grid and create preview
      const gridPosition = this.snapToGrid(hitPoint, surface);

      // Update or create preview piece
      if (!this.previewPiece || this.previewPiece.type !== this.selectedPieceType) {
        this.removePreviewPiece();
        this.createPreviewPiece(gridPosition);
      } else {
        this.previewPiece.position.copy(gridPosition);
      }

      // Validate placement
      const isValid = this.validatePlacement(gridPosition, this.selectedPieceType);
      this.previewPiece?.setPreviewMode(true, isValid);
    } else if (this.previewPiece) {
      this.removePreviewPiece();
    }
  }

  /**
   * Snap world position to grid
   */
  private snapToGrid(position: THREE.Vector3, surface: string): THREE.Vector3 {
    const gridSize = this.gridSize;
    let snappedPos = new THREE.Vector3(
      Math.round(position.x / gridSize) * gridSize,
      Math.round(position.y / gridSize) * gridSize,
      Math.round(position.z / gridSize) * gridSize
    );

    // Clamp height
    snappedPos.y = Math.min(snappedPos.y, this.maxBuildHeight);

    return snappedPos;
  }

  /**
   * Get surface type from raycast hit
   */
  private getSurfaceType(object: THREE.Object3D, face?: THREE.Face): string {
    if (object.name === 'terrain') {
      return 'ground';
    }
    // Check if it's a wall piece
    if (object.userData?.pieceType === 'wall') {
      return 'wall';
    }
    // Check if it's a floor piece
    if (object.userData?.pieceType === 'floor') {
      return 'floor';
    }
    return 'ground';
  }

  /**
   * Validate piece placement
   */
  private validatePlacement(position: THREE.Vector3, type: BuildingType): boolean {
    // Check material cost
    const cost = BUILDING_COSTS[type] || BUILDING_COSTS['wall'];
    if (this.player.materials < cost) {
      return false;
    }

    // Check build distance from player
    const distance = this.player.position.distanceTo(position);
    if (distance > this.buildDistance) {
      return false;
    }

    // Check collision with existing pieces
    const nearby = this.getNearbyPieces(position);
    for (const piece of nearby) {
      if (this.checkCollision(position, piece)) {
        return false;
      }
    }

    // Check piece-specific placement rules
    const piece = createBuildingPiece(type, position, 0, this.player.id);
    const surface = this.getSurfaceType(this.scene.getObjectByName('terrain')!);
    if (!piece.canPlaceOn(surface)) {
      piece.dispose();
      return false;
    }

    piece.dispose();
    return true;
  }

  /**
   * Create preview piece from pool
   */
  private createPreviewPiece(position: THREE.Vector3): void {
    let preview = this.previewObjectPool.find(p => !p.mesh.visible);

    if (!preview) {
      preview = createBuildingPiece(
        this.selectedPieceType,
        position,
        0,
        'preview'
      );
      preview.setPreviewMode(true, true);
      this.previewObjectPool.push(preview);
    } else {
      // Reuse piece from pool
      preview.position.copy(position);
      preview.mesh.visible = true;
    }

    this.previewPiece = preview;
    if (!preview.mesh.parent) {
      this.scene.add(preview.mesh);
    }
  }

  /**
   * Remove preview piece
   */
  private removePreviewPiece(): void {
    if (this.previewPiece) {
      this.previewPiece.mesh.visible = false;
      this.previewPiece = null;
    }
  }

  /**
   * Place piece at current preview location
   */
  placePiece(): void {
    if (!this.isBuildMode || !this.previewPiece) return;

    const type = this.selectedPieceType;
    const cost = BUILDING_COSTS[type] || BUILDING_COSTS['wall'];

    if (this.player.materials < cost) {
      this.emit('building:error', 'Not enough materials');
      return;
    }

    // Create actual piece
    const piece = createBuildingPiece(
      type,
      this.previewPiece.position.clone(),
      this.previewPiece.rotation.z,
      this.player.id
    );

    // Add to scene and storage
    this.scene.add(piece.mesh);
    this.placedPieces.set(piece.id, piece);

    // Update spatial grid
    this.updateSpatialGrid(piece, true);

    // Add physics collider
    this.physicsEngine.addBuildingCollider(piece.id, piece.getCollisionBox(), 'static');

    // Deduct materials from player
    this.player.useMaterials(cost);

    // Network sync
    this.networkManager.sendBuildEvent({
      type,
      position: piece.position,
      rotation: piece.rotation.z,
      ownerId: this.player.id,
    });

    this.emit('building:piece-placed', { type, position: piece.position });

    // Recreate preview for next piece
    this.update(0, this.camera);
  }

  /**
   * Rotate current preview piece 90 degrees
   */
  rotatePiece(): void {
    if (this.previewPiece) {
      this.previewPiece.rotate90();
    }
  }

  /**
   * Handle remotely built piece (network sync)
   */
  handleRemoteBuild(buildData: any): void {
    const piece = createBuildingPiece(
      buildData.type,
      new THREE.Vector3(buildData.position.x, buildData.position.y, buildData.position.z),
      buildData.rotation,
      buildData.ownerId
    );

    this.scene.add(piece.mesh);
    this.placedPieces.set(piece.id, piece);
    this.updateSpatialGrid(piece, true);

    this.physicsEngine.addBuildingCollider(piece.id, piece.getCollisionBox(), 'static');
  }

  /**
   * Destroy piece at location
   */
  destroyPiece(position: THREE.Vector3): void {
    const nearby = this.getNearbyPieces(position);
    for (const piece of nearby) {
      if (piece.position.distanceTo(position) < 0.5) {
        this.removePiece(piece);
        break;
      }
    }
  }

  /**
   * Remove piece from all systems
   */
  private removePiece(piece: BuildingPieceBase): void {
    this.placedPieces.delete(piece.id);
    this.updateSpatialGrid(piece, false);
    this.scene.remove(piece.mesh);
    this.physicsEngine.removeBuildingCollider(piece.id);
    piece.dispose();

    this.emit('building:piece-destroyed', piece.id);
  }

  /**
   * Get nearby pieces using spatial grid
   */
  getNearbyPieces(position: THREE.Vector3): BuildingPieceBase[] {
    const cellKey = this.getGridCellKey(position);
    const nearbyIds = this.spatialGrid.get(cellKey) || new Set();

    return Array.from(nearbyIds)
      .map(id => this.placedPieces.get(id))
      .filter(Boolean) as BuildingPieceBase[];
  }

  /**
   * Get spatial grid cell key for position
   */
  private getGridCellKey(position: THREE.Vector3): string {
    const x = Math.floor(position.x / this.GRID_CELL_SIZE);
    const y = Math.floor(position.y / this.GRID_CELL_SIZE);
    const z = Math.floor(position.z / this.GRID_CELL_SIZE);
    return `${x},${y},${z}`;
  }

  /**
   * Update spatial grid for piece
   */
  private updateSpatialGrid(piece: BuildingPieceBase, add: boolean): void {
    const cellKey = this.getGridCellKey(piece.position);

    if (!this.spatialGrid.has(cellKey)) {
      this.spatialGrid.set(cellKey, new Set());
    }

    const cell = this.spatialGrid.get(cellKey)!;
    if (add) {
      cell.add(piece.id);
    } else {
      cell.delete(piece.id);
    }
  }

  /**
   * Check AABB collision between position and piece
   */
  private checkCollision(position: THREE.Vector3, piece: BuildingPieceBase): boolean {
    const box1 = this.getTempCollisionBox(position);
    const box2 = piece.getCollisionBox();
    return box1.intersectsBox(box2);
  }

  /**
   * Get temp collision box for position
   */
  private getTempCollisionBox(position: THREE.Vector3): THREE.Box3 {
    const size = BUILDING_CONFIG.GRID_SIZE;
    const half = size / 2;
    return new THREE.Box3(
      new THREE.Vector3(position.x - half, position.y - half, position.z - half),
      new THREE.Vector3(position.x + half, position.y + half, position.z + half)
    );
  }

  /**
   * Handle mouse move for preview tracking
   */
  onMouseMove(event: MouseEvent, container: HTMLElement): void {
    const rect = container.getBoundingClientRect();
    this.mouse.x = (event.clientX - rect.left) / rect.width * 2 - 1;
    this.mouse.y = -(event.clientY - rect.top) / rect.height * 2 + 1;
  }

  /**
   * Get all placed pieces
   */
  getPieces(): BuildingPieceBase[] {
    return Array.from(this.placedPieces.values());
  }

  /**
   * Get piece by ID
   */
  getPieceById(id: string): BuildingPieceBase | undefined {
    return this.placedPieces.get(id);
  }

  /**
   * Cleanup resources
   */
  dispose(): void {
    this.previewObjectPool.forEach(piece => piece.dispose());
    this.placedPieces.forEach(piece => piece.dispose());
    this.previewObjectPool = [];
    this.placedPieces.clear();
    this.spatialGrid.clear();
  }
}
