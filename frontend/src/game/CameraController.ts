import * as THREE from 'three';
import type Player from '@/game/Player';
import { clamp } from '@/game/utils/MathUtils';
import { CAMERA_CONFIG } from '@/shared/constants';

export default class CameraController {
  public camera: THREE.PerspectiveCamera;
  public target: Player | null = null;
  public offset = new THREE.Vector3(0, CAMERA_CONFIG.DEFAULT_HEIGHT, -CAMERA_CONFIG.DEFAULT_DISTANCE);
  public currentPosition = new THREE.Vector3();
  public currentLookAt = new THREE.Vector3();
  public distance = CAMERA_CONFIG.DEFAULT_DISTANCE;
  public height = CAMERA_CONFIG.DEFAULT_HEIGHT;
  public angle = CAMERA_CONFIG.DEFAULT_ANGLE;
  public minAngle = CAMERA_CONFIG.MIN_ANGLE;
  public maxAngle = CAMERA_CONFIG.MAX_ANGLE;
  public smoothness = CAMERA_CONFIG.SMOOTHNESS;
  public collisionRaycaster = new THREE.Raycaster();
  public isColliding = false;
  public minDistance = CAMERA_CONFIG.MIN_DISTANCE;
  public maxDistance = CAMERA_CONFIG.MAX_DISTANCE;

  constructor(camera: THREE.PerspectiveCamera) {
    this.camera = camera;
    this.currentPosition.copy(camera.position);
  }

  public setTarget(player: Player) {
    this.target = player;
    if (player) {
      this.currentPosition.copy(player.position).add(this.offset);
      this.currentLookAt.copy(player.position);
      this.camera.position.copy(this.currentPosition);
      this.camera.lookAt(this.currentLookAt);
    }
  }

  public update(_delta: number) {
    if (!this.target) return;
    const ideal = new THREE.Vector3().copy(this.target.position);
    ideal.y += this.height;
    ideal.x -= Math.sin(this.target.rotation.y) * this.distance;
    ideal.z -= Math.cos(this.target.rotation.y) * this.distance;

    // collision check (ray from target to ideal)
    const dir = ideal.clone().sub(this.target.position);
    this.collisionRaycaster.set(this.target.position, dir.clone().normalize());
    const intersects = this.collisionRaycaster.intersectObjects(this.target?.mesh.parent?.children || [], true);
    if (intersects.length > 0 && intersects[0].distance < dir.length()) {
      const hit = intersects[0];
      const safePos = hit.point.clone().add(hit.face?.normal.clone().multiplyScalar(-CAMERA_CONFIG.COLLISION_OFFSET || -0.5));
      this.currentPosition.lerp(safePos, this.smoothness);
      this.isColliding = true;
    } else {
      this.currentPosition.lerp(ideal, this.smoothness);
      this.isColliding = false;
    }

    this.currentLookAt.lerp(this.target.position, this.smoothness);
    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentLookAt);
  }

  public rotate(deltaX: number, deltaY: number) {
    if (!this.target) return;
    const yaw = this.target.rotation.y + deltaX;
    this.target.rotate(yaw);
    this.angle = clamp(this.angle + deltaY, this.minAngle, this.maxAngle);
    // update height based on angle
    this.height = this.distance * Math.sin((this.angle * Math.PI) / 180) + CAMERA_CONFIG.DEFAULT_HEIGHT;
  }

  public zoom(delta: number) {
    this.distance = clamp(this.distance + delta, this.minDistance, this.maxDistance);
  }

  public setDistance(d: number) { this.distance = clamp(d, this.minDistance, this.maxDistance); }
  public setHeight(h: number) { this.height = Math.max(0, h); }
  public setSmoothness(s: number) { this.smoothness = clamp(s, 0.01, 1.0); }

  public shake(_intensity: number, _duration: number) {
    // simple placeholder: could implement per-frame shake
  }

  public getViewDirection(): THREE.Vector3 {
    const v = new THREE.Vector3();
    this.camera.getWorldDirection(v);
    return v.normalize();
  }

  public worldToScreen(worldPos: THREE.Vector3): THREE.Vector2 {
    const pos = worldPos.clone();
    pos.project(this.camera);
    const x = (pos.x + 1) / 2 * window.innerWidth;
    const y = (-pos.y + 1) / 2 * window.innerHeight;
    return new THREE.Vector2(x, y);
  }

  public screenToWorld(screenPos: THREE.Vector2, distance: number) {
    const ndc = new THREE.Vector3((screenPos.x / window.innerWidth) * 2 - 1, -(screenPos.y / window.innerHeight) * 2 + 1, 0.5);
    ndc.unproject(this.camera);
    const dir = ndc.sub(this.camera.position).normalize();
    return this.camera.position.clone().add(dir.multiplyScalar(distance));
  }

  public reset() {
    this.distance = CAMERA_CONFIG.DEFAULT_DISTANCE;
    this.height = CAMERA_CONFIG.DEFAULT_HEIGHT;
    this.angle = CAMERA_CONFIG.DEFAULT_ANGLE;
    this.smoothness = CAMERA_CONFIG.SMOOTHNESS;
  }

  public dispose() { this.target = null; }
}
