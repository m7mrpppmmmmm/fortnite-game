import * as THREE from 'three';

export interface TextureAsset { name: string; url: string; repeat?: [number, number]; }
export interface ModelAsset { name: string; url: string; scale?: number; }
export interface SkyboxAsset { name: string; urls: [string, string, string, string, string, string]; }
export interface AudioAsset { name: string; url: string; volume?: number; loop?: boolean; }

export interface AssetManifest {
  textures?: TextureAsset[];
  models?: ModelAsset[];
  skybox?: SkyboxAsset;
  audio?: AudioAsset[];
}

export interface GameEngineConfig {
  canvas?: HTMLCanvasElement;
  mapSize: number;
  shadowQuality: 'low' | 'medium' | 'high';
  enableFog: boolean;
  enableDynamicLighting: boolean;
  maxFPS?: number;
}

export interface WorldConfig {
  mapSize: number;
  terrainSegments: number;
  buildingCount: number;
  treeCount: number;
  seed?: number;
  heightVariation?: number;
}

export interface LightingConfig { ambientIntensity: number; sunIntensity: number; shadowMapSize: number; enableDynamicLighting: boolean; }
export interface SkyConfig { topColor: string; bottomColor: string; cloudCount: number; cloudSpeed: number; fogNear: number; fogFar: number; }

export type GameEngineEvent =
  | 'engine:initialized'
  | 'engine:started'
  | 'engine:stopped'
  | 'engine:update'
  | 'engine:disposed'
  | 'world:generated'
  | 'assets:loading'
  | 'assets:progress'
  | 'assets:loaded'
  | 'assets:error';

export interface GameEngineEventData { type: GameEngineEvent; data?: any; timestamp: number; }

export interface Vector3 { x: number; y: number; z: number; }
export interface BoundingBox { min: Vector3; max: Vector3; }
export interface SpawnPoint { position: Vector3; rotation: number; isValid: boolean; }
import * as THREE from 'three';

export interface GameEngineConfig {
  canvas: HTMLCanvasElement;
  quality: 'low' | 'medium' | 'high' | 'ultra';
  enableShadows: boolean;
  enablePostProcessing: boolean;
  maxFPS: number;
}

export interface WorldConfig {
  mapSize: number;
  terrainDetail: number;
  buildingCount: number;
  treeCount: number;
  rockCount: number;
  seed?: number;
}

export interface LightingConfig {
  ambientIntensity: number;
  sunIntensity: number;
  shadowQuality: 'low' | 'medium' | 'high';
  enableDayNightCycle: boolean;
  timeOfDay: number;
}

export interface SkyboxConfig {
  type: 'day' | 'night' | 'sunset' | 'stormy';
  cloudCount: number;
  cloudSpeed: number;
  enableStars: boolean;
}

export interface AssetInfo {
  name: string;
  path: string;
  type: 'model' | 'texture' | 'audio';
  size?: number;
  loaded: boolean;
}

export interface LoadingProgress {
  loaded: number;
  total: number;
  percentage: number;
  currentItem: string;
}

export interface TerrainData {
  mesh: THREE.Mesh;
  heightMap: number[][];
  size: number;
}

export interface BuildingData {
  id: string;
  type: 'house' | 'warehouse' | 'tower';
  position: THREE.Vector3;
  rotation: number;
  mesh: THREE.Group;
  boundingBox: THREE.Box3;
}

export interface PropData {
  id: string;
  type: 'tree' | 'rock' | 'loot_box' | 'vehicle';
  position: THREE.Vector3;
  mesh: THREE.Object3D;
}

export interface PerformanceStats {
  fps: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  programs: number;
  memoryUsage?: number;
}

export interface QualitySettings {
  shadowMapSize: number;
  pixelRatio: number;
  antialias: boolean;
  maxLights: number;
  lodDistance: number[];
}
