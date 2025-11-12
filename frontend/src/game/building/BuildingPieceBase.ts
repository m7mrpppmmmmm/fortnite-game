import * as THREE from 'three';
import { v4 as uuid } from 'uuid';
import { BUILDING_CONFIG } from '@/shared/constants';
import type { BuildingType, BuildingPieceData } from '@/shared/types';

/**
 * Abstract base class for all building pieces
 * Provides shared properties and methods for walls, floors, ramps, and roofs
 */
export abstract class BuildingPieceBase {
  // Unique identifier
  id: string;
  
  // Building type (wall, floor, ramp, roof)
  type: BuildingType;
  
  // Position in world space (aligned to grid)
  position: THREE.Vector3;
  
  // Rotation in degrees (0, 90, 180, 270)
  rotation: number;
  
  // Grid position (integers)
  gridPosition: THREE.Vector3;
  
  // 3D mesh
  mesh: THREE.Mesh | null = null;
  
  // Collision box
  collider: THREE.Box3 | null = null;
  
  // Health system
  health: number;
  maxHealth: number = BUILDING_CONFIG.BUILDING_HEALTH;
  
  // Material
  material: THREE.Material | null = null;
  
  // Owner
  ownerId: string;
  
  // Preview state
  isPreview: boolean = false;
  isValid: boolean = false;
  
  // Timestamp
  createdAt: number;

  constructor(
    type: BuildingType,
    position: THREE.Vector3,
    rotation: number,
    ownerId: string
  ) {
    this.id = uuid();
    this.type = type;
    this.position = position.clone();
    this.rotation = rotation;
    this.gridPosition = new THREE.Vector3(
      Math.floor(position.x),
      Math.floor(position.y),
      Math.floor(position.z)
    );
    this.ownerId = ownerId;
    this.health = this.maxHealth;
    this.createdAt = Date.now();
  }

  /**
   * Create geometry for this piece type
   * Must be implemented by subclasses
   */
  abstract createGeometry(): THREE.BufferGeometry;

  /**
   * Get collision box for this piece
   * Must be implemented by subclasses
   */
  abstract getCollisionBox(): THREE.Box3;

  /**
   * Check if piece can be placed on a surface
   * Must be implemented by subclasses
   */
  abstract canPlaceOn(surface: 'ground' | 'wall' | 'floor'): boolean;

  /**
   * Create mesh from geometry
   */
  createMesh(material: THREE.Material): void {
    const geometry = this.createGeometry();
    this.mesh = new THREE.Mesh(geometry, material.clone());
    this.material = this.mesh.material as THREE.Material;
    
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = (this.rotation * Math.PI) / 180;
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    
    this.collider = this.getCollisionBox();
  }

  /**
   * Set preview mode (transparent, color changes)
   */
  setPreviewMode(isPreview: boolean, isValid: boolean): void {
    this.isPreview = isPreview;
    this.isValid = isValid;

    if (!this.material) return;

    if (isPreview) {
      const mat = this.material as THREE.MeshStandardMaterial;
      mat.transparent = true;
      mat.opacity = 0.6;
      mat.color.setHex(isValid ? 0x00ff00 : 0xff0000); // Green: valid, Red: invalid
      mat.emissive.setHex(isValid ? 0x00aa00 : 0xff0000);
      if (this.mesh) {
        this.mesh.renderOrder = 999;
      }
    } else {
      const mat = this.material as THREE.MeshStandardMaterial;
      mat.transparent = false;
      mat.opacity = 1.0;
      mat.color.setHex(0x8b4513); // Brown (wood color)
      mat.emissive.setHex(0x000000);
      if (this.mesh) {
        this.mesh.renderOrder = 0;
      }
    }
  }

  /**
   * Rotate piece 90 degrees
   */
  rotate90(): void {
    this.rotation = (this.rotation + 90) % 360;
    if (this.mesh) {
      this.mesh.rotation.y = (this.rotation * Math.PI) / 180;
    }
    // Recalculate collision box
    this.collider = this.getCollisionBox();
  }

  /**
   * Apply damage to this piece
   * @returns true if destroyed, false otherwise
   */
  takeDamage(amount: number): boolean {
    this.health -= amount;
    this.health = Math.max(0, this.health);
    return this.health <= 0;
  }

  /**
   * Repair this piece
   */
  repair(amount: number): void {
    this.health = Math.min(this.health + amount, this.maxHealth);
  }

  /**
   * Get health as percentage (0-1)
   */
  getHealthPercentage(): number {
    return this.health / this.maxHealth;
  }

  /**
   * Snap position to grid
   */
  snapToGrid(position: THREE.Vector3): THREE.Vector3 {
    const gridSize = 1.0;
    const x = Math.floor(position.x / gridSize) * gridSize + gridSize / 2;
    const y = Math.floor(position.y / gridSize) * gridSize;
    const z = Math.floor(position.z / gridSize) * gridSize + gridSize / 2;
    return new THREE.Vector3(x, y, z);
  }

  /**
   * Convert to network data
   */
  toNetworkData(): BuildingPieceData {
    return {
      id: this.id,
      type: this.type,
      position: this.position.toArray() as [number, number, number],
      rotation: this.rotation,
      ownerId: this.ownerId,
      health: this.health,
      maxHealth: this.maxHealth,
      createdAt: this.createdAt,
    };
  }

  /**
   * Clean up resources
   */
  dispose(): void {
    if (this.mesh && this.mesh.geometry) {
      this.mesh.geometry.dispose();
    }
    if (this.material) {
      if ('dispose' in this.material) {
        (this.material as any).dispose();
      }
    }
  }
}
