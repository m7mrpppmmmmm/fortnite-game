# Building System Integration Checklist

This document outlines the specific integration points needed to bring all Building System files into the existing codebase.

## Frontend Integration Points

### 1. Player.ts - Add Materials Support

**Location**: `frontend/src/game/Player.ts`

Add the following:

```typescript
// Properties
materials: number = 0; // Current wood/materials (0-999)
maxMaterials: number = 999;

// Methods
addMaterials(amount: number): void {
  this.materials = Math.min(this.materials + amount, this.maxMaterials);
}

useMaterials(amount: number): boolean {
  if (this.materials >= amount) {
    this.materials -= amount;
    return true;
  }
  return false;
}

hasMaterials(amount: number): boolean {
  return this.materials >= amount;
}
```

### 2. PlayerController.ts - Add Building Input Handling

**Location**: `frontend/src/game/PlayerController.ts`

**Changes**:

1. Import building systems:
```typescript
import type { BuildingSystem } from './BuildingSystem';
import type { MaterialSystem } from './MaterialSystem';
```

2. Add properties to constructor:
```typescript
buildingSystem: BuildingSystem,
materialSystem: MaterialSystem
```

3. In `handleKeyDown()` method:
   - Add case for 'q' → toggle build mode
   - Add cases for 'f1'-'f4' → select piece types
   - Add case for 'g' → rotate piece

4. In `handleMouseDown()` method:
   - Left-click (button 0) → call `buildingSystem.placePiece()`
   - Right-click (button 2) → call `materialSystem.startHarvesting()`

5. In `handleMouseUp()` method:
   - Right-click release → call `materialSystem.stopHarvesting()`

6. In `update()` method:
   - Call `this.buildingSystem.update(delta, camera)`
   - Call `this.materialSystem.update(delta)`

7. In `onMouseMove()` handler:
   - Call `buildingSystem.onMouseMove(event, container)`
   - Call `materialSystem.onMouseMove(event, container)`

8. In `dispose()` method:
   - Call `buildingSystem.dispose()`
   - Call `materialSystem.dispose()`

### 3. PhysicsEngine.ts - Add Building Colliders

**Location**: `frontend/src/game/PhysicsEngine.ts`

**Changes**:

1. Add property:
```typescript
buildingColliders: Map<string, { id: string; box: THREE.Box3; type: 'static' | 'dynamic' }> = new Map();
```

2. Add methods from `PhysicsEngine-building-updates.ts`:
   - `addBuildingCollider(pieceId, box, type)`
   - `removeBuildingCollider(pieceId)`
   - `checkBuildingPieceCollision(position, radius)`
   - `getPieceAtPosition(position, radius)`
   - `checkPlayerCollisionWithBuildings(position, radius)`
   - `raycastWithBuildings(origin, direction, maxDistance)`
   - `clearBuildingColliders()`
   - `getBuildingColliderBoxes()`
   - `getBuildingStats()`

3. Update `checkPlayerCollision()` method:
   - Add call to `checkPlayerCollisionWithBuildings()`

4. Update `raycast()` method:
   - Include building colliders in raycasting

### 4. NetworkManager.ts - Add Building Events

**Location**: `frontend/src/game/NetworkManager.ts`

**Changes**:

1. Add methods from `NetworkManager-building-updates.ts`:
   - `sendBuildEvent(buildData)`
   - `sendBuildDestroyEvent(pieceId, damage, destroyedBy)`
   - `sendHarvestEvent(objectId, objectType, amount)`
   - `setupBuildingEventListeners()`
   - `requestBuildingPieces()`

2. In `constructor()` or `initialize()`:
   - Call `setupBuildingEventListeners()`

3. Register listeners for:
   - piece_built, piece_destroyed, piece_damaged
   - object_harvested, materials_update, materials_collected

4. Emit events on eventEmitter:
   - 'network:piece-built', 'network:piece-destroyed', etc.

### 5. GameEngine.ts - Initialize Building Systems

**Location**: `frontend/src/game/GameEngine.ts`

**Changes**:

1. Add properties:
```typescript
buildingSystem: BuildingSystem | null = null;
materialSystem: MaterialSystem | null = null;
```

2. In `constructor()` or startup method:
   - Call `initializeBuildingSystems(scene, camera, player, physicsEngine, networkManager)`

3. In main `update()` method:
   - Call `updateBuildingSystems(delta, camera)`

4. Add methods from `GameEngine-building-updates.ts`:
   - `initializeBuildingSystems()`
   - `setupBuildingNetworkListeners()`
   - `updateBuildingSystems()`
   - `getTreePositionsFromScene()`
   - `getCratePositionsFromScene()`
   - `disposeBuildingSystems()`

5. Pass buildingSystem and materialSystem to PlayerController constructor

### 6. CombatSystem.ts - Add Building Damage

**Location**: `frontend/src/game/CombatSystem.ts`

**Changes**:

1. Add property:
```typescript
buildingSystem: BuildingSystem;
```

2. In `handleShoot()` method:
   - After raycast hit detection
   - Call `checkBuildingPieceDamage(hitPoint, damage, weaponType)`

3. Add methods from `CombatSystem-building-updates.ts`:
   - `checkBuildingPieceDamage(hitPoint, damage, weaponType)`
   - `playBuildingHitEffect(piece, damage, destroyed)`
   - `playBuildingDestroyEffect(piece)`
   - `playSoundEffect(effectType, position)`

### 7. GameScene.tsx - Add Building UI

**Location**: `frontend/src/components/GameScene.tsx`

**Changes**:

1. Import BuildingUI:
```typescript
import BuildingUI from './BuildingUI';
import { GameEngine } from '@/game/GameEngine';
```

2. Add to JSX render:
```typescript
<BuildingUI 
  buildingSystem={GameEngine.getInstance().buildingSystem}
  materialSystem={GameEngine.getInstance().materialSystem}
  player={player}
/>
```

3. Add event listeners for building UI updates

## Backend Integration Points

### 1. game_state.py - Add Materials Tracking

**Location**: `backend/app/services/game_state.py`

**Changes**:

1. In `PlayerStateData` class:
   - Add `materials: int = 0`
   - Add `max_materials: int = 999`
   - Add `building_pieces: list = []`

2. Add methods:
   - `add_materials(amount)` → returns new total
   - `use_materials(amount)` → returns bool
   - `has_materials(amount)` → returns bool
   - `set_materials(amount)` → sets exact amount
   - `reset_materials()` → reset to 0
   - `add_building_piece(piece_id)` → add to owned pieces
   - `remove_building_piece(piece_id)` → remove destroyed piece

3. Update `to_dict()` method:
   - Include `materials`, `maxMaterials`, `buildingPieces`

4. Update `from_dict()` / `from_json()`:
   - Parse materials from data (but don't trust client values on rebuild)

### 2. main.py - Add Building Handlers

**Location**: `backend/app/main.py`

**Changes**:

1. Import:
```python
from app.services.building_manager import BuildingManager
```

2. Initialize building manager (in app startup):
```python
building_manager = BuildingManager(sio, game_state_manager)
```

3. Add event handlers (from `main-building-handlers.py`):
   - `@sio.event build_piece(sid, data)`
   - `@sio.event destroy_piece(sid, data)`
   - `@sio.event harvest_object(sid, data)`
   - `@sio.event get_building_pieces(sid, data)`
   - `@sio.event get_player_pieces(sid, data)`

4. Update `disconnect` handler:
   - Call `await building_manager.cleanup_player_pieces(player_id, room_id)`

### 3. Shared Types & Constants

**Location**: `shared/types.ts` and `shared/constants.ts`

**Changes to types.ts**:

1. Add or verify:
```typescript
type BuildingType = 'wall' | 'floor' | 'ramp' | 'roof';
type Surface = 'ground' | 'wall' | 'floor';

interface BuildingPieceData { /* ... */ }
interface BuildEvent { /* ... */ }
interface BuildDestroyEvent { /* ... */ }
interface HarvestEvent { /* ... */ }
interface MaterialData { /* ... */ }

enum BuildingMessageType {
  PIECE_BUILT = 'piece_built',
  PIECE_DESTROYED = 'piece_destroyed',
  // ...
}

interface PlayerMaterials {
  wood: number;
  maxWood: number;
}
```

**Changes to constants.ts**:

1. Add or verify:
```typescript
BUILDING_COSTS = {
  wall: 10,
  floor: 10,
  ramp: 10,
  roof: 10,
}

BUILDING_CONFIG = {
  MAX_MATERIALS: 999,
  BUILD_DISTANCE: 5,
  BUILDING_HEALTH: 200,
  GRID_SIZE: 1.0,
  MAX_BUILD_HEIGHT: 30,
  MAX_PIECES_PER_PLAYER: 500,
  // ...
}

HARVEST_CONFIG = {
  TREE_HEALTH: 100,
  TREE_WOOD_YIELD: 30,
  CRATE_HEALTH: 50,
  PICKAXE_DAMAGE: 50,
  HARVEST_RATE: 0.2,
  HARVEST_DISTANCE: 5,
  // ...
}
```

## Integration Sequence

**Recommended order for merging files**:

1. **Phase 1 - Shared Code** (must be first)
   - Merge `types-building.ts` into `shared/types.ts`
   - Merge `constants-building.ts` into `shared/constants.ts`

2. **Phase 2 - Backend** (minimal dependencies)
   - Create `backend/app/services/building_manager.py` (standalone)
   - Merge `game_state-building-updates.py` into `backend/app/services/game_state.py`
   - Merge `main-building-handlers.py` into `backend/app/main.py`

3. **Phase 3 - Frontend Core Systems** (core building classes)
   - Merge all building piece files are already created as standalone files
   - `BuildingPieceBase.ts`, `Wall.ts`, `Floor.ts`, `Ramp.ts`, `Roof.ts`, `index.ts`

4. **Phase 4 - Frontend Main Systems** (depend on pieces)
   - `BuildingSystem.ts` (standalone, ready)
   - `MaterialSystem.ts` (standalone, ready)

5. **Phase 5 - Frontend UI** (depends on systems)
   - `BuildingUI.tsx` and `BuildingUI.module.css` (already created)

6. **Phase 6 - Frontend Integration** (depends on all above)
   - Merge updates into `Player.ts` (add materials)
   - Merge updates into `PhysicsEngine.ts` (add building colliders)
   - Merge updates into `NetworkManager.ts` (add building events)
   - Merge updates into `PlayerController.ts` (add input handling)
   - Merge updates into `CombatSystem.ts` (add building damage)
   - Merge updates into `GameEngine.ts` (initialize systems)

7. **Phase 7 - UI Integration**
   - Merge BuildingUI into `GameScene.tsx`

8. **Phase 8 - Documentation**
   - Update `frontend/README.md` with Building System docs
   - Update `backend/README.md` with BuildingManager docs
   - Update main `README.md` with feature overview

## Dependency Tree

```
shared/types.ts, shared/constants.ts (BASE)
    ↓
building_manager.py, game_state.py, main.py (BACKEND)
    ↓
Building piece classes (FRONTEND CORE)
    ↓
BuildingSystem.ts, MaterialSystem.ts (FRONTEND SYSTEMS)
    ↓
BuildingUI.tsx, CSS (FRONTEND UI)
    ↓
Player.ts, PhysicsEngine.ts, NetworkManager.ts (FOUNDATION)
    ↓
PlayerController.ts (INPUT)
    ↓
CombatSystem.ts (COMBAT)
    ↓
GameEngine.ts (INTEGRATION)
    ↓
GameScene.tsx (UI DISPLAY)
```

## Testing Checklist

After integration:

- [ ] TypeScript compiles without errors
- [ ] Backend starts without errors
- [ ] Player enters build mode (Q key)
- [ ] Piece selector works (F1-F4 keys)
- [ ] Piece placement works (click to place)
- [ ] Piece rotation works (G key)
- [ ] Materials display updates correctly
- [ ] Harvesting shows progress bar
- [ ] Pieces sync to other players
- [ ] Pieces take damage when shot
- [ ] Destroyed pieces broadcast properly
- [ ] Anti-cheat validation works (can't place too far away, insufficient materials, etc.)

## Quick Reference - File Locations

**Standalone files (already created)**:
- `frontend/src/game/building/BuildingPieceBase.ts`
- `frontend/src/game/building/Wall.ts`
- `frontend/src/game/building/Floor.ts`
- `frontend/src/game/building/Ramp.ts`
- `frontend/src/game/building/Roof.ts`
- `frontend/src/game/building/index.ts`
- `frontend/src/game/BuildingSystem.ts`
- `frontend/src/game/MaterialSystem.ts`
- `frontend/src/components/BuildingUI.tsx`
- `frontend/src/styles/BuildingUI.module.css`
- `frontend/src/game/types-building.ts`
- `shared/types-building.ts`
- `shared/constants-building.ts`
- `backend/app/services/building_manager.py`

**Update files (merge into existing)**:
- `frontend/src/game/PlayerController-building-updates.ts` → PlayerController.ts
- `frontend/src/game/PhysicsEngine-building-updates.ts` → PhysicsEngine.ts
- `frontend/src/game/NetworkManager-building-updates.ts` → NetworkManager.ts
- `frontend/src/game/GameEngine-building-updates.ts` → GameEngine.ts
- `frontend/src/game/CombatSystem-building-updates.ts` → CombatSystem.ts
- `backend/app/main-building-handlers.py` → main.py
- `backend/app/services/game_state-building-updates.py` → game_state.py

---

**All files ready for integration and review.**
