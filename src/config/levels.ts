import { type WaveDef } from './waves';

export interface LevelDef {
  id: number;
  name: string;
  description: string;
  mapFile: string;
  difficulty: number;
  enemyTypes: string[];
  surviveTime: number;   // seconds to survive to "win" and unlock next
  worldSize: number;
  unlocked: boolean;
  waves?: WaveDef[];     // optional per-level wave config; auto-generated from enemyTypes if absent
}

const DEFAULTS: LevelDef[] = [
  {
    id: 1, name: 'Plaines', description: 'Les plaines calmes... pour commencer.',
    mapFile: 'map.json', difficulty: 1, enemyTypes: ['grunt'],
    surviveTime: 300, worldSize: 2000, unlocked: true,
  },
];

let levelDefs: LevelDef[] = [...DEFAULTS];
let unlockedIds: Set<number> = new Set([1]);

const STORAGE_KEY = 'void_unlocked_levels';

export function setLevelDefs(defs: LevelDef[]): void {
  levelDefs = defs;
  // Load unlock progress from localStorage
  loadProgress();
  // Level 1 is always unlocked
  unlockedIds.add(1);
  // Apply config-level unlocks (dev tool can force-unlock)
  for (const def of levelDefs) {
    if (def.unlocked) unlockedIds.add(def.id);
  }
}

export function getLevels(): LevelDef[] {
  return levelDefs;
}

export function getLevel(id: number): LevelDef | undefined {
  return levelDefs.find(l => l.id === id);
}

export function isUnlocked(id: number): boolean {
  return unlockedIds.has(id);
}

export function unlockLevel(id: number): void {
  unlockedIds.add(id);
  saveProgress();
}

/** Call when player survives the required time — unlocks the next level */
export function completeLevel(id: number): void {
  const sorted = [...levelDefs].sort((a, b) => a.id - b.id);
  const idx = sorted.findIndex(l => l.id === id);
  if (idx >= 0 && idx < sorted.length - 1) {
    unlockLevel(sorted[idx + 1].id);
  }
}

function loadProgress(): void {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const ids: number[] = JSON.parse(raw);
      unlockedIds = new Set(ids);
    }
  } catch { /* ignore */ }
}

function saveProgress(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...unlockedIds]));
  } catch { /* ignore */ }
}
