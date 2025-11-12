import { InputState, InputSettings } from '../InputManager';

export class MouseHandler {
  private inputState: InputState;
  private inputManager: any;
  private sensitivity: number = 0.002;
  private invertY: boolean = false;
  private isPointerLocked: boolean = false;

  constructor(inputState: InputState, inputManager: any) {
    this.inputState = inputState;
    this.inputManager = inputManager;
  }

  initialize(): void {
    window.addEventListener('mousemove', this._handleMouseMove);
    window.addEventListener('mousedown', this._handleMouseDown);
    window.addEventListener('mouseup', this._handleMouseUp);
    window.addEventListener('wheel', this._handleMouseWheel, { passive: false });
    document.addEventListener('pointerlockchange', this._handlePointerLockChange);
  }

  update(delta: number): void {
    // Most logic handled in event listeners
  }

  setSettings(settings: InputSettings): void {
    this.sensitivity = settings.mouseSensitivity * 0.002;
    this.invertY = settings.invertY;
  }

  dispose(): void {
    window.removeEventListener('mousemove', this._handleMouseMove);
    window.removeEventListener('mousedown', this._handleMouseDown);
    window.removeEventListener('mouseup', this._handleMouseUp);
    window.removeEventListener('wheel', this._handleMouseWheel);
    document.removeEventListener('pointerlockchange', this._handlePointerLockChange);
    if (this.isPointerLocked) {
      document.exitPointerLock();
    }
  }

  private _handleMouseMove = (event: MouseEvent): void => {
    if (this.isPointerLocked) {
      const deltaX = event.movementX * this.sensitivity;
      let deltaY = event.movementY * this.sensitivity;

      if (this.invertY) {
        deltaY = -deltaY;
      }

      this.inputManager.emit('input:mouse-move', { deltaX, deltaY });
    }
  };

  private _handleMouseDown = (event: MouseEvent): void => {
    event.preventDefault();

    if (event.button === 0) {
      // Left click
      this.inputState.shoot = true;
      if (!this.isPointerLocked) {
        const canvas = document.querySelector('canvas');
        if (canvas) {
          canvas.requestPointerLock();
        }
      }
    } else if (event.button === 2) {
      // Right click
      this.inputState.aim = true;
    }

    this.inputManager.emit('input:mouse-down', { button: event.button });
  };

  private _handleMouseUp = (event: MouseEvent): void => {
    if (event.button === 0) {
      this.inputState.shoot = false;
    } else if (event.button === 2) {
      this.inputState.aim = false;
    }

    this.inputManager.emit('input:mouse-up', { button: event.button });
  };

  private _handleMouseWheel = (event: WheelEvent): void => {
    event.preventDefault();
    const delta = Math.sign(event.deltaY);
    this.inputManager.emit('input:mouse-wheel', { delta });
  };

  private _handlePointerLockChange = (): void => {
    this.isPointerLocked = document.pointerLockElement !== null;
    this.inputManager.emit('input:pointer-lock-changed', { locked: this.isPointerLocked });
  };
}
