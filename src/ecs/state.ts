import { SpatialHash } from '../utils/SpatialHash';

// ── Game Mode Types ──

export type GameModeType = 'wave' | 'rpg' | 'sandbox';

export interface WaveModeState {
  kills: number;
  enemyCount: number;
  levelUpPending: boolean;
  damageImmunityTimer: number;
  // XP & leveling
  level: number;
  xp: number;
  xpToNext: number;
  // Multipliers (modified by upgrades)
  damageMultiplier: number;
  speedMultiplier: number;
  cooldownMultiplier: number;
  projectileCountBonus: number;
  pickupRadius: number;
}

// ── Core Game State (mode-agnostic) ──

export const gameState = {
  // Timing
  delta: 0,
  elapsed: 0,

  // Input
  input: { x: 0, y: 0 },

  // Player
  playerEid: -1,

  // Game mode
  gameMode: 'wave' as GameModeType,
  gameOver: false,

  // Spatial hashes (recreated each frame)
  enemyHash: null as SpatialHash | null,
  projectileHash: null as SpatialHash | null,

  // Map collision grid
  mapCollision: null as (Set<string> | null)[] | null,
  mapCollisionW: 0,
  mapCollisionH: 0,
  mapTileWorldSize: 0,
  mapOffsetX: 0,
  mapOffsetY: 0,

  // Level
  currentLevelId: 1,
  levelWon: false,

  // Debug (persists across games)
  debug: false,
  godMode: false,
  showHitboxes: false,

  // ── Wave Mode State (active when gameMode === 'wave') ──
  wave: {
    kills: 0,
    enemyCount: 0,
    levelUpPending: false,
    damageImmunityTimer: 0,
    level: 1,
    xp: 0,
    xpToNext: 20,
    damageMultiplier: 1,
    speedMultiplier: 1,
    cooldownMultiplier: 1,
    projectileCountBonus: 0,
    pickupRadius: 60,
  } as WaveModeState,

  // ── Backward-compat accessors ──
  // These delegate to wave state so existing systems don't break immediately.
  get kills() { return this.wave.kills; },
  set kills(v: number) { this.wave.kills = v; },
  get enemyCount() { return this.wave.enemyCount; },
  set enemyCount(v: number) { this.wave.enemyCount = v; },
  get levelUpPending() { return this.wave.levelUpPending; },
  set levelUpPending(v: boolean) { this.wave.levelUpPending = v; },
  get damageImmunityTimer() { return this.wave.damageImmunityTimer; },
  set damageImmunityTimer(v: number) { this.wave.damageImmunityTimer = v; },
  get level() { return this.wave.level; },
  set level(v: number) { this.wave.level = v; },
  get xp() { return this.wave.xp; },
  set xp(v: number) { this.wave.xp = v; },
  get xpToNext() { return this.wave.xpToNext; },
  set xpToNext(v: number) { this.wave.xpToNext = v; },
  get damageMultiplier() { return this.wave.damageMultiplier; },
  set damageMultiplier(v: number) { this.wave.damageMultiplier = v; },
  get speedMultiplier() { return this.wave.speedMultiplier; },
  set speedMultiplier(v: number) { this.wave.speedMultiplier = v; },
  get cooldownMultiplier() { return this.wave.cooldownMultiplier; },
  set cooldownMultiplier(v: number) { this.wave.cooldownMultiplier = v; },
  get projectileCountBonus() { return this.wave.projectileCountBonus; },
  set projectileCountBonus(v: number) { this.wave.projectileCountBonus = v; },
  get pickupRadius() { return this.wave.pickupRadius; },
  set pickupRadius(v: number) { this.wave.pickupRadius = v; },
};

export type GameState = typeof gameState;

function resetWaveState(): void {
  gameState.wave.kills = 0;
  gameState.wave.enemyCount = 0;
  gameState.wave.levelUpPending = false;
  gameState.wave.damageImmunityTimer = 0;
  gameState.wave.level = 1;
  gameState.wave.xp = 0;
  gameState.wave.xpToNext = 20;
  gameState.wave.damageMultiplier = 1;
  gameState.wave.speedMultiplier = 1;
  gameState.wave.cooldownMultiplier = 1;
  gameState.wave.projectileCountBonus = 0;
  gameState.wave.pickupRadius = 60;
}

export function resetGameState(): void {
  gameState.delta = 0;
  gameState.elapsed = 0;
  gameState.input.x = 0;
  gameState.input.y = 0;
  gameState.playerEid = -1;
  gameState.gameOver = false;
  gameState.levelWon = false;
  gameState.enemyHash = null;
  gameState.projectileHash = null;
  gameState.mapCollision = null;
  gameState.mapCollisionW = 0;
  gameState.mapCollisionH = 0;
  gameState.mapTileWorldSize = 0;
  gameState.mapOffsetX = 0;
  gameState.mapOffsetY = 0;
  // Reset mode-specific state
  resetWaveState();
  // debug flags are NOT reset — they persist across games
}
