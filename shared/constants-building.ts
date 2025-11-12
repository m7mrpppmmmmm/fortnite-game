/**
 * shared/constants-building.ts - Building System constants
 * Add to existing constants file with these new definitions
 */

// Building costs in wood per piece
export const BUILDING_COSTS = {
  wall: 10,
  floor: 10,
  ramp: 10,
  roof: 10,
} as const;

// Building system configuration
export const BUILDING_CONFIG = {
  MAX_MATERIALS: 999,
  BUILD_DISTANCE: 5, // meters
  BUILDING_HEALTH: 200, // HP per piece
  GRID_SIZE: 1.0, // meters
  MAX_BUILD_HEIGHT: 30, // meters
  MAX_PIECES_PER_PLAYER: 500, // piece limit per player
  PREVIEW_OPACITY: 0.6,
  VALID_COLOR: 0x00FF00, // Green
  INVALID_COLOR: 0xFF0000, // Red
} as const;

// Harvest system configuration
export const HARVEST_CONFIG = {
  TREE_HEALTH: 100,
  TREE_WOOD_YIELD: 30,
  CRATE_HEALTH: 50,
  CRATE_WOOD_YIELD: 30,
  PICKAXE_DAMAGE: 50,
  HARVEST_RATE: 0.2, // Progress per second
  HARVEST_DISTANCE: 5, // meters
  TREE_HARVEST_TIME: 5, // seconds
  CRATE_HARVEST_TIME: 3, // seconds
} as const;

// Building piece dimensions (for reference)
export const PIECE_DIMENSIONS = {
  wall: {
    width: 1,
    height: 3,
    depth: 0.2,
  },
  floor: {
    width: 1,
    height: 0.2,
    depth: 1,
  },
  ramp: {
    width: 1,
    height: 3,
    depth: 1,
  },
  roof: {
    width: 1,
    height: 0.5,
    depth: 1,
  },
} as const;

// Key bindings for building
export const BUILDING_KEYBINDS = {
  TOGGLE_BUILD_MODE: 'q',
  PIECE_WALL: 'f1',
  PIECE_FLOOR: 'f2',
  PIECE_RAMP: 'f3',
  PIECE_ROOF: 'f4',
  ROTATE_PIECE: 'g',
  PLACE_PIECE: 'mouse_left',
  CANCEL: 'mouse_right',
  START_HARVEST: 'mouse_right',
} as const;

// Anti-cheat validation bounds
export const BUILDING_VALIDATION = {
  MAX_PLACEMENT_DISTANCE_FROM_PLAYER: 10, // meters
  ALLOWED_ROTATIONS: [0, 90, 180, 270], // degrees
  VALID_GRID_SIZES: [0.5, 1.0, 2.0], // meters
  MAX_BUILD_HEIGHT: 50, // maximum build height in world
  MIN_BUILD_HEIGHT: 0, // minimum build height
} as const;
