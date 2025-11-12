import SimplexNoise from 'simplex-noise';

export default class NoiseGenerator {
  private noise: SimplexNoise;

  constructor(seed?: number | string) {
    this.noise = new SimplexNoise(seed ? String(seed) : undefined);
  }

  public noise2D(x: number, y: number): number {
    return this.noise.noise2D(x, y);
  }

  public octaveNoise2D(x: number, y: number, octaves = 4, persistence = 0.5, lacunarity = 2): number {
    let amplitude = 1;
    let frequency = 1;
    let sum = 0;
    let max = 0;
    for (let i = 0; i < octaves; i++) {
      sum += amplitude * this.noise.noise2D(x * frequency, y * frequency);
      max += amplitude;
      amplitude *= persistence;
      frequency *= lacunarity;
    }
    return sum / max;
  }
}
