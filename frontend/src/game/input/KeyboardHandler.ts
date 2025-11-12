import { InputState, InputSettings } from '../InputManager';

export class KeyboardHandler {
  private inputState: InputState;
  private inputManager: any;
  private keyMap: Map<string, keyof InputState>;
  private pressedKeys: Set<string> = new Set();

  constructor(inputState: InputState, inputManager: any) {
    this.inputState = inputState;
    this.inputManager = inputManager;
    this.keyMap = this._getDefaultKeyMap();
  }

  initialize(): void {
    window.addEventListener('keydown', this._handleKeyDown);
    window.addEventListener('keyup', this._handleKeyUp);
  }

  update(delta: number): void {
    // Most logic handled in event listeners
  }

  setSettings(settings: InputSettings): void {
    // Settings don't directly affect keyboard
  }

  dispose(): void {
    window.removeEventListener('keydown', this._handleKeyDown);
    window.removeEventListener('keyup', this._handleKeyUp);
    this.pressedKeys.clear();
  }

  private _handleKeyDown = (event: KeyboardEvent): void => {
    if (event.repeat) return;

    const action = this.keyMap.get(event.key);
    if (action) {
      event.preventDefault();
      this.pressedKeys.add(event.key);
      this.inputState[action] = true;
      this.inputManager.emit('input:key-down', { key: event.key, action });
    }
  };

  private _handleKeyUp = (event: KeyboardEvent): void => {
    const action = this.keyMap.get(event.key);
    if (action) {
      this.pressedKeys.delete(event.key);
      this.inputState[action] = false;
      this.inputManager.emit('input:key-up', { key: event.key, action });
    }
  };

  private _getDefaultKeyMap(): Map<string, keyof InputState> {
    return new Map([
      // Movement
      ['w', 'forward'],
      ['W', 'forward'],
      ['ArrowUp', 'forward'],
      ['s', 'backward'],
      ['S', 'backward'],
      ['ArrowDown', 'backward'],
      ['a', 'left'],
      ['A', 'left'],
      ['ArrowLeft', 'left'],
      ['d', 'right'],
      ['D', 'right'],
      ['ArrowRight', 'right'],

      // Actions
      [' ', 'jump'],
      ['Space', 'jump'],
      ['Shift', 'run'],
      ['ShiftLeft', 'run'],
      ['Control', 'crouch'],
      ['ControlLeft', 'crouch'],
      ['r', 'reload'],
      ['R', 'reload'],
      ['e', 'interact'],
      ['E', 'interact'],

      // Building
      ['q', 'buildMode'],
      ['Q', 'buildMode'],
      ['g', 'rotatePiece'],
      ['G', 'rotatePiece'],

      // Weapons
      ['1', 'weaponSlot1'],
      ['2', 'weaponSlot2'],
      ['3', 'weaponSlot3'],

      // Building pieces
      ['F1', 'pieceType1'],
      ['F2', 'pieceType2'],
      ['F3', 'pieceType3'],
      ['F4', 'pieceType4'],

      // UI
      ['Escape', 'pause'],
      ['m', 'menu'],
      ['M', 'menu'],
    ]);
  }
}
