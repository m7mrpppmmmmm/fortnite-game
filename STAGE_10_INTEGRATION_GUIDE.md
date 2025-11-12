# Stage 10 Implementation Guide - Cross-Platform Controls

## 📍 Project Location
```
c:/Users/lenovo/vsc/fortnite-game/
```

## ✅ Phase 1: Core Files Created (COMPLETE)

All 16 core files have been successfully created in the project directory:

### Input System Files
```
✅ frontend/src/game/InputManager.ts              (374 lines)
✅ frontend/src/game/input/KeyboardHandler.ts     (107 lines)
✅ frontend/src/game/input/MouseHandler.ts        (95 lines)
✅ frontend/src/game/input/TouchHandler.ts        (150 lines)
✅ frontend/src/game/input/GamepadHandler.ts      (160 lines)
✅ frontend/src/game/input/index.ts               (40 lines)
```

### Context & Components
```
✅ frontend/src/contexts/SettingsContext.tsx      (136 lines)
✅ frontend/src/components/MobileControls.tsx     (246 lines)
✅ frontend/src/components/SettingsModal.tsx      (410 lines)
```

### Styling Files
```
✅ frontend/src/styles/MobileControls.module.css  (270 lines)
✅ frontend/src/styles/SettingsModal.module.css   (400 lines)
```

---

## 🔄 Phase 2: Integration Tasks (NEXT STEPS)

### Task 1: Update PlayerController.ts
**Goal**: Refactor to use InputManager event system

```typescript
// OLD: Direct event listeners
window.addEventListener('keydown', handleKeyDown);
window.addEventListener('mousemove', handleMouseMove);

// NEW: InputManager events
inputManager.on('input:update', (state) => {
  this.handleInputState(state);
});
```

**Changes Required**:
- Add `inputManager: InputManager` property
- Replace all direct event listeners with InputManager events
- Update constructor to accept InputManager
- Implement `handleInputState(state: InputState)` method

### Task 2: Update GameEngine.ts
**Goal**: Initialize InputManager and wire to systems

```typescript
async initialize() {
  this.inputManager = new InputManager();
  await this.inputManager.initialize();
  
  this.playerController = new PlayerController(this.inputManager);
  this.playerController.initialize();
  
  this.inputManager.on('input:update', (state) => {
    this.playerController.update(state);
  });
}
```

**Changes Required**:
- Create InputManager instance
- Pass to PlayerController
- Set up event listeners
- Handle platform changes

### Task 3: Update GameScene.tsx
**Goal**: Render MobileControls conditionally

```typescript
import { MobileControls } from '@/components/MobileControls';

export const GameScene: React.FC = () => {
  const [platform, setPlatform] = useState('pc');
  
  useEffect(() => {
    inputManager.on('input:platform-changed', (p) => {
      setPlatform(p);
    });
  }, []);
  
  const showMobileControls = platform === 'mobile' || platform === 'tablet';
  
  return (
    <>
      <Canvas ref={canvasRef} />
      {showMobileControls && <MobileControls inputManager={inputManager} />}
    </>
  );
};
```

**Changes Required**:
- Import MobileControls component
- Track platform state
- Conditionally render based on platform
- Pass inputManager to MobileControls

### Task 4: Update MainMenu.tsx
**Goal**: Integrate SettingsModal

```typescript
import { SettingsModal } from '@/components/SettingsModal';

export const MainMenu: React.FC = () => {
  const [showSettings, setShowSettings] = useState(false);
  
  return (
    <>
      <Button onClick={() => setShowSettings(true)}>Settings</Button>
      <SettingsModal isOpen={showSettings} onClose={() => setShowSettings(false)} />
    </>
  );
};
```

**Changes Required**:
- Replace old settings UI with SettingsModal
- Add state for modal open/close
- Pass isOpen and onClose props

### Task 5: Update App.tsx
**Goal**: Wrap with SettingsProvider

```typescript
import { SettingsProvider } from '@/contexts/SettingsContext';

function App() {
  return (
    <SettingsProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<MainMenu />} />
          <Route path="/game" element={<GameScene />} />
        </Routes>
      </BrowserRouter>
    </SettingsProvider>
  );
}
```

**Changes Required**:
- Add SettingsProvider wrapper
- Ensure it wraps all components that need settings

### Task 6: Update game/types.ts
**Goal**: Add input-related type definitions

```typescript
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

export interface JoystickState {
  active: boolean;
  x: number;
  y: number;
  pressure: number;
}

export interface GamepadInfo {
  index: number;
  id: string;
  buttons: GamepadButton[];
  axes: number[];
}
```

### Task 7: Update shared/constants.ts
**Goal**: Add input configuration constants

```typescript
export const INPUT_CONFIG = {
  MOUSE_SENSITIVITY: 0.002,
  TOUCH_SENSITIVITY: 0.003,
  GAMEPAD_DEADZONE: 0.15,
  GAMEPAD_POLL_RATE: 60,
  JOYSTICK_RADIUS: 50,
  TOUCH_DEADZONE: 0.2,
};

export const VIBRATION_DURATIONS = {
  SHOOT: 50,
  HIT: 100,
  DAMAGE: 150,
  DEATH: 200,
};

export const DEFAULT_SETTINGS = {
  graphicsQuality: 'high',
  shadowQuality: 'high',
  enableFog: true,
  enableShadows: true,
  fieldOfView: 75,
  showFPS: false,
  masterVolume: 80,
  sfxVolume: 80,
  musicVolume: 60,
  mouseSensitivity: 100,
  touchSensitivity: 100,
  gamepadSensitivity: 100,
  invertY: false,
  gamepadDeadzone: 15,
  enableVibration: true,
  buttonLayout: 'xbox',
  joystickSide: 'left',
  autoPickup: true,
  showMinimap: true,
};
```

---

## 🧪 Testing Checklist

### PC Testing
- [ ] Keyboard: WASD movement, Space jump, Q build mode
- [ ] Mouse: Camera rotation, left click shoot, right click aim
- [ ] Settings: All graphics settings apply correctly

### Mobile Testing
- [ ] Touch joystick responds to finger movements
- [ ] Action buttons respond to taps
- [ ] Build mode activates/deactivates
- [ ] Weapon switch buttons work
- [ ] Settings persist across sessions

### Tablet Testing
- [ ] Joystick has proper scaling
- [ ] Button sizes are appropriate
- [ ] Landscape orientation works
- [ ] Settings modal displays correctly

### Gamepad Testing
- [ ] Xbox controller buttons map correctly
- [ ] PlayStation controller buttons map correctly
- [ ] Analog sticks control camera
- [ ] Triggers work for aim/shoot
- [ ] Deadzone setting affects stick response

---

## 📦 Dependencies Required

Run `npm install` in the frontend directory to install required packages:

```bash
cd frontend
npm install
```

Required packages (should already be in package.json):
- `react` (18+)
- `react-dom` (18+)
- `typescript` (4.9+)
- `three` (for 3D rendering)
- `events` (for EventEmitter)

---

## 🎯 Integration Workflow

1. **Create integration branch**:
   ```bash
   git checkout -b feature/stage-10-integration
   ```

2. **Update files in order**:
   - PlayerController.ts (core logic)
   - GameEngine.ts (initialization)
   - GameScene.tsx (rendering)
   - MainMenu.tsx (UI)
   - App.tsx (wrapper)

3. **Update types and constants**:
   - game/types.ts
   - shared/constants.ts

4. **Test each component**:
   - Unit tests for InputManager
   - Integration tests for event flow
   - E2E tests on multiple devices

5. **Merge and deploy**:
   - Create pull request
   - Request review
   - Merge to main

---

## 🐛 Troubleshooting

### Issue: "Cannot find module 'events'"
**Solution**: Run `npm install` in frontend directory

### Issue: MobileControls not showing on mobile
**Solution**: Check platform detection in InputManager
```typescript
const platform = this.detectPlatform();
console.log('Detected platform:', platform); // Should print 'mobile' or 'tablet'
```

### Issue: Settings not persisting
**Solution**: Check localStorage in browser DevTools
```javascript
// In console
localStorage.getItem('game_settings')
```

### Issue: Gamepad not detected
**Solution**: Ensure gamepad is connected before page load
```typescript
// Debug gamepad detection
console.log('Gamepads:', navigator.getGamepads());
```

---

## 📚 Architecture Overview

```
InputManager (Central Hub)
├── Platform Detection
│   ├── Touch Support Check
│   ├── User Agent Parsing
│   └── Device Type Detection
├── Event Emission
│   ├── input:update (every frame)
│   ├── input:settings-changed
│   └── input:platform-changed
├── Input Handlers
│   ├── KeyboardHandler
│   ├── MouseHandler
│   ├── TouchHandler
│   └── GamepadHandler
└── Settings Management
    └── localStorage Persistence

SettingsContext (Global State)
├── GameSettings Interface
├── useSettings Hook
└── SettingsProvider Component

UI Layer
├── MobileControls
│   ├── Virtual Joystick
│   ├── Action Buttons
│   └── Build Controls
└── SettingsModal
    ├── Graphics Tab
    ├── Audio Tab
    ├── Controls Tab
    └── Gameplay Tab
```

---

## 🎮 Usage Examples

### Example 1: Listen to Player Movement
```typescript
inputManager.on('input:update', (state) => {
  if (state.forward) {
    player.moveForward(1);
  }
  if (state.left) {
    player.moveLeft(1);
  }
  if (state.shoot && state.aim) {
    weapon.fireAimedShot();
  }
});
```

### Example 2: Respond to Settings Changes
```typescript
inputManager.on('input:settings-changed', (settings) => {
  graphics.setQuality(settings.graphicsQuality);
  audio.setVolume(settings.masterVolume / 100);
  camera.setFOV(settings.fieldOfView);
});
```

### Example 3: Handle Platform Changes
```typescript
inputManager.on('input:platform-changed', (platform) => {
  if (platform === 'mobile') {
    ui.showMobileControls();
    settings.showMobileHints();
  } else if (platform === 'pc') {
    ui.hideMobileControls();
  }
});
```

### Example 4: Vibrate on Events
```typescript
// When player gets hit
inputManager.vibrate(100); // 100ms vibration

// When firing weapon
inputManager.vibrate(50); // 50ms vibration

// When taking damage
inputManager.vibrate(150); // 150ms vibration
```

---

## ✨ Success Indicators

After completing integration, you should see:

✅ **On Desktop**:
- Keyboard controls work (WASD)
- Mouse camera works
- Settings modal opens
- Settings persist

✅ **On Mobile**:
- Virtual joystick visible
- Action buttons responsive
- Build mode toggle works
- Weapon switch buttons work
- Settings persist

✅ **On Tablet**:
- Larger UI elements
- Same functionality as mobile
- Landscape mode works

✅ **With Gamepad**:
- Controller buttons mapped
- Analog sticks work
- Vibration on events
- Settings accessible

---

**Generated**: November 11, 2025
**Stage**: 10 - Cross-Platform Controls
**Phase**: 2 Integration Guide
