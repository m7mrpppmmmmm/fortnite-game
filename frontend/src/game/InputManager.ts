import { EventEmitter } from 'events';
import { KeyboardHandler } from './input/KeyboardHandler';
import { MouseHandler } from './input/MouseHandler';
import { TouchHandler } from './input/TouchHandler';
import { GamepadHandler } from './input/GamepadHandler';

export type Platform = 'pc' | 'mobile' | 'tablet' | 'gamepad';

export interface InputSettings {
  mouseSensitivity: number;
  touchSensitivity: number;
  gamepadSensitivity: number;
  invertY: boolean;
  gamepadDeadzone: number;
  vibrationEnabled: boolean;
  buttonLayout: 'default' | 'custom';
  joystickSide: 'left' | 'right';
}

export interface InputState {
  // Movement
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;

  // Actions
  jump: boolean;
  run: boolean;
  crouch: boolean;
  shoot: boolean;
  aim: boolean;
  reload: boolean;
  interact: boolean;

  // Building
  buildMode: boolean;
  rotatePiece: boolean;

  // Weapons
  weaponSlot1: boolean;
  weaponSlot2: boolean;
  weaponSlot3: boolean;

  // Building pieces
  pieceType1: boolean;
  pieceType2: boolean;
  pieceType3: boolean;
  pieceType4: boolean;

  // UI
  pause: boolean;
  menu: boolean;
}

export const DEFAULT_INPUT_STATE: InputState = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  jump: false,
  run: false,
  crouch: false,
  shoot: false,
  aim: false,
  reload: false,
  interact: false,
  buildMode: false,
  rotatePiece: false,
  weaponSlot1: false,
  weaponSlot2: false,
  weaponSlot3: false,
  pieceType1: false,
  pieceType2: false,
  pieceType3: false,
  pieceType4: false,
  pause: false,
  menu: false,
};

/**
 * InputManager - Unified input system for all platforms
 * Supports Keyboard/Mouse (PC), Touch (Mobile), and Gamepad
 */
export class InputManager extends EventEmitter {
  private inputState: InputState = { ...DEFAULT_INPUT_STATE };
  private platform: Platform = 'pc';
  private isEnabled: boolean = false;
  private settings: InputSettings;

  private keyboardHandler: KeyboardHandler | null = null;
  private mouseHandler: MouseHandler | null = null;
  private touchHandler: TouchHandler | null = null;
  private gamepadHandler: GamepadHandler | null = null;

  private activeHandlers: Set<any> = new Set();

  constructor(initialSettings?: Partial<InputSettings>) {
    super();
    this.settings = this._getDefaultSettings();
    if (initialSettings) {
      Object.assign(this.settings, initialSettings);
    }
    this._loadSettingsFromStorage();
    this.platform = this.detectPlatform();
  }

  /**
   * Detect current platform
   */
  detectPlatform(): Platform {
    // Check touch support
    const hasTouchScreen = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

    if (!hasTouchScreen) {
      console.log('[InputManager] Platform detected: pc');
      return 'pc';
    }

    // Check user agent
    const userAgent = navigator.userAgent;
    const isMobile = /Android|iPhone|iPod/i.test(userAgent);
    const isTablet = /iPad|Android.*Tablet/i.test(userAgent);

    // Check screen size
    const isSmallScreen = window.innerWidth < 768;

    if (isMobile) {
      console.log('[InputManager] Platform detected: mobile');
      return 'mobile';
    }

    if (isTablet) {
      console.log('[InputManager] Platform detected: tablet');
      return 'tablet';
    }

    if (isSmallScreen && hasTouchScreen) {
      console.log('[InputManager] Platform detected: mobile (small screen)');
      return 'mobile';
    }

    console.log('[InputManager] Platform detected: pc (touch available)');
    return 'pc';
  }

  /**
   * Initialize input system
   */
  async initialize(): Promise<void> {
    console.log(`[InputManager] Initializing for platform: ${this.platform}`);

    // Create handlers based on platform
    if (this.platform === 'pc') {
      this.keyboardHandler = new KeyboardHandler(this.inputState, this);
      this.mouseHandler = new MouseHandler(this.inputState, this);
      this.activeHandlers.add(this.keyboardHandler);
      this.activeHandlers.add(this.mouseHandler);
    } else if (this.platform === 'mobile' || this.platform === 'tablet') {
      this.touchHandler = new TouchHandler(this.inputState, this);
      this.activeHandlers.add(this.touchHandler);
    }

    // Always support gamepad
    this.gamepadHandler = new GamepadHandler(this.inputState, this);
    this.activeHandlers.add(this.gamepadHandler);

    // Initialize all handlers
    for (const handler of this.activeHandlers) {
      handler.initialize();
      handler.setSettings(this.settings);
    }

    this.isEnabled = true;
    this.emit('input:initialized', { platform: this.platform, settings: this.settings });

    console.log('[InputManager] Initialization complete');
  }

  /**
   * Update input state each frame
   */
  update(delta: number): void {
    if (!this.isEnabled) return;

    for (const handler of this.activeHandlers) {
      handler.update(delta);
    }

    this.emit('input:update', this.inputState);
  }

  /**
   * Set input state (from handlers)
   */
  setInputState(partial: Partial<InputState>): void {
    Object.assign(this.inputState, partial);
  }

  /**
   * Get current input state
   */
  getInputState(): InputState {
    return { ...this.inputState };
  }

  /**
   * Get current platform
   */
  getPlatform(): Platform {
    return this.platform;
  }

  /**
   * Set settings
   */
  setSettings(newSettings: Partial<InputSettings>): void {
    Object.assign(this.settings, newSettings);

    for (const handler of this.activeHandlers) {
      handler.setSettings(this.settings);
    }

    this._saveSettingsToStorage();
    this.emit('input:settings-changed', this.settings);
  }

  /**
   * Get settings
   */
  getSettings(): InputSettings {
    return { ...this.settings };
  }

  /**
   * Switch platform (manual override)
   */
  switchPlatform(newPlatform: Platform): void {
    if (newPlatform === this.platform) return;

    console.log(`[InputManager] Switching platform: ${this.platform} → ${newPlatform}`);

    // Dispose current handlers
    for (const handler of this.activeHandlers) {
      handler.dispose();
    }
    this.activeHandlers.clear();
    this.resetInput();

    // Set new platform
    this.platform = newPlatform;

    // Initialize new handlers
    if (newPlatform === 'pc') {
      this.keyboardHandler = new KeyboardHandler(this.inputState, this);
      this.mouseHandler = new MouseHandler(this.inputState, this);
      this.activeHandlers.add(this.keyboardHandler);
      this.activeHandlers.add(this.mouseHandler);
    } else if (newPlatform === 'mobile' || newPlatform === 'tablet') {
      this.touchHandler = new TouchHandler(this.inputState, this);
      this.activeHandlers.add(this.touchHandler);
    }

    // Reinitialize gamepad (it's always available)
    this.gamepadHandler = new GamepadHandler(this.inputState, this);
    this.activeHandlers.add(this.gamepadHandler);

    for (const handler of this.activeHandlers) {
      handler.initialize();
      handler.setSettings(this.settings);
    }

    this.emit('input:platform-changed', { platform: this.platform });
  }

  /**
   * Request pointer lock
   */
  enablePointerLock(): void {
    const canvas = document.querySelector('canvas');
    if (canvas && !document.pointerLockElement) {
      canvas.requestPointerLock();
    }
  }

  /**
   * Release pointer lock
   */
  disablePointerLock(): void {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
  }

  /**
   * Vibrate (haptic feedback)
   */
  vibrate(duration: number): void {
    if (this.settings.vibrationEnabled) {
      if (navigator.vibrate) {
        navigator.vibrate(duration);
      }
      // TODO: Gamepad vibration
    }
  }

  /**
   * Reset all input
   */
  resetInput(): void {
    this.inputState = { ...DEFAULT_INPUT_STATE };
  }

  /**
   * Enable input
   */
  enable(): void {
    this.isEnabled = true;
  }

  /**
   * Disable input
   */
  disable(): void {
    this.isEnabled = false;
    this.resetInput();
  }

  /**
   * Cleanup
   */
  dispose(): void {
    for (const handler of this.activeHandlers) {
      handler.dispose();
    }
    this.activeHandlers.clear();
    this.removeAllListeners();
    this.isEnabled = false;
  }

  private _getDefaultSettings(): InputSettings {
    return {
      mouseSensitivity: 1.0,
      touchSensitivity: 1.0,
      gamepadSensitivity: 1.0,
      invertY: false,
      gamepadDeadzone: 0.15,
      vibrationEnabled: true,
      buttonLayout: 'default',
      joystickSide: 'left',
    };
  }

  private _loadSettingsFromStorage(): void {
    try {
      const saved = localStorage.getItem('input_settings');
      if (saved) {
        const parsed = JSON.parse(saved);
        Object.assign(this.settings, parsed);
      }
    } catch (e) {
      console.warn('[InputManager] Failed to load settings from storage:', e);
    }
  }

  private _saveSettingsToStorage(): void {
    try {
      localStorage.setItem('input_settings', JSON.stringify(this.settings));
    } catch (e) {
      console.warn('[InputManager] Failed to save settings to storage:', e);
    }
  }
}
