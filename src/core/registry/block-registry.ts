import type { CanonicalBlockState, RawBlocksJson } from '../types.ts';
import { BLOCK_ALIASES, resolveContextualBlockId } from './aliases.ts';

export class BlockValidationError extends Error {
  readonly rawInput: string;
  readonly suggestions: string[];
  readonly validValues?: string[];

  constructor(
    message: string,
    rawInput: string,
    suggestions: string[] = [],
    validValues?: string[]
  ) {
    super(message);
    this.name = 'BlockValidationError';
    this.rawInput = rawInput;
    this.suggestions = suggestions;
    this.validValues = validValues;
  }
}

export interface ParsedBlockResult {
  state: CanonicalBlockState;
  explicitKeys: Set<string>;
}

export interface BlockSearchHit {
  name: string;
  properties: Record<string, string[]>;
  defaults: Record<string, string>;
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = new Uint16Array(n + 1);
  for (let j = 0; j <= n; j++) dp[j] = j;
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const tmp = dp[j];
      const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = tmp;
    }
  }
  return dp[n];
}

export function sortProperties(props: Record<string, string>): Record<string, string> {
  const keys = Object.keys(props).sort();
  const out: Record<string, string> = {};
  for (const k of keys) {
    out[k] = props[k];
  }
  return out;
}

export function formatBlockState(state: CanonicalBlockState): string {
  const keys = Object.keys(state.properties).sort();
  if (keys.length === 0) return state.name;
  const pairs = keys.map((k) => `${k}=${state.properties[k]}`);
  return `${state.name}[${pairs.join(',')}]`;
}

export class BlockRegistry {
  private readonly rawBlocks: RawBlocksJson;
  private readonly allIds: string[];
  private readonly parseCache = new Map<string, ParsedBlockResult>();

  constructor(rawBlocksJson: RawBlocksJson) {
    this.rawBlocks = rawBlocksJson;
    this.allIds = Object.keys(rawBlocksJson).sort();
  }

  get blockCount(): number {
    return this.allIds.length;
  }

  private stripNamespace(rawId: string): string {
    const trimmed = rawId.trim().toLowerCase();
    return trimmed.startsWith('minecraft:') ? trimmed.slice('minecraft:'.length) : trimmed;
  }

  hasBlock(rawId: string): boolean {
    const short = this.stripNamespace(rawId);
    return short in this.rawBlocks || short in BLOCK_ALIASES;
  }

  getAllowedProperties(rawId: string): Record<string, string[]> {
    const short = this.resolveUnprefixedName(rawId);
    if (!short) return {};
    return this.rawBlocks[short][0];
  }

  getDefaultProperties(rawId: string): Record<string, string> {
    const short = this.resolveUnprefixedName(rawId);
    if (!short) return {};
    return { ...this.rawBlocks[short][1] };
  }

  private resolveUnprefixedName(rawId: string): string | null {
    const short = this.stripNamespace(rawId);
    if (short in this.rawBlocks) return short;
    if (short in BLOCK_ALIASES && BLOCK_ALIASES[short] in this.rawBlocks) {
      return BLOCK_ALIASES[short];
    }
    return null;
  }

  suggestBlocks(input: string, limit = 5): string[] {
    const query = this.stripNamespace(input);
    const scored = this.allIds.map((id) => {
      let score = levenshtein(query, id);
      if (id.includes(query) || query.includes(id)) {
        score -= 4;
      }
      const queryTokens = query.split('_');
      const idTokens = new Set(id.split('_'));
      let overlap = 0;
      for (const t of queryTokens) {
        if (t && idTokens.has(t)) overlap++;
      }
      score -= overlap * 1.5;
      return { id, score };
    });

    scored.sort((a, b) => a.score - b.score || a.id.localeCompare(b.id));
    return scored.slice(0, limit).map((s) => `minecraft:${s.id}`);
  }

  searchBlocks(query: string, limit = 40): BlockSearchHit[] {
    const q = this.stripNamespace(query);
    const matches = this.allIds.filter((id) => id.includes(q));
    return matches.slice(0, limit).map((id) => ({
      name: `minecraft:${id}`,
      properties: this.rawBlocks[id][0],
      defaults: this.rawBlocks[id][1],
    }));
  }

  /**
   * Parses a block string such as "oak_stairs[facing=north,half=top]" or an alias like "grass".
   * Returns canonicalized "minecraft:<id>" and full sorted properties merged with Mojang defaults,
   * plus the set of property keys explicitly specified in the string.
   */
  parseBlockStateWithMeta(raw: string): ParsedBlockResult {
    const cached = this.parseCache.get(raw);
    if (cached) return cached;

    const trimmed = raw.trim();
    if (!trimmed) {
      throw new BlockValidationError('Block string cannot be empty', raw, ['minecraft:air']);
    }

    const bracketIdx = trimmed.indexOf('[');
    let rawIdPart = trimmed;
    const rawProps: Record<string, string> = {};
    const explicitKeys = new Set<string>();

    if (bracketIdx !== -1) {
      if (!trimmed.endsWith(']')) {
        throw new BlockValidationError(
          `Malformed blockstate brackets in "${raw}" (missing closing ']')`,
          raw
        );
      }
      rawIdPart = trimmed.slice(0, bracketIdx).trim();
      const inside = trimmed.slice(bracketIdx + 1, -1).trim();
      if (inside.length > 0) {
        for (const pair of inside.split(',')) {
          const eqIdx = pair.indexOf('=');
          if (eqIdx === -1) {
            throw new BlockValidationError(
              `Malformed blockstate property "${pair.trim()}" in "${raw}" (expected key=value)`,
              raw
            );
          }
          const key = pair.slice(0, eqIdx).trim().toLowerCase();
          const val = pair.slice(eqIdx + 1).trim().toLowerCase();
          rawProps[key] = val;
        }
      }
    }

    const stripped = this.stripNamespace(rawIdPart);
    const aliased = BLOCK_ALIASES[stripped] ?? stripped;
    const contextual = resolveContextualBlockId(aliased, rawProps);
    const resolvedShort =
      contextual.id in this.rawBlocks
        ? contextual.id
        : BLOCK_ALIASES[contextual.id] ?? contextual.id;

    if (!(resolvedShort in this.rawBlocks)) {
      const suggestions = this.suggestBlocks(rawIdPart, 3);
      throw new BlockValidationError(
        `Unknown block "${rawIdPart}". Did you mean: ${suggestions.join(', ')}?`,
        raw,
        suggestions
      );
    }

    const [allowedProps, defaultProps] = this.rawBlocks[resolvedShort];
    const finalProps: Record<string, string> = { ...defaultProps };

    for (const [propKey, propVal] of Object.entries(contextual.props)) {
      if (!(propKey in allowedProps)) {
        const validKeys = Object.keys(allowedProps);
        throw new BlockValidationError(
          `Block "minecraft:${resolvedShort}" does not have property "${propKey}". Valid properties: [${validKeys.join(', ')}]`,
          raw,
          [],
          validKeys
        );
      }
      const allowedValues = allowedProps[propKey];
      if (!allowedValues.includes(propVal)) {
        throw new BlockValidationError(
          `Invalid value "${propVal}" for "${propKey}" on "minecraft:${resolvedShort}". Valid values: [${allowedValues.join(', ')}]`,
          raw,
          [],
          allowedValues
        );
      }
      finalProps[propKey] = propVal;
      explicitKeys.add(propKey);
    }

    const result: ParsedBlockResult = {
      state: {
        name: `minecraft:${resolvedShort}`,
        properties: sortProperties(finalProps),
      },
      explicitKeys,
    };
    this.parseCache.set(raw, result);
    return result;
  }

  parseBlockState(raw: string): CanonicalBlockState {
    return this.parseBlockStateWithMeta(raw).state;
  }

  /**
   * Builds a canonical BlockState directly from a name and partial property map,
   * validating against the Mojang registry (used when reading NBT schematics).
   */
  resolveState(rawName: string, properties: Record<string, string> = {}): CanonicalBlockState {
    const short = this.resolveUnprefixedName(rawName);
    if (!short) {
      const suggestions = this.suggestBlocks(rawName, 3);
      throw new BlockValidationError(
        `Unknown block "${rawName}". Did you mean: ${suggestions.join(', ')}?`,
        rawName,
        suggestions
      );
    }
    const [allowedProps, defaultProps] = this.rawBlocks[short];
    const merged: Record<string, string> = { ...defaultProps };
    for (const [k, v] of Object.entries(properties)) {
      const kl = k.toLowerCase();
      const vl = String(v).toLowerCase();
      if (kl in allowedProps && allowedProps[kl].includes(vl)) {
        merged[kl] = vl;
      }
    }
    return {
      name: `minecraft:${short}`,
      properties: sortProperties(merged),
    };
  }
}
