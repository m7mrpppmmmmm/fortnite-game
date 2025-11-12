/**
 * GameEngine.ts updates for Building System integration
 * NOTE: Merge these changes into existing GameEngine.ts file
 * 
 * Key additions:
 * - BuildingSystem initialization
 * - MaterialSystem initialization
 * - Integration into main update loop
 * - Network event handling for remote pieces
 */

import type { BuildingSystem } from './BuildingSystem';
import type { MaterialSystem } from './MaterialSystem';

/**
 * GameEngine class additions
 */
export class GameEngineUpdates {
  // Add these properties to GameEngine class
  buildingSystem: BuildingSystem | null = null;
  materialSystem: MaterialSystem | null = null;

  /**
   * Add to GameEngine constructor after scene/camera/physics setup
   */
  async initializeBuildingSystems(
    scene: THREE.Scene,
    camera: THREE.Camera,
    player: any, // Player instance
    physicsEngine: any, // PhysicsEngine instance
    networkManager: any // NetworkManager instance
  ): Promise<void> {
    try {
      // Import systems
      const { BuildingSystem } = await import('./BuildingSystem');
      const { MaterialSystem } = await import('./MaterialSystem');

      // Initialize BuildingSystem
      this.buildingSystem = new BuildingSystem(
        camera,
        scene,
        player,
        physicsEngine,
        networkManager
      );

      // Initialize MaterialSystem
      this.materialSystem = new MaterialSystem(scene, player, camera);

      // Initialize harvestable objects (trees/crates) from scene
      const treePositions = this.getTreePositionsFromScene(scene);
      const cratePositions = this.getCratePositionsFromScene(scene);
      this.materialSystem.initialize(treePositions, cratePositions);

      console.log('[GameEngine] Building systems initialized');

      // Setup network event listeners for remote builds
      this.setupBuildingNetworkListeners();
    } catch (error) {
      console.error('[GameEngine] Failed to initialize building systems:', error);
    }
  }

  /**
   * Setup network event listeners for building events
   */
  private setupBuildingNetworkListeners(): void {
    // Listen for remote piece builds
    this.networkManager?.on('network:piece-built', (data: any) => {
      console.log('[GameEngine] Remote piece built:', data);
      this.buildingSystem?.handleRemoteBuild(data.piece);
    });

    // Listen for piece destruction
    this.networkManager?.on('network:piece-destroyed', (data: any) => {
      console.log('[GameEngine] Remote piece destroyed:', data.pieceId);
      // If destroyed by another player, remove from local scene
      const piece = this.buildingSystem?.getPieceById(data.pieceId);
      if (piece) {
        this.buildingSystem?.destroyPiece(piece.position);
      }
    });

    // Listen for piece damage
    this.networkManager?.on('network:piece-damaged', (data: any) => {
      const piece = this.buildingSystem?.getPieceById(data.pieceId);
      if (piece) {
        piece.mesh.material.color.set(0xFF6B6B); // Damage tint
      }
    });

    // Listen for object harvested
    this.networkManager?.on('network:object-harvested', (data: any) => {
      // Remove harvested object from scene
      const harvestable = this.materialSystem?.getHarvestableById(data.objectId);
      if (harvestable) {
        this.materialSystem?.destroyHarvestable(data.objectId);
      }
    });
  }

  /**
   * Update loop integration - add to main update method
   */
  updateBuildingSystems(delta: number, camera: THREE.Camera): void {
    // Update building system (preview tracking)
    this.buildingSystem?.update(delta, camera);

    // Update material system (harvest progress)
    this.materialSystem?.update(delta);
  }

  /**
   * Get tree positions from scene (parse from world geometry)
   */
  private getTreePositionsFromScene(scene: THREE.Scene): THREE.Vector3[] {
    const positions: THREE.Vector3[] = [];

    // Example: Find objects with "tree" in the name
    scene.traverse((object) => {
      if (object.name.toLowerCase().includes('tree')) {
        if (object instanceof THREE.Mesh) {
          positions.push(object.position.clone());
        }
      }
    });

    // If no trees found, return some default positions
    if (positions.length === 0) {
      // Add some sample tree locations
      positions.push(
        new THREE.Vector3(10, 0, 10),
        new THREE.Vector3(20, 0, 15),
        new THREE.Vector3(-10, 0, 20),
        new THREE.Vector3(15, 0, -15)
      );
    }

    return positions;
  }

  /**
   * Get crate positions from scene (parse from world geometry)
   */
  private getCratePositionsFromScene(scene: THREE.Scene): THREE.Vector3[] {
    const positions: THREE.Vector3[] = [];

    // Example: Find objects with "crate" in the name
    scene.traverse((object) => {
      if (object.name.toLowerCase().includes('crate')) {
        if (object instanceof THREE.Mesh) {
          positions.push(object.position.clone());
        }
      }
    });

    // If no crates found, return some default positions
    if (positions.length === 0) {
      positions.push(
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(25, 0, 0),
        new THREE.Vector3(-20, 0, 5)
      );
    }

    return positions;
  }

  /**
   * Get building system instance (static accessor)
   */
  static getInstance(): GameEngine {
    if (!GameEngine.instance) {
      throw new Error('GameEngine not initialized');
    }
    return GameEngine.instance;
  }

  /**
   * Cleanup building systems on shutdown
   */
  disposeBuildingSystems(): void {
    this.buildingSystem?.dispose();
    this.materialSystem?.dispose();
    this.buildingSystem = null;
    this.materialSystem = null;
  }

  /**
   * Integration checklist:
   * 
   * 1. In GameEngine constructor:
   *    - After physics/scene setup, call initializeBuildingSystems()
   * 
   * 2. In main update() method:
   *    - Call updateBuildingSystems(delta, camera)
   *    - Example: this.updateBuildingSystems(deltaTime, this.camera);
   * 
   * 3. In setupNetworkListeners() or equivalent:
   *    - Ensure setupBuildingNetworkListeners() is called
   * 
   * 4. Ensure NetworkManager is available before building init:
   *    - Pass to initializeBuildingSystems()
   *    - Make sure it's initialized first
   * 
   * 5. In dispose() or shutdown:
   *    - Call disposeBuildingSystems()
   * 
   * 6. Export:
   *    - Make buildingSystem and materialSystem public properties
   *    - Or expose via getter methods for other systems to access
   */
}

/**
 * Type declarations for better IDE support
 */
declare global {
  interface Window {
    gameEngine?: GameEngine;
    buildingSystem?: BuildingSystem;
    materialSystem?: MaterialSystem;
  }
}
