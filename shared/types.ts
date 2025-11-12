// Shared TypeScript types used by both frontend and backend (where applicable)

// Vector3D for positions and rotations
export interface Vector3D {
  x: number;
  y: number;
  z: number;
}

// Player data
export interface PlayerData {
  id: string;
  user_id?: number; // Database user ID (optional, new)
  username: string;
  is_authenticated: boolean; // whether the player is authenticated (new)
  position: Vector3D;
  rotation: Vector3D;
  health: number;
  shield: number;
  currentWeapon: WeaponType | null;
  isAlive: boolean;
  kills: number;
}

// Weapon types
export enum WeaponType {
  RIFLE = 'rifle',
  SHOTGUN = 'shotgun',
  PISTOL = 'pistol',
  SNIPER = 'sniper'
}

// Building types
export enum BuildingType {
  WALL = 'wall',
  FLOOR = 'floor',
  RAMP = 'ramp',
  ROOF = 'roof'
}

// Game state
export enum GameState {
  LOBBY = 'lobby',
  STARTING = 'starting',
  PLAYING = 'playing',
  ENDED = 'ended'
}

// WebSocket message types
export enum MessageType {
  PLAYER_MOVE = 'player_move',
  PLAYER_SHOOT = 'player_shoot',
  PLAYER_BUILD = 'player_build',
  PLAYER_HIT = 'player_hit',
  PLAYER_DEATH = 'player_death',
  GAME_STATE_UPDATE = 'game_state_update',
  STORM_UPDATE = 'storm_update'
}

// New message types for auth and stats
export enum MessageTypeAuth {
  AUTH_REQUIRED = 'auth_required',
  USER_STATS_UPDATE = 'user_stats_update',
}


// Room data
export interface RoomData {
  id: string;
  code: string;
  players: PlayerData[];
  maxPlayers: number;
  state: GameState;
  stormRadius: number;
  stormCenter: Vector3D;
}
