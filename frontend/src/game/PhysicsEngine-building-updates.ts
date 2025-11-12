/**
 * PhysicsEngine.ts updates for Building System integration
 * NOTE: Merge these changes into existing PhysicsEngine.ts file
 * 
 * Key additions:
 * - Building collider tracking
 * - Add/remove building colliders
 * - Collision checking with building pieces
 * - Raycast integration with building pieces
 */

import type { BuildingPieceBase } from './building';

/**
 * PhysicsEngine class additions
 */
export class PhysicsEngineUpdates {
  // Add this property to store building colliders
  buildingColliders: Map<string, {
    id: string;
    box: THREE.Box3;
    type: 'static' | 'dynamic';
  }> = new Map();

  /**
   * Add building collider (called when piece is placed)
   */
  addBuildingCollider(
    pieceId: string,
    collisionBox: THREE.Box3,
    type: 'static' | 'dynamic' = 'static'
  ): void {
    this.buildingColliders.set(pieceId, {
      id: pieceId,
      box: collisionBox,
      type,
    });
  }

  /**
   * Remove building collider (called when piece is destroyed)
   */
  removeBuildingCollider(pieceId: string): void {
    this.buildingColliders.delete(pieceId);
  }

  /**
   * Check collision between position and building pieces
   */
  checkBuildingPieceCollision(position: THREE.Vector3, radius: number = 0.5): boolean {
    const testBox = new THREE.Box3(
      new THREE.Vector3(position.x - radius, position.y - radius, position.z - radius),
      new THREE.Vector3(position.x + radius, position.y + radius, position.z + radius)
    );

    for (const collider of this.buildingColliders.values()) {
      if (testBox.intersectsBox(collider.box)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Get piece at world position (for raycasting)
   */
  getPieceAtPosition(position: THREE.Vector3, radius: number = 0.1): string | null {
    const testBox = new THREE.Box3(
      new THREE.Vector3(position.x - radius, position.y - radius, position.z - radius),
      new THREE.Vector3(position.x + radius, position.y + radius, position.z + radius)
    );

    for (const collider of this.buildingColliders.values()) {
      if (testBox.intersectsBox(collider.box)) {
        return collider.id;
      }
    }

    return null;
  }

  /**
   * Update collision check to include building pieces
   * NOTE: In checkPlayerCollision or similar, add:
   */
  checkPlayerCollisionWithBuildings(
    playerPosition: THREE.Vector3,
    playerRadius: number
  ): boolean {
    // Check all building colliders
    for (const collider of this.buildingColliders.values()) {
      // Calculate distance from player to collider box
      const closestPoint = collider.box.clampPoint(playerPosition, new THREE.Vector3());
      const distance = playerPosition.distanceTo(closestPoint);

      if (distance < playerRadius) {
        return true;
      }
    }

    return false;
  }

  /**
   * Update raycast to include building pieces
   * NOTE: In existing raycast() method, add building colliders to raycastable objects:
   */
  // Example update to raycast method:
  raycastWithBuildings(
    origin: THREE.Vector3,
    direction: THREE.Vector3,
    maxDistance: number = 1000
  ): Array<{ point: THREE.Vector3; object: any; piece?: string }> {
    const raycaster = new THREE.Raycaster(origin, direction.normalize(), 0, maxDistance);

    // Get all meshes from building pieces
    const buildingMeshes = []; // Would be populated from scene graph
    const results: any[] = [];

    // Existing raycasts with terrain, enemies, etc.
    // Plus building pieces if needed

    // Check building colliders along raycast
    for (const [pieceId, collider] of this.buildingColliders.entries()) {
      // Simplified ray-box intersection
      if (raycaster.ray.intersectsBox(collider.box)) {
        results.push({
          distance: raycaster.ray.distanceToPoint(collider.box.getCenter(new THREE.Vector3())),
          piece: pieceId,
          box: collider.box,
        });
      }
    }

    return results;
  }

  /**
   * Cleanup building colliders (on level unload)
   */
  clearBuildingColliders(): void {
    this.buildingColliders.clear();
  }

  /**
   * Get all building collider boxes for debugging/rendering
   */
  getBuildingColliderBoxes(): THREE.Box3[] {
    return Array.from(this.buildingColliders.values()).map(c => c.box);
  }

  /**
   * Statistics for monitoring
   */
  getBuildingStats() {
    return {
      buildingColliderCount: this.buildingColliders.size,
      colliderTypes: {
        static: Array.from(this.buildingColliders.values()).filter(c => c.type === 'static').length,
        dynamic: Array.from(this.buildingColliders.values()).filter(c => c.type === 'dynamic').length,
      },
    };
  }
}

/**
 * Integration points:
 * 
 * 1. Add buildingColliders property to PhysicsEngine class
 * 
 * 2. Add the methods above to PhysicsEngine class
 * 
 * 3. In existing checkPlayerCollision method:
 *    - Call checkPlayerCollisionWithBuildings() after terrain/world checks
 * 
 * 4. Update raycast method to include building pieces in results
 * 
 * 5. In level unload/cleanup:
 *    - Call clearBuildingColliders()
 */
