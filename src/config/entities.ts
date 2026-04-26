// ── Entity Blueprint System ──
// All game entities (player, enemies, NPCs, items, triggers, projectiles)
// are defined as data-driven blueprints loaded from entities.json at boot.

/** Entity categories */
export enum EntityCategory {
  Player = 0,
  Enemy = 1,
  NPC = 2,
  Item = 3,
  Trigger = 4,
  Projectile = 5,
}

/** AI behavior types */
export enum BehaviorType {
  None = 0,
  Idle = 1,
  Wander = 2,
  Chase = 3,
  Patrol = 4,
  Flee = 5,
  Aggro = 6,
}

/** Blueprint stats (all optional — only relevant fields per category) */
export interface EntityStats {
  health?: number;
  maxHealth?: number;
  speed?: number;
  damage?: number;
  contactDamage?: number;
  xpReward?: number;
  pickupRadius?: number;
  collisionRadius?: number;
}

/** AI behavior config */
export interface BehaviorConfig {
  type: BehaviorType;
  aggroRange?: number;
  fleeThreshold?: number;   // HP ratio to trigger flee
  wanderRadius?: number;
  patrolPoints?: { x: number; y: number }[];
}

/** Weapon config for entities that can attack */
export interface EntityWeaponConfig {
  weaponIdx: number;         // index into WEAPONS array
  autoAttack?: boolean;
  manualAttack?: boolean;
}

/** Condition for animation state transitions */
export interface AnimCondition {
  field: 'speed' | 'vx' | 'vy' | 'health' | 'healthPct' | 'isDead';
  op: '>' | '<' | '>=' | '<=' | '==' | '!=';
  value: number;
}

/** Animation definition */
export interface AnimationDef {
  key: string;               // animation key (e.g. 'bat_fly')
  skinKey?: string;          // legacy: skin config key
  frames?: string[];         // asset paths (new format)
  frameRate?: number;        // fps (new format)
  priority?: number;         // higher = checked first, default 0
  conditions?: AnimCondition[];     // conditions to activate this anim
  conditionsMode?: 'all' | 'any';  // AND / OR (default 'all')
}

/** Loot drop entry */
export interface LootEntry {
  blueprintId: string;
  chance: number;            // 0-1
  count?: number;
}

/** Interaction config for NPCs/items/triggers */
export interface InteractionConfig {
  type: 'dialogue' | 'pickup' | 'trigger';
  dialogueId?: string;
  eventName?: string;
}

/** The complete entity blueprint */
export interface EntityBlueprint {
  id: string;
  name: string;
  category: EntityCategory;
  description?: string;

  // Visual
  skin?: string;                 // skin config key (legacy)
  scale?: number;                // sprite scale (from entity editor)
  hitboxRadius?: number;         // hitbox radius in px (from entity editor)
  animations?: AnimationDef[];   // available animations (idle, run, attack, etc.)

  /** Fallback appearance when sprite assets are missing (Assets/ folder absent) */
  fallbackColor?: string;        // hex color e.g. "#4488ff"
  fallbackShape?: 'rect' | 'circle' | 'diamond';  // default 'rect'

  // Stats
  stats: EntityStats;

  // AI behavior
  ai?: BehaviorConfig;

  // Combat
  weapon?: EntityWeaponConfig;

  // Loot
  loot?: LootEntry[];

  // Interaction (NPC/item/trigger)
  interaction?: InteractionConfig;
}

// ── Registry ──

let blueprintRegistry: Map<string, EntityBlueprint> = new Map();

/** Load blueprints from parsed JSON array */
export function setBlueprintRegistry(blueprints: EntityBlueprint[]): void {
  blueprintRegistry = new Map();
  for (const bp of blueprints) {
    blueprintRegistry.set(bp.id, bp);
  }
}

/** Get a blueprint by ID */
export function getBlueprint(id: string): EntityBlueprint | undefined {
  return blueprintRegistry.get(id);
}

/** Get all blueprints */
export function getAllBlueprints(): EntityBlueprint[] {
  return Array.from(blueprintRegistry.values());
}

/** Get blueprints filtered by category */
export function getBlueprintsByCategory(category: EntityCategory): EntityBlueprint[] {
  return getAllBlueprints().filter(bp => bp.category === category);
}

// ── Default blueprints (migrated from old enemy/weapon configs) ──

export const DEFAULT_BLUEPRINTS: EntityBlueprint[] = [
  {
    id: 'player',
    name: 'Player',
    category: EntityCategory.Player,
    skin: 'player_idle',
    animations: [
      { key: 'player_idle', skinKey: 'player_idle' },
      { key: 'player_run', skinKey: 'player_run' },
    ],
    stats: {
      health: 100,
      maxHealth: 100,
      speed: 200,
      collisionRadius: 12,
    },
    weapon: {
      weaponIdx: 0,
      autoAttack: true,
    },
  },
  {
    id: 'grunt',
    name: 'Grunt',
    category: EntityCategory.Enemy,
    skin: 'bat_fly',
    animations: [
      { key: 'bat_fly', skinKey: 'bat_fly' },
    ],
    stats: {
      health: 20,
      speed: 70,
      contactDamage: 5,
      xpReward: 5,
      collisionRadius: 10,
    },
    ai: {
      type: BehaviorType.Chase,
    },
    loot: [
      { blueprintId: 'xp_gem', chance: 1.0 },
    ],
  },
  {
    id: 'runner',
    name: 'Runner',
    category: EntityCategory.Enemy,
    skin: 'bat_fly',
    animations: [
      { key: 'bat_fly', skinKey: 'bat_fly' },
    ],
    stats: {
      health: 10,
      speed: 130,
      contactDamage: 3,
      xpReward: 3,
      collisionRadius: 10,
    },
    ai: {
      type: BehaviorType.Chase,
    },
    loot: [
      { blueprintId: 'xp_gem', chance: 1.0 },
    ],
  },
  {
    id: 'xp_gem',
    name: 'XP Gem',
    category: EntityCategory.Item,
    stats: {
      xpReward: 5,
      collisionRadius: 5,
    },
    interaction: {
      type: 'pickup',
    },
  },
  {
    id: 'projectile_default',
    name: 'Default Projectile',
    category: EntityCategory.Projectile,
    stats: {
      damage: 10,
      collisionRadius: 4,
    },
  },
];
