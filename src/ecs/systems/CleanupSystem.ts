import { query, addComponent, hasComponent } from 'bitecs';
import { Position, Health, Enemy, XPReward, Lifespan, DeathTimer, AnimState, BlueprintRef, CollisionRadius } from '../components';
import { gameState } from '../state';
import { createXPGem, destroyEntity, getBlueprintIdFromIdx, type GameWorld } from '../world';
import { entitiesToRemove } from './CollisionSystem';
import { getBlueprint } from '../../config/entities';

/** Duration of the death animation before despawn (seconds) */
const ENEMY_DEATH_DURATION = 0.6;

export function cleanupSystem(world: GameWorld): void {
  const dt = gameState.delta;

  // Expire projectiles by lifespan
  const lifespanEntities = query(world, [Lifespan]);
  for (const eid of lifespanEntities) {
    Lifespan.remaining[eid] -= dt;
    if (Lifespan.remaining[eid] <= 0) {
      entitiesToRemove.push(eid);
    }
  }

  // Tick death timers — when expired, actually remove
  const dying = query(world, [DeathTimer]);
  for (const eid of dying) {
    DeathTimer.remaining[eid] -= dt;
    if (DeathTimer.remaining[eid] <= 0) {
      entitiesToRemove.push(eid);
    }
  }

  // Kill enemies with <= 0 health — start death animation, don't remove yet
  const enemies = query(world, [Health, Enemy, Position]);
  for (const eid of enemies) {
    if (Health.current[eid] <= 0 && !hasComponent(world, eid, DeathTimer)) {
      // Drop XP gem immediately
      createXPGem(world, Position.x[eid], Position.y[eid], XPReward.amount[eid]);
      gameState.kills++;

      // Disable collision so no more damage is dealt/received
      CollisionRadius.r[eid] = 0;

      // Check if blueprint has a 'die' animation — if yes, use its duration
      const bpId = getBlueprintIdFromIdx(BlueprintRef.idx[eid]);
      const bp = bpId ? getBlueprint(bpId) : undefined;
      const dieAnim = bp?.animations?.find(a => a.key === 'die' || a.key.endsWith('_die'));
      const frames = dieAnim?.frames?.length ?? 0;
      const fps = dieAnim?.frameRate ?? 8;
      const duration = frames > 0 ? frames / fps : ENEMY_DEATH_DURATION;

      // Mark entity as dying — system will remove it after the timer
      addComponent(world, eid, DeathTimer);
      DeathTimer.remaining[eid] = duration;
    }
  }

  // Despawn enemies too far from player (> 1200px) — only if not dying
  const px = Position.x[gameState.playerEid];
  const py = Position.y[gameState.playerEid];
  const enemiesAll = query(world, [Position, Enemy]);
  for (const eid of enemiesAll) {
    if (hasComponent(world, eid, DeathTimer)) continue;
    const dx = Position.x[eid] - px;
    const dy = Position.y[eid] - py;
    if (dx * dx + dy * dy > 1200 * 1200) {
      entitiesToRemove.push(eid);
    }
  }

  // Remove all marked entities (deduplicate)
  const toRemove = new Set(entitiesToRemove);
  for (const eid of toRemove) {
    destroyEntity(world, eid);
  }
  entitiesToRemove.length = 0;
}
