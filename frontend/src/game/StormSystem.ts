import * as THREE from 'three';
import { EventEmitter } from 'events';
import { SkySystem } from './SkySystem';
import { STORM_CONFIG, STORM_VISUAL_CONFIG } from '@/shared/constants';

/**
 * StormSystem - Frontend storm visual effects management
 * Handles visual representation of storm, safe zone, particles, and fog
 */
export class StormSystem extends EventEmitter {
  private scene: THREE.Scene;
  private skySystem: SkySystem;

  private stormRadius: number;
  private stormCenter: THREE.Vector2;
  private safeZoneRadius: number;
  private safeZoneCenter: THREE.Vector2;

  private stormWall: THREE.Mesh | null = null;
  private stormParticles: THREE.Points | null = null;
  private boundaryLine: THREE.Mesh | null = null;

  private isShrinking: boolean = false;
  private shrinkProgress: number = 0;
  private oldRadius: number;
  private newRadius: number;
  private newCenter: THREE.Vector2;
  private shrinkDuration: number = 0;

  private particlePositions: Float32Array | null = null;
  private particleVelocities: Float32Array | null = null;

  constructor(scene: THREE.Scene, skySystem: SkySystem) {
    super();
    this.scene = scene;
    this.skySystem = skySystem;

    this.stormRadius = STORM_CONFIG.INITIAL_RADIUS;
    this.safeZoneRadius = STORM_CONFIG.INITIAL_RADIUS;
    this.stormCenter = new THREE.Vector2(0, 0);
    this.safeZoneCenter = new THREE.Vector2(0, 0);

    this.oldRadius = STORM_CONFIG.INITIAL_RADIUS;
    this.newRadius = STORM_CONFIG.INITIAL_RADIUS;
    this.newCenter = new THREE.Vector2(0, 0);
  }

  /**
   * Initialize storm visual effects
   */
  initialize(): void {
    this._createStormWall();
    this._createBoundaryLine();
    this._createStormParticles();
    this._updateFog();
  }

  /**
   * Create storm wall (cylinder with gradient shader)
   */
  private _createStormWall(): void {
    const geometry = new THREE.CylinderGeometry(
      this.safeZoneRadius,
      this.safeZoneRadius,
      STORM_VISUAL_CONFIG.WALL_HEIGHT,
      64,
      1,
      true
    );

    // Create shader material
    const material = new THREE.ShaderMaterial({
      uniforms: {
        color: { value: new THREE.Color(STORM_VISUAL_CONFIG.WALL_COLOR) },
        opacity: { value: STORM_VISUAL_CONFIG.WALL_OPACITY },
        time: { value: 0 },
      },
      vertexShader: `
        varying vec3 vPos;
        varying float vHeight;
        
        void main() {
          vPos = position;
          vHeight = position.y / ${STORM_VISUAL_CONFIG.WALL_HEIGHT / 2}.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 color;
        uniform float opacity;
        uniform float time;
        varying vec3 vPos;
        varying float vHeight;
        
        void main() {
          // Animated waves
          float wave = sin(atan(vPos.x, vPos.z) + time * 2.0) * 0.5 + 0.5;
          float alpha = (1.0 - abs(vHeight)) * opacity * wave;
          gl_FragColor = vec4(color, alpha);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.stormWall = new THREE.Mesh(geometry, material);
    this.stormWall.position.y = STORM_VISUAL_CONFIG.WALL_HEIGHT / 2;
    this.stormWall.castShadow = false;
    this.stormWall.receiveShadow = false;
    this.scene.add(this.stormWall);
  }

  /**
   * Create boundary line (green ring on ground)
   */
  private _createBoundaryLine(): void {
    const geometry = new THREE.RingGeometry(
      this.safeZoneRadius - 0.5,
      this.safeZoneRadius + 0.5,
      128
    );

    const material = new THREE.MeshBasicMaterial({
      color: STORM_VISUAL_CONFIG.BOUNDARY_COLOR,
      transparent: true,
      opacity: STORM_VISUAL_CONFIG.BOUNDARY_OPACITY,
      side: THREE.DoubleSide,
      emissive: STORM_VISUAL_CONFIG.BOUNDARY_COLOR,
      emissiveIntensity: 0.5,
    });

    this.boundaryLine = new THREE.Mesh(geometry, material);
    this.boundaryLine.position.y = 0.1;
    this.boundaryLine.rotation.x = -Math.PI / 2;
    this.boundaryLine.castShadow = false;
    this.boundaryLine.receiveShadow = false;
    this.scene.add(this.boundaryLine);
  }

  /**
   * Create storm particles (rain/lightning effect)
   */
  private _createStormParticles(): void {
    const particleCount = STORM_VISUAL_CONFIG.PARTICLE_COUNT;
    const geometry = new THREE.BufferGeometry();

    // Create positions
    this.particlePositions = new Float32Array(particleCount * 3);
    this.particleVelocities = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = Math.random() * this.safeZoneRadius;
      const x = Math.cos(angle) * distance;
      const z = Math.sin(angle) * distance;
      const y = Math.random() * STORM_VISUAL_CONFIG.WALL_HEIGHT;

      this.particlePositions[i * 3] = x;
      this.particlePositions[i * 3 + 1] = y;
      this.particlePositions[i * 3 + 2] = z;

      // Downward velocity
      this.particleVelocities[i * 3] = (Math.random() - 0.5) * 2;
      this.particleVelocities[i * 3 + 1] = -STORM_VISUAL_CONFIG.PARTICLE_SPEED;
      this.particleVelocities[i * 3 + 2] = (Math.random() - 0.5) * 2;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(this.particlePositions, 3));

    const material = new THREE.PointsMaterial({
      color: STORM_VISUAL_CONFIG.WALL_COLOR,
      size: 0.1,
      transparent: true,
      opacity: 0.8,
      sizeAttenuation: true,
    });

    this.stormParticles = new THREE.Points(geometry, material);
    this.scene.add(this.stormParticles);
  }

  /**
   * Update storm state each frame
   */
  update(delta: number, playerPosition: THREE.Vector3): void {
    // Update shrinking animation
    if (this.isShrinking) {
      this.shrinkProgress += delta / this.shrinkDuration;

      if (this.shrinkProgress >= 1.0) {
        this.shrinkProgress = 1.0;
        this.isShrinking = false;
        this.safeZoneRadius = this.newRadius;
        this.safeZoneCenter.copy(this.newCenter as any);
      }

      // Easing function (ease-in-out-quad)
      let eased = this.shrinkProgress;
      if (this.shrinkProgress < 0.5) {
        eased = 2 * this.shrinkProgress * this.shrinkProgress;
      } else {
        eased = 1 - 2 * (1 - this.shrinkProgress) ** 2;
      }

      const currentRadius = this.oldRadius + (this.newRadius - this.oldRadius) * eased;

      // Update boundary line scale
      if (this.boundaryLine) {
        const scale = currentRadius / this.safeZoneRadius;
        this.boundaryLine.scale.set(scale, 1, scale);
      }
    }

    // Update storm wall
    if (this.stormWall) {
      const material = this.stormWall.material as THREE.ShaderMaterial;
      material.uniforms.time.value += delta;
    }

    // Update particles
    this._updateParticles(delta, playerPosition);

    // Update fog based on distance
    this._updateFog(playerPosition);
  }

  /**
   * Update storm particles (rain effect)
   */
  private _updateParticles(delta: number, playerPosition: THREE.Vector3): void {
    if (!this.stormParticles || !this.particlePositions || !this.particleVelocities) {
      return;
    }

    const particleCount = this.particlePositions.length / 3;

    for (let i = 0; i < particleCount; i++) {
      // Apply velocity
      this.particlePositions[i * 3] += this.particleVelocities[i * 3] * delta;
      this.particlePositions[i * 3 + 1] += this.particleVelocities[i * 3 + 1] * delta;
      this.particlePositions[i * 3 + 2] += this.particleVelocities[i * 3 + 2] * delta;

      // Wrap particles
      if (this.particlePositions[i * 3 + 1] < 0) {
        this.particlePositions[i * 3 + 1] = STORM_VISUAL_CONFIG.WALL_HEIGHT;
      }

      // Keep within radius
      const x = this.particlePositions[i * 3];
      const z = this.particlePositions[i * 3 + 2];
      const dist = Math.sqrt(x * x + z * z);

      if (dist > this.safeZoneRadius) {
        const angle = Math.atan2(z, x);
        this.particlePositions[i * 3] = Math.cos(angle) * this.safeZoneRadius;
        this.particlePositions[i * 3 + 2] = Math.sin(angle) * this.safeZoneRadius;
      }
    }

    const attr = this.stormParticles!.geometry.getAttribute('position') as THREE.BufferAttribute;
    attr.needsUpdate = true;
  }

  /**
   * Update fog based on player distance to storm
   */
  private _updateFog(playerPosition?: THREE.Vector3): void {
    if (!playerPosition) {
      return;
    }

    const distance = playerPosition.distanceTo(
      new THREE.Vector3(this.safeZoneCenter.x, 0, this.safeZoneCenter.y)
    );

    if (distance > this.safeZoneRadius - 50) {
      // Inside storm or close to edge
      this.skySystem.setFogDensity(
        STORM_VISUAL_CONFIG.FOG_NEAR_IN_STORM,
        STORM_VISUAL_CONFIG.FOG_FAR_IN_STORM
      );
    } else {
      // Safe zone - normal fog
      this.skySystem.setFogDensity(100, 800);
    }
  }

  /**
   * Start shrinking animation
   */
  startShrink(oldRadius: number, newRadius: number, newCenter: THREE.Vector2, duration: number): void {
    this.isShrinking = true;
    this.shrinkProgress = 0;
    this.oldRadius = oldRadius;
    this.newRadius = newRadius;
    this.newCenter = newCenter.clone();
    this.shrinkDuration = duration;

    this.emit('storm:shrink-started', {
      oldRadius,
      newRadius,
      duration,
    });
  }

  /**
   * Check if player is in storm
   */
  isPlayerInStorm(playerPosition: THREE.Vector3): boolean {
    const distance = playerPosition.distanceTo(
      new THREE.Vector3(this.safeZoneCenter.x, 0, this.safeZoneCenter.y)
    );
    return distance > this.safeZoneRadius;
  }

  /**
   * Get distance to safe zone edge
   */
  getDistanceToSafeZone(playerPosition: THREE.Vector3): number {
    const distance = playerPosition.distanceTo(
      new THREE.Vector3(this.safeZoneCenter.x, 0, this.safeZoneCenter.y)
    );
    return Math.max(0, distance - this.safeZoneRadius);
  }

  /**
   * Update storm from server data
   */
  updateFromServer(stormData: any): void {
    this.stormCenter = new THREE.Vector2(stormData.center[0], stormData.center[1]);

    if (stormData.is_shrinking && !this.isShrinking) {
      // New shrink started
      this.startShrink(
        stormData.old_radius,
        stormData.new_radius,
        new THREE.Vector2(stormData.new_center[0], stormData.new_center[1]),
        stormData.shrink_duration || 30
      );
    } else if (!stormData.is_shrinking) {
      // Update static values
      this.safeZoneRadius = stormData.current_radius;
      this.safeZoneCenter = new THREE.Vector2(stormData.center[0], stormData.center[1]);
      this.isShrinking = false;
    }
  }

  /**
   * Cleanup resources
   */
  dispose(): void {
    if (this.stormWall) {
      this.stormWall.geometry.dispose();
      (this.stormWall.material as THREE.Material).dispose();
      this.scene.remove(this.stormWall);
    }

    if (this.boundaryLine) {
      this.boundaryLine.geometry.dispose();
      (this.boundaryLine.material as THREE.Material).dispose();
      this.scene.remove(this.boundaryLine);
    }

    if (this.stormParticles) {
      this.stormParticles.geometry.dispose();
      (this.stormParticles.material as THREE.Material).dispose();
      this.scene.remove(this.stormParticles);
    }

    this.particlePositions = null;
    this.particleVelocities = null;
    this.removeAllListeners();
  }

  // Getters
  get isShrinkingState(): boolean {
    return this.isShrinking;
  }

  get currentRadius(): number {
    return this.safeZoneRadius;
  }

  get center(): [number, number] {
    return [this.safeZoneCenter.x, this.safeZoneCenter.y];
  }
}
