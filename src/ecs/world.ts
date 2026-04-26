import { createWorld, addEntity, addComponent, removeEntity } from 'bitecs';
import {
  Position, Velocity, Health, Damage, Weapon,
  Lifespan, XPReward, CollisionRadius, SpriteKind,
  Player, Enemy, Projectile, XPGem, AnimState,
  EntityType, BlueprintRef, Speed, Behavior, Interactable, DeathTimer,
} from './components';
import { getBlueprint, EntityCategory, BehaviorType, type EntityBlueprint, type EntityStats } from '../config/entities';
import { skin } from '../config/skins';

export function createGameWorld() {
  return createWorld();
}

export type GameWorld = ReturnType<typeof createGameWorld>;

// ── Blueprint name → numeric index mapping for BlueprintRef ──
const blueprintIndexMap = new Map<string, number>();
let nextBlueprintIdx = 0;

export function getBlueprintIdx(id: string): number {
  let idx = blueprintIndexMap.get(id);
  if (idx === undefined) {
    idx = nextBlueprintIdx++;
    blueprintIndexMap.set(id, idx);
  }
  return idx;
}

export function getBlueprintIdFromIdx(idx: number): string | undefined {
  for (const [id, i] of blueprintIndexMap) {
    if (i === idx) return id;
  }
  return undefined;
}

// ── SpriteKind mapping ──
// Maps entity category to SpriteKind value for rendering
const CATEGORY_TO_SPRITE_KIND: Record<number, number> = {
  [EntityCategory.Player]: 0,
  [EntityCategory.Enemy]: 1,
  [EntityCategory.Projectile]: 2,
  [EntityCategory.Item]: 3,
  [EntityCategory.NPC]: 4,
  [EntityCategory.Trigger]: 5,
};

// ── Interaction type mapping ──
const INTERACTION_TYPE_MAP: Record<string, number> = {
  dialogue: 1,
  pickup: 2,
  trigger: 3,
};

// ── Generic Entity Spawner ──

export interface SpawnOverrides {
  stats?: Partial<EntityStats>;
  vx?: number;
  vy?: number;
  lifespan?: number;
}

/**
 * Spawn any entity from a blueprint definition.
 * This is the single entry point for all entity creation.
 */
export function spawnEntity(
  world: GameWorld,
  blueprintId: string,
  x: number,
  y: number,
  overrides?: SpawnOverrides,
): number {
  const bp = getBlueprint(blueprintId);
  if (!bp) {
    console.warn(`[spawnEntity] Unknown blueprint: ${blueprintId}`);
    return -1;
  }

  const eid = addEntity(world);
  const stats = { ...bp.stats, ...overrides?.stats };

  // Core transform
  addComponent(world, eid, Position);
  Position.x[eid] = x;
  Position.y[eid] = y;

  // Entity identity
  addComponent(world, eid, EntityType);
  EntityType.category[eid] = bp.category;
  addComponent(world, eid, BlueprintRef);
  BlueprintRef.idx[eid] = getBlueprintIdx(blueprintId);

  // Velocity (most entities need it)
  if (bp.category !== EntityCategory.Trigger) {
    addComponent(world, eid, Velocity);
    Velocity.vx[eid] = overrides?.vx ?? 0;
    Velocity.vy[eid] = overrides?.vy ?? 0;
  }

  // Speed
  if (stats.speed !== undefined) {
    addComponent(world, eid, Speed);
    Speed.base[eid] = stats.speed;
  }

  // Health
  if (stats.health !== undefined) {
    addComponent(world, eid, Health);
    Health.current[eid] = stats.health;
    Health.max[eid] = stats.maxHealth ?? stats.health;
  }

  // Damage
  if (stats.damage !== undefined || stats.contactDamage !== undefined) {
    addComponent(world, eid, Damage);
    Damage.amount[eid] = stats.damage ?? stats.contactDamage ?? 0;
  }

  // Collision radius — blueprint.hitboxRadius > stats.collisionRadius > skin-config > default
  const skinKey = bp.skin;
  const radiusFromSkin = skinKey ? skin(skinKey).hitboxRadius : undefined;
  const radius = bp.hitboxRadius ?? stats.collisionRadius ?? radiusFromSkin ?? 10;
  addComponent(world, eid, CollisionRadius);
  CollisionRadius.r[eid] = radius;

  // XP reward
  if (stats.xpReward !== undefined) {
    addComponent(world, eid, XPReward);
    XPReward.amount[eid] = stats.xpReward;
  }

  // Lifespan (for projectiles)
  if (overrides?.lifespan !== undefined) {
    addComponent(world, eid, Lifespan);
    Lifespan.remaining[eid] = overrides.lifespan;
  }

  // Weapon
  if (bp.weapon) {
    addComponent(world, eid, Weapon);
    Weapon.configIdx[eid] = bp.weapon.weaponIdx;
    Weapon.timer[eid] = 0;
  }

  // AI Behavior
  if (bp.ai) {
    addComponent(world, eid, Behavior);
    Behavior.behaviorType[eid] = bp.ai.type;
    Behavior.param1[eid] = bp.ai.aggroRange ?? bp.ai.wanderRadius ?? 0;
    Behavior.param2[eid] = bp.ai.fleeThreshold ?? 0;
    Behavior.param3[eid] = 0;
    Behavior.stateTimer[eid] = 0;
  }

  // Animation state (for animated entities)
  if (bp.animations && bp.animations.length > 0) {
    addComponent(world, eid, AnimState);
    AnimState.state[eid] = 0;
    AnimState.facingRight[eid] = 1;
  }

  // Interaction
  if (bp.interaction) {
    addComponent(world, eid, Interactable);
    Interactable.interactionType[eid] = INTERACTION_TYPE_MAP[bp.interaction.type] ?? 0;
    Interactable.dataIdx[eid] = 0;
  }

  // ── Legacy tags (for systems that still query by tag) ──
  switch (bp.category) {
    case EntityCategory.Player:
      addComponent(world, eid, Player);
      break;
    case EntityCategory.Enemy:
      addComponent(world, eid, Enemy);
      break;
    case EntityCategory.Projectile:
      addComponent(world, eid, Projectile);
      break;
    case EntityCategory.Item:
      if (bp.interaction?.type === 'pickup') {
        addComponent(world, eid, XPGem);
      }
      break;
  }

  // SpriteKind — MUST be added LAST (triggers render observer)
  const spriteKind = CATEGORY_TO_SPRITE_KIND[bp.category] ?? 1;
  SpriteKind.kind[eid] = spriteKind;
  addComponent(world, eid, SpriteKind);

  return eid;
}

// ── Legacy factory wrappers (delegate to spawnEntity) ──

export function createPlayer(world: GameWorld, x: number, y: number): number {
  return spawnEntity(world, 'player', x, y);
}

export function createEnemy(world: GameWorld, x: number, y: number, typeName: string): number {
  return spawnEntity(world, typeName, x, y);
}

export function createProjectile(
  world: GameWorld, x: number, y: number,
  vx: number, vy: number, damage: number, lifespan: number,
): number {
  return spawnEntity(world, 'projectile_default', x, y, {
    vx, vy,
    stats: { damage },
    lifespan,
  });
}

export function createXPGem(world: GameWorld, x: number, y: number, amount: number): number {
  return spawnEntity(world, 'xp_gem', x, y, {
    stats: { xpReward: amount },
  });
}

export function destroyEntity(world: GameWorld, eid: number): void {
  removeEntity(world, eid);
}
