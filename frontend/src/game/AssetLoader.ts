import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader';
import type { AssetManifest, ModelAsset, TextureAsset, SkyboxAsset, AudioAsset } from '@/game/types';

export default class AssetLoader {
  public loadingManager: THREE.LoadingManager;
  public textureLoader: THREE.TextureLoader;
  public gltfLoader: GLTFLoader;
  public cubeLoader: THREE.CubeTextureLoader;
  public audioLoader: THREE.AudioLoader;

  private loadedTextures = new Map<string, THREE.Texture>();
  private loadedModels = new Map<string, THREE.Group>();
  private loadedAudio = new Map<string, AudioBuffer>();

  public totalAssets = 0;
  public loadedAssets = 0;
  private onProgress: ((p: number) => void) | null = null;
  private onComplete: (() => void) | null = null;
  private onError: ((err: Error) => void) | null = null;

  constructor() {
    this.loadingManager = new THREE.LoadingManager();
    this.textureLoader = new THREE.TextureLoader(this.loadingManager);
    this.gltfLoader = new GLTFLoader(this.loadingManager);
    // draco loader optional: will try to attach if available
    try {
      const draco = new DRACOLoader();
      // assume decoder is served from /draco/
      draco.setDecoderPath('/draco/');
      this.gltfLoader.setDRACOLoader(draco);
    } catch (e) {
      // ignore if DRACO not available
    }
    this.cubeLoader = new THREE.CubeTextureLoader(this.loadingManager);
    this.audioLoader = new THREE.AudioLoader(this.loadingManager);

    this.loadingManager.onProgress = (_url, itemsLoaded, itemsTotal) => {
      this.loadedAssets = itemsLoaded;
      this.totalAssets = itemsTotal;
      if (this.onProgress) this.onProgress(this.getProgress());
    };
    this.loadingManager.onLoad = () => {
      if (this.onComplete) this.onComplete();
    };
    this.loadingManager.onError = (_url) => {
      if (this.onError) this.onError(new Error('Failed to load asset: ' + _url));
    };
  }

  public setProgressCallback(cb: (p: number) => void) { this.onProgress = cb; }
  public setCompleteCallback(cb: () => void) { this.onComplete = cb; }
  public setErrorCallback(cb: (err: Error) => void) { this.onError = cb; }

  public getProgress(): number {
    return this.totalAssets > 0 ? (this.loadedAssets / this.totalAssets) * 100 : 0;
  }

  public async loadTexture(name: string, url: string): Promise<THREE.Texture> {
    if (this.loadedTextures.has(name)) return this.loadedTextures.get(name) as THREE.Texture;
    const tex = await new Promise<THREE.Texture>((resolve, reject) => {
      this.textureLoader.load(url, resolve, undefined, reject);
    });
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    this.loadedTextures.set(name, tex);
    return tex;
  }

  public async loadModel(name: string, url: string): Promise<THREE.Group> {
    if (this.loadedModels.has(name)) return (this.loadedModels.get(name) as THREE.Group).clone();
    const gltf = await new Promise<any>((resolve, reject) => this.gltfLoader.load(url, resolve, undefined, reject));
    // enable shadows
    gltf.scene.traverse((child: any) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    this.loadedModels.set(name, gltf.scene);
    return gltf.scene.clone();
  }

  public async loadCubeTexture(name: string, urls: string[]): Promise<THREE.CubeTexture> {
    if (urls.length !== 6) throw new Error('CubeTexture requires 6 urls');
    const tex = await new Promise<THREE.CubeTexture>((resolve, reject) => this.cubeLoader.load(urls, resolve, undefined, reject));
    return tex;
  }

  public async loadAudio(name: string, url: string): Promise<AudioBuffer> {
    if (this.loadedAudio.has(name)) return this.loadedAudio.get(name) as AudioBuffer;
    const buf = await new Promise<AudioBuffer>((resolve, reject) => this.audioLoader.load(url, resolve, undefined, reject));
    this.loadedAudio.set(name, buf);
    return buf;
  }

  public async preloadAssets(manifest: AssetManifest): Promise<void> {
    const tasks: Promise<any>[] = [];
    if (!manifest) return;
    if (manifest.textures) {
      for (const t of manifest.textures) tasks.push(this.loadTexture(t.name, t.url));
    }
    if (manifest.models) {
      for (const m of manifest.models) tasks.push(this.loadModel(m.name, m.url));
    }
    if (manifest.skybox) {
      tasks.push(this.loadCubeTexture(manifest.skybox.name, manifest.skybox.urls));
    }
    if (manifest.audio) {
      for (const a of manifest.audio) tasks.push(this.loadAudio(a.name, a.url));
    }
    this.totalAssets = tasks.length;
    await Promise.all(tasks);
    if (this.onComplete) this.onComplete();
  }

  public getTexture(name: string): THREE.Texture | null { return this.loadedTextures.get(name) || null; }
  public getModel(name: string): THREE.Group | null { const m = this.loadedModels.get(name); return m ? m.clone() : null; }
  public getAudio(name: string): AudioBuffer | null { return this.loadedAudio.get(name) || null; }

  public clearCache() {
    this.loadedTextures.forEach((t) => t.dispose());
    this.loadedTextures.clear();
    this.loadedModels.forEach((g) => g.traverse((c: any) => { if (c.isMesh) { c.geometry?.dispose?.(); } }));
    this.loadedModels.clear();
    this.loadedAudio.clear();
  }

  public getDefaultManifest(): AssetManifest {
    return {
      textures: [
        { name: 'grass', url: '/assets/textures/grass.jpg' },
        { name: 'stone', url: '/assets/textures/stone.jpg' },
        { name: 'wood', url: '/assets/textures/wood.jpg' }
      ],
      models: [
        { name: 'tree', url: '/assets/models/tree.glb' },
        { name: 'rock', url: '/assets/models/rock.glb' },
        { name: 'crate', url: '/assets/models/crate.glb' }
      ],
      skybox: { name: 'sky', urls: ['/assets/sky/px.jpg','/assets/sky/nx.jpg','/assets/sky/py.jpg','/assets/sky/ny.jpg','/assets/sky/pz.jpg','/assets/sky/nz.jpg'] },
      audio: []
    };
  }
}
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader';

export interface LoadProgress {
  loaded: number;
  total: number;
  percentage: number;
  item: string;
}

type ProgressCallback = (progress: LoadProgress) => void;

export interface AssetManifest {
  models: Record<string, string>;
  textures: Record<string, string>;
  audio: Record<string, string>;
}

export default class AssetLoader {
  public loadingManager: THREE.LoadingManager;
  private gltfLoader: GLTFLoader;
  private textureLoader: THREE.TextureLoader;
  private dracoLoader: DRACOLoader;
  private loadedModels: Map<string, THREE.Group> = new Map();
  private loadedTextures: Map<string, THREE.Texture> = new Map();
  private progressCallbacks: ProgressCallback[] = [];

  constructor() {
    this.loadingManager = new THREE.LoadingManager(this.onLoadComplete.bind(this), this.onProgress.bind(this), this.onError.bind(this));
    this.textureLoader = new THREE.TextureLoader(this.loadingManager);
    this.gltfLoader = new GLTFLoader(this.loadingManager);
    this.dracoLoader = new DRACOLoader();
    this.dracoLoader.setDecoderPath('/draco/');
    this.gltfLoader.setDRACOLoader(this.dracoLoader);
  }

  onProgress(url: string, itemsLoaded: number, itemsTotal: number) {
    const percentage = itemsTotal > 0 ? (itemsLoaded / itemsTotal) * 100 : 0;
    const progress: LoadProgress = { loaded: itemsLoaded, total: itemsTotal, percentage, item: url.split('/').pop() || 'unknown' };
    this.progressCallbacks.forEach((cb) => cb(progress));
  }

  onLoadComplete() {
    const progress: LoadProgress = { loaded: 1, total: 1, percentage: 100, item: 'all' };
    this.progressCallbacks.forEach((cb) => cb(progress));
    console.info('All assets loaded successfully');
  }

  onError(url?: string) {
    console.error('Asset load error', url);
  }

  onProgressCallback(cb: ProgressCallback) {
    this.progressCallbacks.push(cb);
  }

  async loadTexture(name: string, path: string): Promise<THREE.Texture> {
    const cached = this.loadedTextures.get(name);
    if (cached) return cached;
    try {
      const texture = await this.textureLoader.loadAsync(path);
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = Math.min(16, (THREE as any).Texture.DEFAULT_IMAGE ? 16 : 1);
      texture.encoding = THREE.sRGBEncoding;
      this.loadedTextures.set(name, texture);
      return texture;
    } catch (err) {
      console.error('Failed to load texture', path, err);
      const placeholder = this.createPlaceholderTexture();
      this.loadedTextures.set(name, placeholder);
      return placeholder;
    }
  }

  async loadModel(name: string, path: string): Promise<THREE.Group> {
    const cached = this.loadedModels.get(name);
    if (cached) return cached.clone();
    try {
      const gltf = await this.gltfLoader.loadAsync(path);
      gltf.scene.traverse((child: any) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
      this.loadedModels.set(name, gltf.scene);
      return gltf.scene.clone();
    } catch (err) {
      console.error('Failed to load model', path, err);
      const placeholder = this.createPlaceholderModel();
      this.loadedModels.set(name, placeholder);
      return placeholder.clone();
    }
  }

  async loadAssetManifest(manifest: AssetManifest): Promise<void> {
    const texturePromises = Object.entries(manifest.textures || {}).map(([k, p]) => this.loadTexture(k, p));
    const modelPromises = Object.entries(manifest.models || {}).map(([k, p]) => this.loadModel(k, p));
    await Promise.all([...texturePromises, ...modelPromises]);
  }

  getModel(name: string): THREE.Group | null {
    const m = this.loadedModels.get(name);
    return m ? m.clone() : null;
  }

  getTexture(name: string): THREE.Texture | null {
    return this.loadedTextures.get(name) || null;
  }

  createPlaceholderTexture(color = 0xff00ff): THREE.Texture {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ff00ff';
    ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(canvas);
  }

  createPlaceholderModel(): THREE.Group {
    const g = new THREE.Group();
    const geom = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshStandardMaterial({ color: 0xff00ff });
    const mesh = new THREE.Mesh(geom, mat);
    g.add(mesh);
    return g;
  }

  preloadEssentialAssets(): Promise<void> {
    // Implementation left to manifest; placeholder resolves immediately
    return Promise.resolve();
  }

  dispose(): void {
    this.loadedTextures.forEach((t) => t.dispose());
    this.loadedTextures.clear();
    this.loadedModels.clear();
    this.dracoLoader.dispose();
  }
}
