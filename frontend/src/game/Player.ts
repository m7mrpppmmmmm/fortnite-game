import * as THREE from 'three';
import type AssetLoader from '@/game/AssetLoader';
import AnimationController from '@/game/AnimationController';
import type { PlayerState } from '@/game/types';
import { PLAYER_STATS } from '@/shared/constants';

export default class Player {
  public id: string;
  public userId: number | null = null;
  public username: string;
  public isLocalPlayer: boolean;

  public mesh: THREE.Group;
  public model: THREE.Group | null = null;
  public collider: THREE.Mesh;
  public nameTag: THREE.Sprite | null = null;

  public position = new THREE.Vector3();
  public velocity = new THREE.Vector3();
  public rotation = new THREE.Euler(0, 0, 0);
  public isOnGround = false;
  public isJumping = false;
  public isCrouching = false;
  public moveSpeed = PLAYER_STATS.WALK_SPEED;
  public jumpVelocity = Math.sqrt(2 * Math.abs(-20) * PLAYER_STATS.JUMP_HEIGHT);

  public health = PLAYER_STATS.MAX_HEALTH;
  public shield = 0;
  public isAlive = true;
  public kills = 0;
  public currentWeapon: string | null = null;
  public materials = 0;

  public animationController: AnimationController | null = null;
  public mixer: THREE.AnimationMixer | null = null;

  private scene: THREE.Scene;

  constructor(id: string, username = 'Player', isLocalPlayer = false, scene?: THREE.Scene) {
    this.id = id;
    this.username = username;
    this.isLocalPlayer = isLocalPlayer;
    this.scene = scene as THREE.Scene;

    this.mesh = new THREE.Group();
    // collider placeholder: cylinder (capsule would require custom geometry)
    const colGeo = new THREE.CylinderGeometry(0.5, 0.5, 1.8, 8);
    const colMat = new THREE.MeshBasicMaterial({ color: 0xff00ff, wireframe: true, visible: false });
    this.collider = new THREE.Mesh(colGeo, colMat);
    this.collider.position.y = 0.9;
    this.mesh.add(this.collider);

    // initial position
    this.position.set(0, 2, 0);
    this.mesh.position.copy(this.position);
    this.scene?.add(this.mesh);
  }

  public async initialize(assetLoader: AssetLoader) {
    try {
      const model = await assetLoader.getModel ? assetLoader.getModel('player') : null;
      if (model) {
        this.model = model;
        this.model.scale.setScalar(1);
        this.mesh.add(this.model);
        this.mixer = new THREE.AnimationMixer(this.model);
        this.animationController = new AnimationController(this.model);
      } else {
        // placeholder body
        const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 1.0, 4, 8), new THREE.MeshStandardMaterial({ color: 0x4488ff }));
        body.castShadow = true;
        body.receiveShadow = true;
        body.position.y = 0.9;
        this.mesh.add(body);
      }

      // name tag
      const canvas = document.createElement('canvas');
      canvas.width = 256; canvas.height = 64;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#fff'; ctx.font = '28px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(this.username, canvas.width / 2, 40);
      const tex = new THREE.CanvasTexture(canvas);
      const spriteMat = new THREE.SpriteMaterial({ map: tex });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.scale.set(2, 0.5, 1);
      sprite.position.set(0, 2.2, 0);
      this.nameTag = sprite;
      this.mesh.add(sprite);
    } catch (e) {
      // fallback
    }
  }

  public update(delta: number, _physicsEngine?: any) {
    // update position from velocity
    this.position.addScaledVector(this.velocity, delta);
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.rotation.y;

    // animation update
    this.animationController?.update(delta);
    this.mixer?.update(delta);
    // keep name tag above head
    if (this.nameTag) this.nameTag.position.set(0, 2.2, 0);
  }

  public move(direction: THREE.Vector3, isRunning = false) {
    const speed = isRunning ? PLAYER_STATS.RUN_SPEED : PLAYER_STATS.WALK_SPEED;
    const dir = direction.clone();
    if (dir.lengthSq() > 0) dir.normalize();
    this.velocity.x = dir.x * speed;
    this.velocity.z = dir.z * speed;
  }

  public jump() {
    if (!this.isOnGround) return;
    this.velocity.y = this.jumpVelocity;
    this.isJumping = true;
    this.isOnGround = false;
  }

  public rotate(yaw: number) {
    this.rotation.y = yaw;
    this.mesh.rotation.y = yaw;
  }

  public lookAt(target: THREE.Vector3) {
    const dir = target.clone().sub(this.position);
    const angle = Math.atan2(dir.x, dir.z);
    this.rotate(angle);
  }

  public takeDamage(amount: number) {
    let remaining = amount;
    if (this.shield > 0) {
      const used = Math.min(this.shield, remaining);
      this.shield -= used;
      remaining -= used;
    }
    this.health = Math.max(0, this.health - remaining);
    if (this.health <= 0) this.handleDeath();
  }

  public heal(amount: number) { this.health = Math.min(PLAYER_STATS.MAX_HEALTH, this.health + amount); }
  public addShield(amount: number) { this.shield = Math.min(PLAYER_STATS.MAX_SHIELD ?? 100, this.shield + amount); }

  private handleDeath() {
    this.isAlive = false;
    // hide collider
    this.collider.visible = false;
  }

  public respawn(spawnPoint: THREE.Vector3) {
    this.position.copy(spawnPoint);
    this.mesh.position.copy(this.position);
    this.health = PLAYER_STATS.MAX_HEALTH;
    this.shield = 0;
    this.velocity.set(0, 0, 0);
    this.isAlive = true;
    this.collider.visible = true;
  }

  public getForwardDirection(): THREE.Vector3 {
    return new THREE.Vector3(Math.sin(this.rotation.y), 0, Math.cos(this.rotation.y)).normalize();
  }

  public getRightDirection(): THREE.Vector3 {
    const f = this.getForwardDirection();
    return new THREE.Vector3(f.z, 0, -f.x).normalize();
  }

  public getWorldPosition(): THREE.Vector3 { return this.position.clone(); }
  public setPosition(p: THREE.Vector3) { this.position.copy(p); this.mesh.position.copy(p); }

  public dispose() {
    this.scene.remove(this.mesh);
    this.mesh.traverse((c: any) => { if (c.isMesh) { c.geometry?.dispose?.(); c.material?.dispose?.(); } });
  }
}
