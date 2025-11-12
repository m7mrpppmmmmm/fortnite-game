export { InputManager, type Platform, type InputSettings, type InputState, DEFAULT_INPUT_STATE } from '../InputManager';
export { KeyboardHandler } from './KeyboardHandler';
export { MouseHandler } from './MouseHandler';
export { TouchHandler } from './TouchHandler';
export { GamepadHandler } from './GamepadHandler';

export interface InputHandler {
  initialize(): void;
  update(delta: number): void;
  setSettings(settings: any): void;
  dispose(): void;
}

export type InputAction =
  | 'shoot'
  | 'aim'
  | 'reload'
  | 'jump'
  | 'interact'
  | 'buildMode'
  | 'rotatePiece'
  | 'switchWeapon'
  | 'pause'
  | 'menu';

export interface JoystickState {
  x: number;
  y: number;
  distance: number;
  angle: number;
  isActive: boolean;
}

export interface GamepadInfo {
  id: string;
  index: number;
  connected: boolean;
  buttons: number;
  axes: number;
  mapping: 'standard' | 'unknown';
}
