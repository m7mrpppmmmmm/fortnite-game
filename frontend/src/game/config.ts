import { GAME_CONFIG } from '@/shared/constants';
import type { GameEngineConfig, WorldConfig, LightingConfig, SkyConfig } from '@/game/types';

export const DEFAULT_ENGINE_CONFIG: Partial<GameEngineConfig> = {
  mapSize: GAME_CONFIG.MAP_SIZE,
  shadowQuality: 'medium',
  enableFog: true,
  enableDynamicLighting: false,
  maxFPS: 60,
};

export const DEFAULT_WORLD_CONFIG: WorldConfig = {
  mapSize: 1000,
  terrainSegments: 128,
  buildingCount: 75,
  treeCount: 250,
  heightVariation: 20,
};

export const DEFAULT_LIGHTING_CONFIG: LightingConfig = {
  ambientIntensity: 0.4,
  sunIntensity: 1.0,
  shadowMapSize: 2048,
  enableDynamicLighting: false,
};

export const DEFAULT_SKY_CONFIG: SkyConfig = {
  topColor: '#87CEEB',
  bottomColor: '#E0F6FF',
  cloudCount: 25,
  cloudSpeed: 0.5,
  fogNear: 100,
  fogFar: 800,
};

export const QUALITY_PRESETS = {
  low: { shadowQuality: 'low', shadowMapSize: 1024, terrainSegments: 64, buildingCount: 40, treeCount: 100, enableFog: true, fogFar: 500 },
  medium: { shadowQuality: 'medium', shadowMapSize: 2048, terrainSegments: 128, buildingCount: 75, treeCount: 250, enableFog: true, fogFar: 800 },
  high: { shadowQuality: 'high', shadowMapSize: 4096, terrainSegments: 256, buildingCount: 100, treeCount: 400, enableFog: true, fogFar: 1200 }
} as const;

export const CAMERA_CONFIG = {
  FOV: 75,
  NEAR: 0.1,
  FAR: 2000,
  INITIAL_POSITION: { x: 0, y: 50, z: 100 },
  INITIAL_LOOK_AT: { x: 0, y: 0, z: 0 },
};

export const RENDERER_CONFIG = {
  ANTIALIAS: true,
  ALPHA: false,
  POWER_PREFERENCE: 'high-performance' as WebGLPowerPreference,
  TONE_MAPPING: 'ACESFilmic',
  TONE_MAPPING_EXPOSURE: 1.0,
  MAX_PIXEL_RATIO: 2,
};

export const PERFORMANCE_CONFIG = {
  TARGET_FPS: 60,
  MIN_FPS: 30,
  ENABLE_STATS: process.env.NODE_ENV === 'development',
  ENABLE_LOD: true,
  LOD_DISTANCES: [50, 150, 300],
};

export function getQualityPreset(quality: 'low' | 'medium' | 'high') {
  return QUALITY_PRESETS[quality];
}

export function detectQuality(): 'low' | 'medium' | 'high' {
  const isMobile = /Android|iPhone|iPad/i.test(navigator.userAgent);
  if (isMobile) return 'low';
  return 'medium';
}
