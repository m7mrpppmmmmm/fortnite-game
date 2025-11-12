import { InputState, InputSettings } from '../InputManager';

export class GamepadHandler {
  private inputState: InputState;
  private inputManager: any;
  private gamepad: Gamepad | null = null;
  private gamepadIndex: number = -1;
  private deadzone: number = 0.15;
  private sensitivity: number = 1.5;
  private lastButtonStates: boolean[] = [];
  private pollInterval: NodeJS.Timeout | null = null;

  private buttonMap: Map<number, keyof InputState> = new Map([
    [0, 'jump'],          // A / Cross
    [1, 'crouch'],        // B / Circle
    [2, 'reload'],        // X / Square
    [3, 'interact'],      // Y / Triangle
    [4, 'weaponSlot1'],   // LB / L1
    [5, 'weaponSlot2'],   // RB / R1
    [6, 'aim'],           // LT / L2 (trigger)
    [7, 'shoot'],         // RT / R2 (trigger)
    [8, 'buildMode'],     // Back / Select
    [9, 'pause'],         // Start
    [10, 'run'],          // L3 (stick press)
    [11, 'rotatePiece'],  // R3 (stick press)
    [12, 'pieceType1'],   // D-pad Up
    [13, 'pieceType2'],   // D-pad Down
    [14, 'pieceType3'],   // D-pad Left
    [15, 'pieceType4'],   // D-pad Right
  ]);

  constructor(inputState: InputState, inputManager: any) {
    this.inputState = inputState;
    this.inputManager = inputManager;
  }

  initialize(): void {
    window.addEventListener('gamepadconnected', this._handleGamepadConnected);
    window.addEventListener('gamepaddisconnected', this._handleGamepadDisconnected);

    // Start polling loop
    this.pollInterval = setInterval(() => this._poll(), 1000 / 60); // 60 Hz
  }

  update(delta: number): void {
    // Polling handled in interval
  }

  setSettings(settings: InputSettings): void {
    this.sensitivity = settings.gamepadSensitivity;
    this.deadzone = settings.gamepadDeadzone;
  }

  dispose(): void {
    window.removeEventListener('gamepadconnected', this._handleGamepadConnected);
    window.removeEventListener('gamepaddisconnected', this._handleGamepadDisconnected);

    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }

    this.gamepad = null;
    this.lastButtonStates = [];
  }

  private _handleGamepadConnected = (event: GamepadEvent): void => {
    this.gamepad = event.gamepad;
    this.gamepadIndex = event.gamepad.index;
    this.lastButtonStates = new Array(event.gamepad.buttons.length).fill(false);

    console.log(`[GamepadHandler] Gamepad connected: ${event.gamepad.id}`);
    this.inputManager.emit('input:gamepad-connected', { gamepad: event.gamepad });
  };

  private _handleGamepadDisconnected = (event: GamepadEvent): void => {
    if (event.gamepad.index === this.gamepadIndex) {
      console.log('[GamepadHandler] Gamepad disconnected');
      this.gamepad = null;
      this.gamepadIndex = -1;
      this.inputManager.emit('input:gamepad-disconnected');
    }
  };

  private _poll = (): void => {
    if (!this.gamepad) {
      // Check if new gamepad available
      const gamepads = navigator.getGamepads?.();
      if (!gamepads) return;

      for (let i = 0; i < gamepads.length; i++) {
        if (gamepads[i]) {
          this.gamepad = gamepads[i];
          this.gamepadIndex = i;
          this.lastButtonStates = new Array(gamepads[i].buttons.length).fill(false);
          console.log(`[GamepadHandler] Gamepad detected: ${gamepads[i].id}`);
          this.inputManager.emit('input:gamepad-connected', { gamepad: gamepads[i] });
          break;
        }
      }

      return;
    }

    // Update gamepad reference
    const gamepads = navigator.getGamepads?.();
    if (!gamepads || !gamepads[this.gamepadIndex]) {
      this.gamepad = null;
      return;
    }

    this.gamepad = gamepads[this.gamepadIndex];

    // Handle buttons
    for (let i = 0; i < this.gamepad.buttons.length; i++) {
      const button = this.gamepad.buttons[i];
      const isPressed = button.pressed || button.value > 0.5;

      if (isPressed !== this.lastButtonStates[i]) {
        const action = this.buttonMap.get(i);
        if (action) {
          this.inputState[action] = isPressed;
        }
        this.lastButtonStates[i] = isPressed;
      }
    }

    // Handle axes
    this._handleAxes();
  };

  private _handleAxes(): void {
    if (!this.gamepad || this.gamepad.axes.length < 4) return;

    // Left stick (movement)
    let axisX = this.gamepad.axes[0];
    let axisY = this.gamepad.axes[1];

    // Apply deadzone
    if (Math.abs(axisX) < this.deadzone) axisX = 0;
    if (Math.abs(axisY) < this.deadzone) axisY = 0;

    this.inputState.left = axisX < -0.3;
    this.inputState.right = axisX > 0.3;
    this.inputState.forward = axisY < -0.3;
    this.inputState.backward = axisY > 0.3;

    // Right stick (camera)
    let cameraX = this.gamepad.axes[2];
    let cameraY = this.gamepad.axes[3];

    // Apply deadzone
    if (Math.abs(cameraX) < this.deadzone) cameraX = 0;
    if (Math.abs(cameraY) < this.deadzone) cameraY = 0;

    if (cameraX !== 0 || cameraY !== 0) {
      this.inputManager.emit('input:camera-move', {
        deltaX: cameraX * this.sensitivity * 0.05,
        deltaY: cameraY * this.sensitivity * 0.05,
      });
    }
  }
}
