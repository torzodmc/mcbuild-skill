/**
 * Deterministic Mulberry32 PRNG and spatial coordinate hashing.
 * Ensures weighted block textures and weathering remain 100% reproducible.
 */
export class SeededRng {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0;
    if (this.state === 0) {
      this.state = 0x6d2b79f5;
    }
  }

  /** Returns a float in [0, 1). */
  next(): number {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(maxExclusive: number): number {
    if (maxExclusive <= 1) return 0;
    return Math.floor(this.next() * maxExclusive);
  }

  pickWeighted<T>(items: readonly { item: T; weight: number }[]): T {
    if (items.length === 0) {
      throw new Error('Cannot pickWeighted from an empty array');
    }
    let total = 0;
    for (const entry of items) {
      if (entry.weight > 0) total += entry.weight;
    }
    if (total <= 0) return items[0].item;

    let roll = this.next() * total;
    for (const entry of items) {
      if (entry.weight <= 0) continue;
      roll -= entry.weight;
      if (roll <= 0) return entry.item;
    }
    return items[items.length - 1].item;
  }
}

export function hashCoords(seed: number, x: number, y: number, z: number): number {
  let h = (seed ^ 0x811c9dc5) >>> 0;
  h = Math.imul(h ^ (x | 0), 0x01000193) >>> 0;
  h = Math.imul(h ^ (y | 0), 0x01000193) >>> 0;
  h = Math.imul(h ^ (z | 0), 0x01000193) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

export function spatialFloat(seed: number, x: number, y: number, z: number): number {
  return new SeededRng(hashCoords(seed, x, y, z)).next();
}
