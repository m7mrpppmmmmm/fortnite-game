import * as THREE from 'three';

export default class LightingSystem {
  public scene: THREE.Scene;
  public ambientLight!: THREE.AmbientLight;
  public hemisphereLight!: THREE.HemisphereLight;
  public directionalLight!: THREE.DirectionalLight;
  public pointLights: THREE.PointLight[] = [];
  public timeOfDay = 12;
  public sunPosition = new THREE.Vector3(100, 100, 50);
  public isDynamic = false;

  constructor(scene: THREE.Scene, isDynamic = false) {
    this.scene = scene;
    this.isDynamic = isDynamic;
  }

  public initialize(): void {
    this.ambientLight = new THREE.AmbientLight(0x404040, 0.4);
    this.scene.add(this.ambientLight);

    this.hemisphereLight = new THREE.HemisphereLight(0x87CEEB, 0x3a7d44, 0.6);
    this.scene.add(this.hemisphereLight);

    this.directionalLight = new THREE.DirectionalLight(0xffffff, 1.0);
    this.directionalLight.position.copy(this.sunPosition);
    this.directionalLight.castShadow = true;
    this.directionalLight.shadow.mapSize.set(2048, 2048);
    const d = 200;
    this.directionalLight.shadow.camera.left = -d;
    this.directionalLight.shadow.camera.right = d;
    this.directionalLight.shadow.camera.top = d;
    this.directionalLight.shadow.camera.bottom = -d;
    this.directionalLight.shadow.camera.near = 0.5;
    this.directionalLight.shadow.camera.far = 500;
    this.directionalLight.shadow.bias = -0.0001;
    this.directionalLight.shadow.radius = 2;
    this.scene.add(this.directionalLight);
  }

  public update(delta: number): void {
    if (!this.isDynamic) return;
    this.timeOfDay += delta * 0.1;
    if (this.timeOfDay >= 24) this.timeOfDay = 0;
    const angle = (this.timeOfDay / 24) * Math.PI * 2;
    this.sunPosition.x = Math.cos(angle) * 200;
    this.sunPosition.y = Math.sin(angle) * 200;
    this.directionalLight.position.copy(this.sunPosition);
    // intensity smoothing
    const day = (this.timeOfDay >= 6 && this.timeOfDay <= 18);
    const targetDir = day ? 1.0 : 0.2;
    this.directionalLight.intensity = THREE.MathUtils.lerp(this.directionalLight.intensity, targetDir, delta * 0.1);
    this.ambientLight.intensity = THREE.MathUtils.lerp(this.ambientLight.intensity, day ? 0.4 : 0.1, delta * 0.1);
    this.hemisphereLight.intensity = THREE.MathUtils.lerp(this.hemisphereLight.intensity, day ? 0.6 : 0.2, delta * 0.1);
  }

  public addPointLight(position: THREE.Vector3, color = 0xffffff, intensity = 1, distance = 50): THREE.PointLight {
    const light = new THREE.PointLight(color, intensity, distance);
    light.position.copy(position);
    this.scene.add(light);
    this.pointLights.push(light);
    return light;
  }

  public removePointLight(light: THREE.PointLight): void {
    this.scene.remove(light);
    const idx = this.pointLights.indexOf(light);
    if (idx >= 0) this.pointLights.splice(idx, 1);
  }

  public enableShadows(enable: boolean): void {
    this.directionalLight.castShadow = enable;
    for (const p of this.pointLights) p.castShadow = enable;
  }

  public setShadowQuality(q: 'low' | 'medium' | 'high'): void {
    const sizes = { low: 1024, medium: 2048, high: 4096 } as const;
    const s = sizes[q];
    this.directionalLight.shadow.mapSize.set(s, s);
    // require renderer to update shadow map later
  }

  public applyPreset(preset: 'day' | 'sunset' | 'night'): void {
    switch (preset) {
      case 'day':
        this.directionalLight.color.setHex(0xffffff); this.directionalLight.intensity = 1.0; this.ambientLight.intensity = 0.4; break;
      case 'sunset':
        this.directionalLight.color.setHex(0xff8844); this.directionalLight.intensity = 0.7; this.ambientLight.intensity = 0.3; break;
      case 'night':
        this.directionalLight.color.setHex(0x4444ff); this.directionalLight.intensity = 0.2; this.ambientLight.intensity = 0.1; break;
    }
  }

  public dispose(): void {
    this.scene.remove(this.ambientLight, this.hemisphereLight, this.directionalLight);
    this.pointLights.forEach((p) => this.scene.remove(p));
    this.pointLights.length = 0;
    // shadow maps cleanup handled by renderer dispose
  }
}
import * as THREE from 'three';

export default class LightingSystem {
  scene: THREE.Scene;
  ambientLight!: THREE.AmbientLight;
  hemisphereLight!: THREE.HemisphereLight;
  directionalLight!: THREE.DirectionalLight;
  pointLights: THREE.PointLight[] = [];
  timeOfDay: number = 12;
  dayNightCycleEnabled: boolean = false;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.setupLights();
  }

  setupLights(): void {
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    this.scene.add(this.ambientLight);

    this.hemisphereLight = new THREE.HemisphereLight(0x87ceeb, 0x545454, 0.6);
    this.hemisphereLight.position.set(0, 50, 0);
    this.scene.add(this.hemisphereLight);

    this.directionalLight = new THREE.DirectionalLight(0xffffff, 1.0);
    this.directionalLight.position.set(100, 100, 50);
    this.directionalLight.castShadow = true;
    const d = 200;
    const s = this.directionalLight.shadow;
    s.camera.left = -d;
    s.camera.right = d;
    s.camera.top = d;
    s.camera.bottom = -d;
    s.camera.near = 0.5;
    s.camera.far = 500;
    s.mapSize.width = 2048;
    s.mapSize.height = 2048;
    s.bias = -0.0001;
    this.directionalLight.target.position.set(0, 0, 0);
    this.scene.add(this.directionalLight);
    this.scene.add(this.directionalLight.target);
  }

  addPointLight(position: THREE.Vector3, color = 0xffffff, intensity = 1.0, distance = 50): THREE.PointLight {
    const light = new THREE.PointLight(color, intensity, distance);
    light.position.copy(position);
    light.castShadow = false;
    this.scene.add(light);
    this.pointLights.push(light);
    return light;
  }

  update(delta: number): void {
    if (this.dayNightCycleEnabled) {
      this.timeOfDay += delta * 0.1;
      if (this.timeOfDay > 24) this.timeOfDay = 0;
      const angle = (this.timeOfDay / 24) * Math.PI * 2;
      this.directionalLight.position.x = Math.cos(angle) * 100;
      this.directionalLight.position.y = Math.sin(angle) * 100;
      // adjust intensity
      const dayFactor = Math.max(0.1, Math.sin(angle) * 1.0);
      this.directionalLight.intensity = dayFactor * 1.2;
      this.ambientLight.intensity = 0.2 + dayFactor * 0.6;
    }
  }

  setTimeOfDay(hour: number): void {
    this.timeOfDay = hour % 24;
    this.update(0);
  }

  enableDayNightCycle(enabled: boolean): void {
    this.dayNightCycleEnabled = enabled;
  }

  setShadowQuality(quality: 'low' | 'medium' | 'high') {
    switch (quality) {
      case 'low':
        this.directionalLight.castShadow = false;
        break;
      case 'medium':
        this.directionalLight.castShadow = true;
        this.directionalLight.shadow.mapSize.width = 1024;
        this.directionalLight.shadow.mapSize.height = 1024;
        break;
      case 'high':
        this.directionalLight.castShadow = true;
        this.directionalLight.shadow.mapSize.width = 2048;
        this.directionalLight.shadow.mapSize.height = 2048;
        break;
    }
  }

  dispose(): void {
    try {
      this.scene.remove(this.ambientLight);
      this.scene.remove(this.hemisphereLight);
      this.scene.remove(this.directionalLight);
      this.pointLights.forEach((p) => this.scene.remove(p));
      this.pointLights = [];
    } catch (err) {
      console.warn('Lighting dispose error', err);
    }
  }
}
