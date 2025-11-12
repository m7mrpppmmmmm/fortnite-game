// Consolidated shared constants for game configuration (Stages 1-6)

// General game configuration
export const GAME_CONFIG = {
  MAP_SIZE: 1000,
  MAX_PLAYERS: 100,
  LOBBY_COUNTDOWN: 30, // seconds
  MATCH_DURATION: 1200, // seconds (20 minutes)
} as const;

// Graphics / World
export const GRAPHICS_CONFIG = {
  DEFAULT_FOV: 75,
  NEAR_PLANE: 0.1,
  FAR_PLANE: 2000,
  SHADOW_MAP_SIZE: 2048,
  MAX_PIXEL_RATIO: 2,
  TARGET_FPS: 60,
} as const;

export const WORLD_CONFIG = {
  TERRAIN_SEGMENTS: 128,
  HEIGHT_VARIATION: 20,
  BUILDING_MIN_SIZE: 10,
  BUILDING_MAX_SIZE: 30,
  BUILDING_MIN_HEIGHT: 10,
  BUILDING_MAX_HEIGHT: 50,
  TREE_MIN_HEIGHT: 3,
  TREE_MAX_HEIGHT: 8,
  TREE_TRUNK_RADIUS: 0.4,
} as const;

export const SKY_COLORS = {
  DAY_TOP: 0x87CEEB,
  DAY_BOTTOM: 0xE0F6FF,
  SUNSET_TOP: 0xFF8844,
  SUNSET_BOTTOM: 0xFFCC88,
  NIGHT_TOP: 0x000033,
  NIGHT_BOTTOM: 0x000011,
} as const;

export const FOG_CONFIG = {
  COLOR: 0x87CEEB,
  NEAR: 100,
  FAR: 800,
  STORM_NEAR: 20,
  STORM_FAR: 200,
} as const;

// Player stats
export const PLAYER_STATS = {
  MAX_HEALTH: 100,
  MAX_SHIELD: 100,
  WALK_SPEED: 5, // m/s
  RUN_SPEED: 8,
  JUMP_HEIGHT: 2, // meters
  FALL_DAMAGE_THRESHOLD: 10, // meters
} as const;

// Physics constants
export const PHYSICS_CONFIG = {
  GRAVITY: -20, // m/s^2
  TERMINAL_VELOCITY: -50,
  GROUND_FRICTION: 0.9,
  AIR_RESISTANCE: 0.98,
  JUMP_VELOCITY: 8,
  PLAYER_HEIGHT: 1.8,
  PLAYER_RADIUS: 0.5,
  COLLISION_MARGIN: 0.01,
  MAX_SLOPE_ANGLE: 45,
  STEP_HEIGHT: 0.5,
} as const;

// Camera constants
export const CAMERA_CONFIG = {
  DEFAULT_DISTANCE: 7,
  MIN_DISTANCE: 1,
  MAX_DISTANCE: 15,
  DEFAULT_HEIGHT: 2.5,
  DEFAULT_ANGLE: 0,
  MIN_ANGLE: -60,
  MAX_ANGLE: 60,
  SMOOTHNESS: 0.15,
  ROTATION_SPEED: 0.002,
  ZOOM_SPEED: 0.5,
  COLLISION_OFFSET: 0.5,
} as const;

// Animation constants
export const ANIMATION_CONFIG = {
  TRANSITION_DURATION: 0.2,
  IDLE_SPEED: 1.0,
  WALK_SPEED: 1.0,
  RUN_SPEED: 1.5,
  JUMP_SPEED: 1.0,
  FALL_SPEED: 1.0,
} as const;

// Storm settings
export const STORM_CONFIG = {
  DAMAGE_PER_SECOND: 5,
  SHRINK_INTERVALS: [120, 180, 240, 300, 360],
  FINAL_RADIUS: 50,
  INITIAL_RADIUS: 500,
} as const;

// Weapon stats
export const WEAPON_STATS = {
  rifle: { damage: 30, fireRate: 0.1, magazineSize: 30, reloadTime: 2.5, range: 100 },
  shotgun: { damage: 80, fireRate: 0.8, magazineSize: 8, reloadTime: 3, range: 20 },
  pistol: { damage: 20, fireRate: 0.15, magazineSize: 15, reloadTime: 1.5, range: 50 },
  sniper: { damage: 100, fireRate: 1.5, magazineSize: 5, reloadTime: 3.5, range: 200 },
} as const;

// Building costs and config
export const BUILDING_COSTS = { wall: 10, floor: 10, ramp: 10, roof: 10 } as const;
export const BUILDING_CONFIG = { MAX_MATERIALS: 999, BUILD_DISTANCE: 5, BUILDING_HEALTH: 200 } as const;

// Fall damage config
export const FALL_DAMAGE_CONFIG = { THRESHOLD: 10, DAMAGE_PER_METER: 10, MAX_DAMAGE: 100 } as const;
