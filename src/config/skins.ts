/** Runtime skin configuration — loaded from /skin-config.json at boot */

export interface SkinEntry {
  scale: number;
  hitboxRadius: number;
  frameRate: number;
}

export type SkinConfig = Record<string, SkinEntry>;

/** Defaults used when skin-config.json is missing or a key is absent */
const DEFAULTS: SkinConfig = {
  player_idle: { scale: 0.5, hitboxRadius: 12, frameRate: 8 },
  player_run:  { scale: 0.5, hitboxRadius: 12, frameRate: 12 },
  bat_fly:     { scale: 0.6, hitboxRadius: 10, frameRate: 10 },
};

/** Global loaded config — populated by BootScene.preload() */
let loaded: SkinConfig = { ...DEFAULTS };

export function setSkinConfig(data: Record<string, unknown>): void {
  const clean: SkinConfig = { ...DEFAULTS };
  for (const [key, val] of Object.entries(data)) {
    if (key.startsWith('_') || typeof val !== 'object' || val === null) continue;
    clean[key] = val as SkinEntry;
  }
  loaded = clean;
}

export function skin(key: string): SkinEntry {
  return loaded[key] ?? { scale: 1, hitboxRadius: 10, frameRate: 8 };
}
