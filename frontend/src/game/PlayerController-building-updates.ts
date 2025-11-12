/**
 * PlayerController.ts updates for Building System integration
 * NOTE: Merge these changes into existing PlayerController.ts file
 * 
 * Key additions:
 * - Building mode toggle (Q)
 * - Piece type selection (F1-F4)
 * - Piece rotation (G)
 * - Placement on left-click
 * - Harvesting on right-click
 */

// Add these imports to existing imports
import type { BuildingSystem } from './BuildingSystem';
import type { MaterialSystem } from './MaterialSystem';

// Add these to InputState interface
interface InputStateAdditions {
  buildMode: boolean; // Q key
  rotatePiece: boolean; // G key
  harvest: boolean; // Right-click
  pieceType1: boolean; // F1
  pieceType2: boolean; // F2
  pieceType3: boolean; // F3
  pieceType4: boolean; // F4
}

/**
 * PlayerController updated constructor signature
 */
export class PlayerControllerUpdates {
  // Add these properties
  buildingSystem: BuildingSystem;
  materialSystem: MaterialSystem;
  isBuildMode: boolean = false;
  isHarvesting: boolean = false;

  constructor(
    // ... existing parameters ...
    buildingSystem: BuildingSystem,
    materialSystem: MaterialSystem
  ) {
    // ... existing constructor code ...
    this.buildingSystem = buildingSystem;
    this.materialSystem = materialSystem;
  }

  /**
   * Add to handleKeyDown method
   */
  handleKeyDownBuildingUpdates(event: KeyboardEvent): void {
    const key = event.key.toLowerCase();

    switch (key) {
      case 'q':
        // Toggle build mode
        this.isBuildMode = !this.isBuildMode;
        this.buildingSystem.toggleBuildMode();
        event.preventDefault();
        break;

      case 'f1':
        // Select wall
        this.buildingSystem.selectPieceType('wall' as any);
        event.preventDefault();
        break;

      case 'f2':
        // Select floor
        this.buildingSystem.selectPieceType('floor' as any);
        event.preventDefault();
        break;

      case 'f3':
        // Select ramp
        this.buildingSystem.selectPieceType('ramp' as any);
        event.preventDefault();
        break;

      case 'f4':
        // Select roof
        this.buildingSystem.selectPieceType('roof' as any);
        event.preventDefault();
        break;

      case 'g':
        // Rotate current piece
        if (this.isBuildMode) {
          this.buildingSystem.rotatePiece();
          event.preventDefault();
        }
        break;
    }
  }

  /**
   * Add to handleMouseDown method
   */
  handleMouseDownBuildingUpdates(event: MouseEvent): void {
    if (event.button === 0) {
      // Left click - place piece
      if (this.isBuildMode) {
        this.buildingSystem.placePiece();
        event.preventDefault();
      }
    } else if (event.button === 2) {
      // Right click - start harvesting
      if (!this.isBuildMode) {
        this.materialSystem.startHarvesting();
        this.isHarvesting = true;
        event.preventDefault();
      }
    }
  }

  /**
   * Add to handleMouseUp method
   */
  handleMouseUpBuildingUpdates(event: MouseEvent): void {
    if (event.button === 2) {
      // Right mouse up - stop harvesting
      this.materialSystem.stopHarvesting();
      this.isHarvesting = false;
    }
  }

  /**
   * Update method additions
   * Call in main update loop
   */
  updateBuildingAndMaterial(delta: number, camera: THREE.Camera): void {
    // Update building system (preview tracking)
    this.buildingSystem.update(delta, camera);

    // Update material system (harvest progress)
    this.materialSystem.update(delta);
  }

  /**
   * Add to onMouseMove handler
   */
  onMouseMoveBuildingUpdates(event: MouseEvent, container: HTMLElement): void {
    // Update building system for preview position
    this.buildingSystem.onMouseMove(event, container);

    // Update material system for crosshair targeting
    this.materialSystem.onMouseMove(event, container);
  }

  /**
   * Cleanup method addition
   */
  disposeBuildingAndMaterial(): void {
    this.buildingSystem.dispose();
    this.materialSystem.dispose();
  }
}

/**
 * Integration points in main PlayerController class:
 * 
 * 1. Constructor:
 *    - Add buildingSystem and materialSystem parameters
 *    - Initialize both systems
 * 
 * 2. handleKeyDown():
 *    - Before existing switch, call handleKeyDownBuildingUpdates()
 * 
 * 3. handleMouseDown():
 *    - Add buildingSystem.placePiece() on left-click if isBuildMode
 *    - Add materialSystem.startHarvesting() on right-click
 * 
 * 4. handleMouseUp():
 *    - Add materialSystem.stopHarvesting() on right-click release
 * 
 * 5. update():
 *    - Call this.updateBuildingAndMaterial(delta, camera)
 * 
 * 6. onMouseMove():
 *    - Call this.onMouseMoveBuildingUpdates(event, container)
 * 
 * 7. dispose():
 *    - Call this.disposeBuildingAndMaterial()
 */
