import { soa } from 'bitecs';

// Transform
export const Position = soa({ x: [] as number[], y: [] as number[] });
export const Velocity = soa({ vx: [] as number[], vy: [] as number[] });

// Combat
export const Health = soa({ current: [] as number[], max: [] as number[] });
export const Damage = soa({ amount: [] as number[] });
export const Weapon = soa({ configIdx: [] as number[], timer: [] as number[] });
export const Lifespan = soa({ remaining: [] as number[] });

// Loot
export const XPReward = soa({ amount: [] as number[] });

// Physics
export const CollisionRadius = soa({ r: [] as number[] });

// Visual — kind maps to skin registry index for rendering
export const SpriteKind = soa({ kind: [] as number[] });

// Animation
export const AnimState = soa({
  state: [] as number[],       // 0=idle, 1=run
  facingRight: [] as number[], // 1=right, 0=left
});

// ── Generic Entity Identity ──

// Entity category: 0=player, 1=enemy, 2=npc, 3=item, 4=trigger, 5=projectile
export const EntityType = soa({ category: [] as number[] });

// Links entity to its blueprint ID (index into skin registry)
export const BlueprintRef = soa({ idx: [] as number[] });

// Movement speed (base, before multipliers)
export const Speed = soa({ base: [] as number[] });

// AI Behavior
export const Behavior = soa({
  behaviorType: [] as number[],  // BehaviorType enum value
  param1: [] as number[],        // aggroRange / wanderRadius
  param2: [] as number[],        // fleeThreshold / patrol index
  param3: [] as number[],        // reserved
  stateTimer: [] as number[],    // internal timer for behavior state
});

// Interactable (NPC, item, trigger)
export const Interactable = soa({
  interactionType: [] as number[], // 0=none, 1=dialogue, 2=pickup, 3=trigger
  dataIdx: [] as number[],         // index into dialogue/event data
});

// Death timer — entity is "dying": still rendered, removed when timer reaches 0
export const DeathTimer = soa({
  remaining: [] as number[], // seconds remaining before entity is removed
});

// ── Legacy Tag Components (kept for backward compat during transition) ──
export const Player = {};
export const Enemy = {};
export const Projectile = {};
export const XPGem = {};
