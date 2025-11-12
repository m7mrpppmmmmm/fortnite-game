export function clamp(value: number, min: number, max: number): number { return Math.max(min, Math.min(max, value)); }
export function lerp(start: number, end: number, t: number): number { return start + (end - start) * t; }
export function inverseLerp(start: number, end: number, value: number): number { return (value - start) / (end - start); }
export function smoothstep(edge0: number, edge1: number, x: number): number { const t = clamp((x - edge0) / (edge1 - edge0), 0, 1); return t * t * (3 - 2 * t); }
export function randomRange(min: number, max: number): number { return min + Math.random() * (max - min); }
export function randomInt(min: number, max: number): number { return Math.floor(randomRange(min, max + 1)); }
export function degToRad(degrees: number): number { return degrees * (Math.PI / 180); }
export function radToDeg(radians: number): number { return radians * (180 / Math.PI); }
export function distance2D(x1: number, z1: number, x2: number, z2: number): number { return Math.sqrt((x2 - x1) ** 2 + (z2 - z1) ** 2); }
export function distance3D(p1: { x:number; y:number; z:number }, p2: { x:number; y:number; z:number }): number { return Math.sqrt((p2.x-p1.x)**2 + (p2.y-p1.y)**2 + (p2.z-p1.z)**2); }
export function seededRandom(seed: number): () => number { let m = 0x80000000, a = 1103515245, c = 12345; let state = seed % m; return () => { state = (a * state + c) % m; return state / (m - 1); }; }
export function easeInOutQuad(t: number): number { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
export function easeInOutCubic(t: number): number { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
export function vector3ToObject(v: { x:number; y:number; z:number }) { return { x: v.x, y: v.y, z: v.z }; }
export function objectToVector3(obj: { x:number; y:number; z:number }) { return { x: obj.x, y: obj.y, z: obj.z }; }
