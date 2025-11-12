import * as THREE from 'three';
import type Player from '@/game/Player';
import { PHYSICS_CONFIG } from '@/shared/constants';

type GridCell = { objects: THREE.Object3D[] };

export default class PhysicsEngine {
  public gravity = new THREE.Vector3(0, PHYSICS_CONFIG.GRAVITY || -9.81, 0);
  public players: Set<Player> = new Set();
  public worldObjects: Set<THREE.Object3D> = new Set();
  public timeAccumulator = 0;
  public fixedDelta = PHYSICS_CONFIG.FIXED_DELTA || 1 / 60;
  public spatialGrid: Map<string, GridCell> = new Map();
  public gridSize = PHYSICS_CONFIG.GRID_SIZE || 10;
  public maxSubSteps = PHYSICS_CONFIG.MAX_SUBSTEPS || 3;

  constructor() {}

  public addPlayer(p: Player) { this.players.add(p); }
  public removePlayer(p: Player) { this.players.delete(p); }
  public addObject(o: THREE.Object3D) { this.worldObjects.add(o); }
  public removeObject(o: THREE.Object3D) { this.worldObjects.delete(o); }

  public step(delta: number) {
    this.timeAccumulator += delta;
    let substeps = 0;
    while (this.timeAccumulator >= this.fixedDelta && substeps < this.maxSubSteps) {
      this.fixedUpdate(this.fixedDelta);
      this.timeAccumulator -= this.fixedDelta;
      substeps += 1;
    }
    // interpolation could be applied here
  }

  protected fixedUpdate(dt: number) {
    // simple integrator for players
    this.players.forEach((p) => {
      // apply gravity
      if (!p.isGrounded) p.velocity.add(this.gravity.clone().multiplyScalar(dt));

      // apply damping
      p.velocity.multiplyScalar(1 - (PHYSICS_CONFIG.AIR_RESISTANCE || 0.05) * dt);

      // integrate
      const deltaPos = p.velocity.clone().multiplyScalar(dt);
      p.position.add(deltaPos);

      // ground collision
      this.resolveGround(p);

      // simple building collision
      this.worldObjects.forEach((o) => this.resolveAABBCollision(p, o));
    });

    // player-player collisions
    const arr = Array.from(this.players);
    for (let i = 0; i < arr.length; i++) {
      for (let j = i + 1; j < arr.length; j++) {
        this.resolvePlayerCollision(arr[i], arr[j]);
      }
    }
  }

  protected resolveGround(p: Player) {
    // raycast down to find ground height - if world provides height queries this should call it
    const down = new THREE.Vector3(0, -1, 0);
    const origin = p.position.clone().add(new THREE.Vector3(0, 1, 0));
    const ray = new THREE.Ray(origin, down);
    // naive: if below y=0 treat as ground
    const groundY = 0; // TODO: query world
    if (p.position.y <= groundY + p.colliderHeight / 2) {
      p.position.y = groundY + p.colliderHeight / 2;
      p.velocity.y = 0;
      p.isGrounded = true;
    } else {
      p.isGrounded = false;
    }
  }

  protected resolveAABBCollision(p: Player, o: THREE.Object3D) {
    // Very simple AABB collision based on object bounding box
    if (!o.geometry) return;
    const box = new THREE.Box3().setFromObject(o);
    const px = p.position.x, py = p.position.y, pz = p.position.z;
    if (box.containsPoint(new THREE.Vector3(px, py, pz))) {
      // push player out along shortest axis
      const center = box.getCenter(new THREE.Vector3());
      const dir = p.position.clone().sub(center).normalize();
      p.position.add(dir.multiplyScalar(0.1));
      // simple friction
      p.velocity.multiplyScalar(0.5);
    }
  }

  protected resolvePlayerCollision(a: Player, b: Player) {
    const dist = a.position.distanceTo(b.position);
    const minDist = (a.colliderRadius || 0.5) + (b.colliderRadius || 0.5);
    if (dist < minDist && dist > 0) {
      const overlap = minDist - dist;
      const dir = a.position.clone().sub(b.position).normalize();
      a.position.add(dir.clone().multiplyScalar(overlap * 0.5));
      b.position.add(dir.clone().multiplyScalar(-overlap * 0.5));
      // swap a bit of velocities
      const va = a.velocity.clone();
      a.velocity.copy(b.velocity.multiplyScalar(0.5));
      b.velocity.copy(va.multiplyScalar(0.5));
    }
  }

  public raycast(origin: THREE.Vector3, dir: THREE.Vector3, distance = 100) {
    const r = new THREE.Raycaster(origin, dir.normalize(), 0, distance);
    return r.intersectObjects(Array.from(this.worldObjects), true);
  }

  public dispose() {
    this.players.clear();
    this.worldObjects.clear();
    this.spatialGrid.clear();
  }
}
import * as THREE from 'three';
import type Player from '@/game/Player';
import { PHYSICS_CONFIG, GAME_CONFIG } from '@/shared/constants';

export default class PhysicsEngine {
  public gravity = PHYSICS_CONFIG.GRAVITY;
  public world: any;
  public players = new Map<string, Player>();
  public staticColliders: THREE.Box3[] = [];
  public spatialGrid = new Map<string, Set<THREE.Box3>>();
  public groundRaycast = new THREE.Raycaster();
  public collisionRaycast = new THREE.Raycaster();
  private cellSize = 50;

  constructor(world: any) {
    this.world = world;
    this.buildStaticColliders();
    this.buildSpatialGrid();
  }

  public update(delta: number) {
    for (const player of this.players.values()) {
      // apply gravity
      player.velocity.y += this.gravity * delta;
      // clamp terminal velocity
      player.velocity.y = Math.max(player.velocity.y, PHYSICS_CONFIG.TERMINAL_VELOCITY);

      // integrate
      player.position.addScaledVector(player.velocity, delta);

      // ground collision
      this.checkGroundCollision(player);

      // building collision
      this.checkBuildingCollision(player);

      // clamp to map bounds
      this.clampToMapBounds(player);
    }
  }

  private checkGroundCollision(player: Player) {
    const groundHeight = this.world.getHeightAt(player.position.x, player.position.z);
    const halfHeight = PHYSICS_CONFIG.PLAYER_HEIGHT / 2;
    const distanceToGround = player.position.y - groundHeight;
    if (distanceToGround <= halfHeight + 0.05) {
      player.position.y = groundHeight + halfHeight;
      player.velocity.y = 0;
      player.isOnGround = true;
      player.isJumping = false;
      player.velocity.x *= PHYSICS_CONFIG.GROUND_FRICTION;
      player.velocity.z *= PHYSICS_CONFIG.GROUND_FRICTION;
    } else {
      player.isOnGround = false;
    }
  }

  private checkBuildingCollision(player: Player) {
    const playerBox = new THREE.Box3().setFromCenterAndSize(player.position.clone(), new THREE.Vector3(PHYSICS_CONFIG.PLAYER_RADIUS * 2, PHYSICS_CONFIG.PLAYER_HEIGHT, PHYSICS_CONFIG.PLAYER_RADIUS * 2));
    const nearby = this.getNearbyBoxes(player.position);
    for (const box of nearby) {
      if (playerBox.intersectsBox(box)) {
        // simple push out along minimal axis
        const overlap = playerBox.clone().intersect(box);
        // push along x if overlap bigger on x axis, else z
        const push = new THREE.Vector3();
        const dx = Math.min(Math.abs(box.max.x - playerBox.min.x), Math.abs(playerBox.max.x - box.min.x));
        const dz = Math.min(Math.abs(box.max.z - playerBox.min.z), Math.abs(playerBox.max.z - box.min.z));
        if (dx < dz) push.x = dx * (player.position.x < (box.min.x + box.max.x) / 2 ? -1 : 1);
        else push.z = dz * (player.position.z < (box.min.z + box.max.z) / 2 ? -1 : 1);
        player.position.add(push);
        if (Math.abs(push.x) > 0) player.velocity.x = 0;
        if (Math.abs(push.z) > 0) player.velocity.z = 0;
      }
    }
  }

  private getNearbyBoxes(position: THREE.Vector3): THREE.Box3[] {
    const keys = this.getNearbyCells(position);
    const out: THREE.Box3[] = [];
    for (const k of keys) {
      const set = this.spatialGrid.get(k);
      if (set) set.forEach((b) => out.push(b));
    }
    return out;
  }

  private buildStaticColliders() {
    if (!this.world) return;
    this.staticColliders = [];
    this.world.buildings?.children.forEach((b: any) => {
      const box = new THREE.Box3().setFromObject(b);
      this.staticColliders.push(box);
    });
  }

  private buildSpatialGrid() {
    this.spatialGrid.clear();
    for (const box of this.staticColliders) {
      const minCell = this.getCellCoord(box.min);
      const maxCell = this.getCellCoord(box.max);
      for (let x = minCell.x; x <= maxCell.x; x++) {
        for (let z = minCell.z; z <= maxCell.z; z++) {
          const key = `${x},${z}`;
          if (!this.spatialGrid.has(key)) this.spatialGrid.set(key, new Set());
          this.spatialGrid.get(key)!.add(box);
        }
      }
    }
  }

  private getCellCoord(v: THREE.Vector3) { return { x: Math.floor(v.x / this.cellSize), z: Math.floor(v.z / this.cellSize) }; }

  private getNearbyCells(position: THREE.Vector3) {
    const c = this.getCellCoord(position);
    const keys: string[] = [];
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) keys.push(`${c.x + dx},${c.z + dz}`);
    return keys;
  }

  public checkPlayerCollision(p1: Player, p2: Player): boolean {
    const dist = p1.position.distanceTo(p2.position);
    if (dist < PHYSICS_CONFIG.PLAYER_RADIUS * 2) {
      const dir = p1.position.clone().sub(p2.position).normalize();
      p1.position.add(dir.clone().multiplyScalar(0.5));
      p2.position.add(dir.clone().multiplyScalar(-0.5));
      return true;
    }
    return false;
  }

  public raycast(origin: THREE.Vector3, direction: THREE.Vector3, maxDistance = 100): any {
    this.groundRaycast.set(origin, direction.normalize());
    const intersectsBuildings = this.groundRaycast.intersectObjects(this.world.buildings?.children || [], true);
    const intersectsTerrain = [] as any[];
    // terrain is a mesh
    if (this.world.terrain) intersectsTerrain.push(...this.groundRaycast.intersectObject(this.world.terrain, true));
    const all = [...intersectsBuildings, ...intersectsTerrain];
    if (all.length === 0) return { hit: false };
    const nearest = all[0];
    return { hit: true, point: nearest.point, distance: nearest.distance, object: nearest.object };
  }

  public applyImpulse(player: Player, impulse: THREE.Vector3) { player.velocity.add(impulse); }

  public addPlayer(player: Player) { this.players.set(player.id, player); }
  public removePlayer(playerId: string) { this.players.delete(playerId); }

  private clampToMapBounds(player: Player) {
    const half = GAME_CONFIG.MAP_SIZE / 2;
    player.position.x = Math.max(-half, Math.min(half, player.position.x));
    player.position.z = Math.max(-half, Math.min(half, player.position.z));
    player.position.y = Math.max(player.position.y, 0);
  }

  public dispose() { this.players.clear(); this.staticColliders.length = 0; this.spatialGrid.clear(); }
}
