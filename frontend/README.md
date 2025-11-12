# Frontend

This frontend contains the React + Three.js based client for the project.

## 🎨 محرك الرسومات 3D

Components added for Stage 5:

- `src/game/GameEngine.ts` - main singleton engine
- `src/game/World.ts` - procedural terrain, buildings, trees, props
- `src/game/LightingSystem.ts` - ambient/hemisphere/directional lights
- `src/game/SkySystem.ts` - procedural skybox, clouds, fog
- `src/game/AssetLoader.ts` - asset loader with progress and caching
- `src/game/config.ts` - default config and quality presets
- `src/game/types.ts` - types used by game systems
- `src/game/utils/*` - NoiseGenerator, EventEmitter, MathUtils
- `src/components/GameScene.tsx` - React integration (mounts engine)
- `public/assets/` - asset folders (place textures/models here)

## How to run (local)

1. cd into `frontend`
2. run `npm install`
3. run `npm run dev`

Note: Place your textures in `public/assets/textures` and models in `public/assets/models`.
# Frontend - Fortnite-Style Battle Royale

This frontend is a React + TypeScript app scaffold for the Fortnite-style project.

See the project README for overall instructions. Below are quick frontend-specific notes.

## Quick start

1. Install dependencies

```
cd frontend
npm install
```

2. Run dev server

```
npm run dev
```

3. Build

```
npm run build
```

Environment variable: create `.env` with `VITE_API_URL` to point to backend (default: http://localhost:8000)
