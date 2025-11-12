import * as THREE from 'three';
import EventEmitter from '@/game/utils/EventEmitter';
import AssetLoader from '@/game/AssetLoader';
import LightingSystem from '@/game/LightingSystem';
import SkySystem from '@/game/SkySystem';
import World from '@/game/World';
import { DEFAULT_ENGINE_CONFIG } from '@/game/config';
import type { GameEngineConfig } from '@/game/types';

/**
 * Singleton GameEngine - manages scene, camera, renderer and loop
 */
export default class GameEngine {
  private static instance: GameEngine | null = null;

  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;
  public canvas: HTMLCanvasElement | null = null;
  public clock: THREE.Clock;
  public isRunning = false;
  private animationFrameId: number | null = null;
  public world: World | null = null;
  public lighting: LightingSystem | null = null;
  public sky: SkySystem | null = null;
  public assetLoader: AssetLoader;
  public eventEmitter: EventEmitter;
  private config: Partial<GameEngineConfig> = DEFAULT_ENGINE_CONFIG;

  private constructor() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 2000);
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // tone mapping & color space
    // @ts-expect-error three types may differ across versions
    if ('outputColorSpace' in this.renderer) (this.renderer as any).outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;

    this.clock = new THREE.Clock();
    this.assetLoader = new AssetLoader();
    this.eventEmitter = EventEmitter.getInstance();
  }

  public static getInstance(): GameEngine {
    if (!GameEngine.instance) GameEngine.instance = new GameEngine();
    return GameEngine.instance;
  }

  public async initialize(canvas: HTMLCanvasElement, config?: Partial<GameEngineConfig>): Promise<void> {
    this.canvas = canvas;
    if (config) this.config = { ...this.config, ...config };

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, (this.config.maxFPS && this.config.maxFPS < 60) ? 1 : 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.domElement.style.display = 'block';
    canvas.parentElement?.appendChild(this.renderer.domElement);

    // camera default position
    this.camera.position.set(0, 50, 100);
    this.camera.lookAt(0, 0, 0);

    window.addEventListener('resize', this.resize);

    // initialize systems
    this.lighting = new LightingSystem(this.scene, !!this.config.enableDynamicLighting);
    this.lighting.initialize();

    this.sky = new SkySystem(this.scene);
    try {
      await this.sky.initialize(this.assetLoader);
    } catch (e) {
      // sky can fall back to simple background
      console.warn('Sky initialization failed:', e);
    }

    this.world = new World(this.scene, (this.config.mapSize as number) || 1000);
    await this.world.generate();

    this.eventEmitter.emit('engine:initialized', { timestamp: Date.now() });
  }

  public start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.eventEmitter.emit('engine:started', { timestamp: Date.now() });
    this.animate();
  }

  public stop(): void {
    this.isRunning = false;
    if (this.animationFrameId) cancelAnimationFrame(this.animationFrameId);
    this.eventEmitter.emit('engine:stopped', { timestamp: Date.now() });
    this.animationFrameId = null;
  }

  private animate = (): void => {
    if (!this.isRunning) return;
    const delta = this.clock.getDelta();
    this.update(delta);
    this.render();
    this.animationFrameId = requestAnimationFrame(this.animate);
  };

  public update(delta: number): void {
    this.world?.update(delta);
    this.sky?.update(delta);
    this.lighting?.update(delta);
    this.eventEmitter.emit('engine:update', { delta, timestamp: Date.now() });
  }

  public render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  public resize = (): void => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  };

  public dispose(): void {
    this.stop();
    this.world?.dispose();
    this.lighting?.dispose();
    this.sky?.dispose();

    // dispose scene children
    this.scene.traverse((obj: any) => {
      if (obj.isMesh) {
        obj.geometry?.dispose?.();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose && m.dispose());
          else obj.material.dispose && obj.material.dispose();
        }
      }
    });

    this.renderer.dispose();
    window.removeEventListener('resize', this.resize);
    this.eventEmitter.emit('engine:disposed', { timestamp: Date.now() });
    GameEngine.instance = null;
  }

  // helpers
  public getCamera(): THREE.PerspectiveCamera {
    return this.camera;
  }

  public getScene(): THREE.Scene {
    return this.scene;
  }

  public getRenderer(): THREE.WebGLRenderer {
    return this.renderer;
  }

  public addToScene(object: THREE.Object3D): void {
    this.scene.add(object);
  }

  public removeFromScene(object: THREE.Object3D): void {
    this.scene.remove(object);
  }
}
import * as THREE from 'three';
import World from './World';
import LightingSystem from './LightingSystem';
import SkyboxManager from './SkyboxManager';
import AssetLoader from './AssetLoader';
import MaterialLibrary from './MaterialLibrary';

export interface GameEngineOptions {
  quality?: 'low' | 'medium' | 'high' | 'ultra';
}

export class GameEngine {
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;
  public world!: World;
  public lightingSystem!: LightingSystem;
  public skyboxManager!: SkyboxManager;
  public assetLoader: AssetLoader;
  public materialLibrary: MaterialLibrary;
  public clock: THREE.Clock;
  public isRunning: boolean = false;
  private animationFrameId: number | null = null;
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement, options?: GameEngineOptions) {
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);
    this.scene.fog = new THREE.Fog(0x87ceeb, 50, 500);

    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 2000);
    this.camera.position.set(0, 50, 100);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: false });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.physicallyCorrectLights = true;

    this.clock = new THREE.Clock();
    this.assetLoader = new AssetLoader();
    this.materialLibrary = new MaterialLibrary(this.assetLoader);

    // start async init but do not block constructor
    void this.init();
  }

  async init(): Promise<void> {
    this.lightingSystem = new LightingSystem(this.scene);
    this.skyboxManager = new SkyboxManager(this.scene, this.assetLoader);
    await this.skyboxManager.loadSkybox('day');

    this.world = new World(this.scene, this.assetLoader, this.materialLibrary);
    await this.world.generate();

    window.addEventListener('resize', this.handleResize.bind(this));
    console.info('GameEngine initialized successfully');
  }

  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.animate();
    console.info('GameEngine started');
  }

  stop(): void {
    this.isRunning = false;
    if (this.animationFrameId) cancelAnimationFrame(this.animationFrameId);
    this.animationFrameId = null;
    console.info('GameEngine stopped');
  }

  private animate(): void {
    if (!this.isRunning) return;
    const delta = this.clock.getDelta();
    try {
      this.world?.update?.(delta);
      this.skyboxManager?.update?.(delta);
      this.lightingSystem?.update?.(delta);
      this.renderer.render(this.scene, this.camera);
    } catch (err) {
      console.error('Error in game loop', err);
    }
    this.animationFrameId = requestAnimationFrame(this.animate.bind(this));
  }

  handleResize(): void {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  dispose(): void {
    this.stop();
    window.removeEventListener('resize', this.handleResize.bind(this));
    try {
      this.world?.dispose?.();
      this.skyboxManager?.dispose?.();
      this.lightingSystem?.dispose?.();
      this.renderer.dispose();
      this.scene.clear();
    } catch (err) {
      console.warn('Error during dispose', err);
    }
    console.info('GameEngine disposed');
  }

  getScene(): THREE.Scene {
    return this.scene;
  }

  getCamera(): THREE.PerspectiveCamera {
    return this.camera;
  }

  getRenderer(): THREE.WebGLRenderer {
    return this.renderer;
  }

  setQuality(quality: 'low' | 'medium' | 'high' | 'ultra'): void {
    switch (quality) {
      case 'low':
        this.renderer.shadowMap.enabled = false;
        this.renderer.setPixelRatio(1);
        break;
      case 'medium':
        this.renderer.shadowMap.enabled = true;
        this.renderer.setPixelRatio(1.5);
        break;
      case 'high':
        this.renderer.shadowMap.enabled = true;
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        break;
      case 'ultra':
        this.renderer.shadowMap.enabled = true;
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        break;
    }
  }

  enableStats(): void {
    // dev helper: users can add stats.js manually in dev environment
    // left as placeholder
  }
}

export default GameEngine;
