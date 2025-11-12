import * as THREE from 'three';
import type { Player } from './Player';
import { HARVEST_CONFIG } from '@/shared/constants';
import { EventEmitter } from 'events';

/**
 * Harvestable object interface
 */
interface HarvestableObject {
  id: string;
  position: THREE.Vector3;
  type: 'tree' | 'crate';
  mesh: THREE.Mesh;
  health: number;
  maxHealth: number;
  lastDamage: number;
  ownerId?: string;
}

/**
 * MaterialSystem - Manages resource harvesting from trees and crates
 * Tracks harvestable objects and player progress
 */
export class MaterialSystem extends EventEmitter {
  private scene: THREE.Scene;
  private player: Player;
  private camera: THREE.Camera;

  // Harvestable tracking
  private harvestableObjects: Map<string, HarvestableObject> = new Map();
  private harvestableIds: string[] = [];

  // Harvest state
  private isHarvesting = false;
  private currentTarget: HarvestableObject | null = null;
  private harvestProgress = 0;
  private harvestRate = HARVEST_CONFIG.HARVEST_RATE; // Progress per second

  // Raycaster
  private raycaster = new THREE.Raycaster();
  private mouse = new THREE.Vector2();
  private harvestDistance = HARVEST_CONFIG.HARVEST_DISTANCE;

  constructor(scene: THREE.Scene, player: Player, camera: THREE.Camera) {
    super();
    this.scene = scene;
    this.player = player;
    this.camera = camera;
  }

  /**
   * Initialize harvestable objects from scene
   * Called when game starts or level loads
   */
  initialize(treePositions: THREE.Vector3[] = [], cratePositions: THREE.Vector3[] = []): void {
    // Create harvestable tree meshes
    treePositions.forEach((pos, index) => {
      this.addHarvestable({
        id: `tree_${index}`,
        position: pos.clone(),
        type: 'tree',
        mesh: new THREE.Mesh(
          new THREE.ConeGeometry(0.5, 2, 8),
          new THREE.MeshPhongMaterial({ color: 0x228B22 })
        ),
        health: HARVEST_CONFIG.TREE_HEALTH,
        maxHealth: HARVEST_CONFIG.TREE_HEALTH,
        lastDamage: 0,
      });
    });

    // Create harvestable crate meshes
    cratePositions.forEach((pos, index) => {
      this.addHarvestable({
        id: `crate_${index}`,
        position: pos.clone(),
        type: 'crate',
        mesh: new THREE.Mesh(
          new THREE.BoxGeometry(1, 1, 1),
          new THREE.MeshPhongMaterial({ color: 0x8B4513 })
        ),
        health: HARVEST_CONFIG.CRATE_HEALTH || 50,
        maxHealth: HARVEST_CONFIG.CRATE_HEALTH || 50,
        lastDamage: 0,
      });
    });
  }

  /**
   * Add harvestable object to system
   */
  addHarvestable(obj: HarvestableObject): void {
    this.harvestableObjects.set(obj.id, obj);
    this.harvestableIds.push(obj.id);

    obj.mesh.position.copy(obj.position);
    this.scene.add(obj.mesh);
  }

  /**
   * Start harvesting current target
   */
  startHarvesting(): void {
    if (this.isHarvesting) return;

    const target = this.getHarvestableInCrosshair();
    if (!target || !this.canHarvest(target)) {
      this.emit('material:harvest-invalid');
      return;
    }

    this.isHarvesting = true;
    this.currentTarget = target;
    this.harvestProgress = 0;

    this.emit('material:harvest-started', {
      targetId: target.id,
      targetType: target.type,
    });
  }

  /**
   * Stop harvesting
   */
  stopHarvesting(): void {
    if (!this.isHarvesting) return;

    this.isHarvesting = false;
    this.harvestProgress = 0;
    this.currentTarget = null;

    this.emit('material:harvest-stopped');
  }

  /**
   * Main update loop for harvest progress
   */
  update(delta: number): void {
    if (!this.isHarvesting || !this.currentTarget) return;

    // Check if target still in range
    if (!this.canHarvest(this.currentTarget)) {
      this.stopHarvesting();
      return;
    }

    // Advance harvest progress
    this.harvestProgress += this.harvestRate * delta;

    // Calculate harvest time based on type
    const harvestTime = this.currentTarget.type === 'tree' ? 5 : 3; // seconds

    this.emit('material:harvest-progress', {
      progress: Math.min(this.harvestProgress / harvestTime, 1.0),
      targetId: this.currentTarget.id,
    });

    // Check if harvest complete
    if (this.harvestProgress >= harvestTime) {
      this.completeHarvest();
    }
  }

  /**
   * Complete harvest and grant materials
   */
  private completeHarvest(): void {
    if (!this.currentTarget) return;

    const target = this.currentTarget;
    const yield_ = this.getHarvestYield(target.type);

    // Add materials to player
    this.player.addMaterials(yield_);

    // Destroy harvestable
    this.destroyHarvestable(target.id);

    // Network sync
    this.emit('material:harvest-complete', {
      targetId: target.id,
      yield: yield_,
      type: target.type,
    });

    // Emit collected event for UI
    this.emit('material:collected', {
      amount: yield_,
      type: 'wood',
      total: this.player.materials,
    });

    this.stopHarvesting();
  }

  /**
   * Destroy harvestable object
   */
  destroyHarvestable(id: string): void {
    const obj = this.harvestableObjects.get(id);
    if (!obj) return;

    this.scene.remove(obj.mesh);
    obj.mesh.geometry.dispose();
    if (obj.mesh.material instanceof THREE.Material) {
      obj.mesh.material.dispose();
    }

    this.harvestableObjects.delete(id);
    this.harvestableIds = this.harvestableIds.filter(hid => hid !== id);
  }

  /**
   * Check if player can harvest target
   */
  canHarvest(target: HarvestableObject): boolean {
    if (!target) return false;

    const distance = this.player.position.distanceTo(target.position);
    return distance <= this.harvestDistance && target.health > 0;
  }

  /**
   * Get harvestable object in crosshair
   */
  getHarvestableInCrosshair(): HarvestableObject | null {
    this.raycaster.setFromCamera(this.mouse, this.camera);

    const harvestMeshes = Array.from(this.harvestableObjects.values()).map(o => o.mesh);
    const intersects = this.raycaster.intersectObjects(harvestMeshes);

    if (intersects.length > 0) {
      const hitMesh = intersects[0].object;
      for (const obj of this.harvestableObjects.values()) {
        if (obj.mesh === hitMesh) {
          return obj;
        }
      }
    }

    return null;
  }

  /**
   * Get material yield from harvest
   */
  private getHarvestYield(type: 'tree' | 'crate'): number {
    if (type === 'tree') {
      return HARVEST_CONFIG.TREE_WOOD_YIELD || 30;
    }
    if (type === 'crate') {
      return 30; // Default crate yield
    }
    return 10;
  }

  /**
   * Apply damage to harvestable (from pickaxe/tool)
   */
  damageHarvestable(id: string, damage: number = HARVEST_CONFIG.PICKAXE_DAMAGE || 50): void {
    const obj = this.harvestableObjects.get(id);
    if (!obj) return;

    obj.health -= damage;
    obj.lastDamage = Date.now();

    if (obj.health <= 0) {
      this.destroyHarvestable(id);
      this.emit('material:harvestable-destroyed', { id, type: obj.type });
    }
  }

  /**
   * Handle mouse move for crosshair targeting
   */
  onMouseMove(event: MouseEvent, container: HTMLElement): void {
    const rect = container.getBoundingClientRect();
    this.mouse.x = (event.clientX - rect.left) / rect.width * 2 - 1;
    this.mouse.y = -(event.clientY - rect.top) / rect.height * 2 + 1;
  }

  /**
   * Get all harvestable objects
   */
  getHarvestables(): HarvestableObject[] {
    return Array.from(this.harvestableObjects.values());
  }

  /**
   * Get harvestable by ID
   */
  getHarvestableById(id: string): HarvestableObject | undefined {
    return this.harvestableObjects.get(id);
  }

  /**
   * Get current harvest state
   */
  getHarvestState() {
    return {
      isHarvesting: this.isHarvesting,
      progress: this.harvestProgress,
      currentTarget: this.currentTarget,
    };
  }

  /**
   * Cleanup resources
   */
  dispose(): void {
    for (const obj of this.harvestableObjects.values()) {
      this.scene.remove(obj.mesh);
      obj.mesh.geometry.dispose();
      if (obj.mesh.material instanceof THREE.Material) {
        obj.mesh.material.dispose();
      }
    }
    this.harvestableObjects.clear();
    this.harvestableIds = [];
  }
}
