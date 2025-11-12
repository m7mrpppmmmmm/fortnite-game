/**
 * CombatSystem.ts updates for Building System integration
 * NOTE: Merge these changes into existing CombatSystem.ts file
 * 
 * Key additions:
 * - Reference to BuildingSystem
 * - Check for building pieces at hit location
 * - Apply damage to building pieces
 * - Network sync for building destruction
 * - Visual effects for building damage
 */

import type { BuildingSystem } from './BuildingSystem';
import type { BuildingPieceBase } from './building';

/**
 * CombatSystem class additions
 */
export class CombatSystemUpdates {
  // Add this property
  buildingSystem: BuildingSystem;

  constructor(
    // ... existing parameters ...
    buildingSystem: BuildingSystem
  ) {
    // ... existing constructor code ...
    this.buildingSystem = buildingSystem;
  }

  /**
   * Update handleShoot to include building piece damage
   * 
   * Call this after existing raycast detection
   */
  checkBuildingPieceDamage(hitPoint: THREE.Vector3, damage: number, weaponType: string): void {
    // Get nearby building pieces
    const nearbyPieces = this.buildingSystem.getNearbyPieces(hitPoint);

    for (const piece of nearbyPieces) {
      // Check if piece is within hit radius
      const distance = hitPoint.distanceTo(piece.position);
      
      if (distance < 2) {
        // Apply damage to piece
        const destroyed = piece.takeDamage(damage);

        // Play damage effect
        this.playBuildingHitEffect(piece, damage, destroyed);

        // Update mesh visual
        if (!destroyed) {
          // Tint mesh red temporarily
          const originalColor = (piece.mesh.material as THREE.MeshPhongMaterial).color.clone();
          (piece.mesh.material as THREE.MeshPhongMaterial).color.set(0xFF6B6B);

          setTimeout(() => {
            (piece.mesh.material as THREE.MeshPhongMaterial).color.copy(originalColor);
          }, 100);
        } else {
          // Piece destroyed
          this.playBuildingDestroyEffect(piece);
          
          // Network sync destruction
          this.networkManager?.sendBuildDestroyEvent(piece.id, damage);
        }

        // Only one piece per shot
        break;
      }
    }
  }

  /**
   * Play hit effect on building piece
   */
  private playBuildingHitEffect(
    piece: BuildingPieceBase,
    damage: number,
    destroyed: boolean
  ): void {
    // Particle effect at hit point
    const particleCount = destroyed ? 20 : 10;
    const particles: THREE.Mesh[] = [];

    const geometry = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    const material = new THREE.MeshPhongMaterial({ color: 0x8B4513 }); // Wood color

    for (let i = 0; i < particleCount; i++) {
      const particle = new THREE.Mesh(geometry, material);
      particle.position.copy(piece.position);

      // Random velocity
      const velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 10,
        Math.random() * 10,
        (Math.random() - 0.5) * 10
      );

      particles.push(particle);
      (particle as any).velocity = velocity;
      this.scene?.add(particle);
    }

    // Animate particles
    let timeElapsed = 0;
    const duration = 0.5;

    const animateParticles = () => {
      timeElapsed += 1 / 60;

      for (const particle of particles) {
        const vel = (particle as any).velocity as THREE.Vector3;
        particle.position.addScaledVector(vel, 1 / 60);
        (particle as any).velocity.y -= 9.8 * (1 / 60); // Gravity

        // Fade out
        (particle.material as THREE.MeshPhongMaterial).opacity = 1 - (timeElapsed / duration);
      }

      if (timeElapsed < duration) {
        requestAnimationFrame(animateParticles);
      } else {
        // Cleanup
        for (const particle of particles) {
          this.scene?.remove(particle);
          particle.geometry.dispose();
          (particle.material as THREE.Material).dispose();
        }
      }
    };

    animateParticles();

    // Sound effect
    this.playSoundEffect('wood_hit', piece.position);
  }

  /**
   * Play destruction effect
   */
  private playBuildingDestroyEffect(piece: BuildingPieceBase): void {
    // Larger particle burst
    const particleCount = 30;
    const particles: THREE.Mesh[] = [];

    const geometry = new THREE.BoxGeometry(0.15, 0.15, 0.15);
    const material = new THREE.MeshPhongMaterial({ color: 0x8B4513 });

    for (let i = 0; i < particleCount; i++) {
      const particle = new THREE.Mesh(geometry, material);
      particle.position.copy(piece.position);

      // Strong outward velocity
      const angle = Math.random() * Math.PI * 2;
      const elevation = Math.random() * Math.PI;
      const speed = 15 + Math.random() * 10;

      const velocity = new THREE.Vector3(
        Math.sin(elevation) * Math.cos(angle) * speed,
        Math.abs(Math.cos(elevation)) * speed,
        Math.sin(elevation) * Math.sin(angle) * speed
      );

      particles.push(particle);
      (particle as any).velocity = velocity;
      this.scene?.add(particle);
    }

    // Animate destruction particles
    let timeElapsed = 0;
    const duration = 1.0;

    const animateParticles = () => {
      timeElapsed += 1 / 60;

      for (const particle of particles) {
        const vel = (particle as any).velocity as THREE.Vector3;
        particle.position.addScaledVector(vel, 1 / 60);
        (particle as any).velocity.y -= 9.8 * (1 / 60); // Gravity

        // Fade and rotate
        (particle.material as THREE.MeshPhongMaterial).opacity = 1 - (timeElapsed / duration);
        particle.rotation.x += Math.random() * 0.1;
        particle.rotation.y += Math.random() * 0.1;
      }

      if (timeElapsed < duration) {
        requestAnimationFrame(animateParticles);
      } else {
        // Cleanup
        for (const particle of particles) {
          this.scene?.remove(particle);
          particle.geometry.dispose();
          (particle.material as THREE.Material).dispose();
        }
      }
    };

    animateParticles();

    // Sound effect
    this.playSoundEffect('building_destroyed', piece.position);
  }

  /**
   * Placeholder for sound effect system
   */
  private playSoundEffect(effectType: string, position: THREE.Vector3): void {
    // Connect to audio system
    // Example: this.audioManager.play(effectType, position);
    console.log(`[SFX] ${effectType} at (${position.x}, ${position.y}, ${position.z})`);
  }

  /**
   * Integration into handleShoot method:
   * 
   * Example in handleShoot():
   * 
   * const hitData = this.raycastWeapon(camera);
   * if (hitData) {
   *   const { point, object, distance } = hitData;
   *   
   *   // Check for building piece hit
   *   this.checkBuildingPieceDamage(point, weapon.damage, weapon.type);
   *   
   *   // Check for enemy hit
   *   if (object instanceof Player) {
   *     this.damagePlayer(object, weapon.damage);
   *   }
   * }
   */

  /**
   * Integration checklist:
   * 
   * 1. Add buildingSystem property to CombatSystem constructor
   * 
   * 2. In handleShoot() method:
   *    - After raycast hit detection
   *    - Check if any building pieces were hit
   *    - Call checkBuildingPieceDamage(hitPoint, damage, weaponType)
   * 
   * 3. Add these effect methods:
   *    - playBuildingHitEffect(piece, damage, destroyed)
   *    - playBuildingDestroyEffect(piece)
   * 
   * 4. Connect to NetworkManager:
   *    - Call networkManager.sendBuildDestroyEvent() when piece destroyed
   * 
   * 5. Add scene and networkManager properties if not present:
   *    - scene: THREE.Scene
   *    - networkManager: NetworkManager
   * 
   * 6. Audio system:
   *    - Integrate with existing audio/sound system
   *    - Play 'wood_hit' and 'building_destroyed' sound effects
   */
}
