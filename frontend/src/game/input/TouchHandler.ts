import { InputState, InputSettings } from '../InputManager';

interface Vector2 {
  x: number;
  y: number;
}

export class TouchHandler {
  private inputState: InputState;
  private inputManager: any;
  private sensitivity: number = 0.003;
  private activeTouches: Map<number, Touch> = new Map();
  private joystickTouch: Touch | null = null;
  private cameraTouch: Touch | null = null;
  private joystickCenter: Vector2 = { x: 0, y: 0 };
  private joystickRadius: number = 50;
  private joystickDeadzone: number = 0.15;

  constructor(inputState: InputState, inputManager: any) {
    this.inputState = inputState;
    this.inputManager = inputManager;
  }

  initialize(): void {
    window.addEventListener('touchstart', this._handleTouchStart, { passive: false });
    window.addEventListener('touchmove', this._handleTouchMove, { passive: false });
    window.addEventListener('touchend', this._handleTouchEnd, { passive: false });
    window.addEventListener('touchcancel', this._handleTouchEnd, { passive: false });
  }

  update(delta: number): void {
    // Most logic handled in event listeners
  }

  setSettings(settings: InputSettings): void {
    this.sensitivity = settings.touchSensitivity * 0.003;
    this.joystickDeadzone = settings.gamepadDeadzone;
  }

  dispose(): void {
    window.removeEventListener('touchstart', this._handleTouchStart);
    window.removeEventListener('touchmove', this._handleTouchMove);
    window.removeEventListener('touchend', this._handleTouchEnd);
    window.removeEventListener('touchcancel', this._handleTouchEnd);
    this.activeTouches.clear();
    this.joystickTouch = null;
    this.cameraTouch = null;
  }

  private _handleTouchStart = (event: TouchEvent): void => {
    event.preventDefault();

    for (let i = 0; i < event.changedTouches.length; i++) {
      const touch = event.changedTouches[i];
      this.activeTouches.set(touch.identifier, touch);

      // Determine if joystick or camera touch
      if (touch.clientX < window.innerWidth / 2) {
        this.joystickTouch = touch;
        this.joystickCenter = {
          x: touch.clientX,
          y: touch.clientY,
        };
        this.inputManager.emit('input:joystick-start', {
          x: touch.clientX,
          y: touch.clientY,
        });
      } else {
        this.cameraTouch = touch;
        this.inputManager.emit('input:camera-start');
      }
    }
  };

  private _handleTouchMove = (event: TouchEvent): void => {
    event.preventDefault();

    for (let i = 0; i < event.changedTouches.length; i++) {
      const touch = event.changedTouches[i];

      if (touch === this.joystickTouch) {
        this._updateJoystick(touch);
      } else if (touch === this.cameraTouch) {
        this._updateCamera(touch);
      }

      this.activeTouches.set(touch.identifier, touch);
    }
  };

  private _handleTouchEnd = (event: TouchEvent): void => {
    event.preventDefault();

    for (let i = 0; i < event.changedTouches.length; i++) {
      const touch = event.changedTouches[i];

      if (touch === this.joystickTouch) {
        this.inputState.forward = false;
        this.inputState.backward = false;
        this.inputState.left = false;
        this.inputState.right = false;
        this.joystickTouch = null;
        this.inputManager.emit('input:joystick-end');
      } else if (touch === this.cameraTouch) {
        this.cameraTouch = null;
        this.inputManager.emit('input:camera-end');
      }

      this.activeTouches.delete(touch.identifier);
    }
  };

  private _updateJoystick(touch: Touch): void {
    const offsetX = touch.clientX - this.joystickCenter.x;
    const offsetY = touch.clientY - this.joystickCenter.y;

    let distance = Math.sqrt(offsetX * offsetX + offsetY * offsetY);
    distance = Math.min(distance, this.joystickRadius);

    let directionX = offsetX / this.joystickRadius;
    let directionY = offsetY / this.joystickRadius;

    // Apply deadzone
    if (Math.abs(directionX) < this.joystickDeadzone) directionX = 0;
    if (Math.abs(directionY) < this.joystickDeadzone) directionY = 0;

    // Update input state
    this.inputState.forward = directionY < -0.3;
    this.inputState.backward = directionY > 0.3;
    this.inputState.left = directionX < -0.3;
    this.inputState.right = directionX > 0.3;

    this.inputManager.emit('input:joystick-move', {
      x: directionX,
      y: directionY,
      rawDistance: distance,
    });
  }

  private _updateCamera(touch: Touch): void {
    const previousTouch = this.activeTouches.get(touch.identifier);
    if (!previousTouch) return;

    const deltaX = (touch.clientX - previousTouch.clientX) * this.sensitivity;
    const deltaY = (touch.clientY - previousTouch.clientY) * this.sensitivity;

    this.inputManager.emit('input:camera-move', { deltaX, deltaY });
  }
}
