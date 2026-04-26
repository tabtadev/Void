import { query } from 'bitecs';
import {
  Position, CollisionRadius, Damage, Health,
  Player, Enemy, Projectile, XPGem, XPReward,
} from '../components';
import { gameState } from '../state';
import { SpatialHash } from '../../utils/SpatialHash';
import { distanceSq } from '../../utils/math';
import type { GameWorld } from '../world';

// Entities marked for removal this frame
export const entitiesToRemove: number[] = [];

export function collisionSystem(world: GameWorld): void {
  const dt = gameState.delta;
  entitiesToRemove.length = 0;

  // Build spatial hashes
  const enemyHash = new SpatialHash(64);
  const projectileHash = new SpatialHash(64);

  const enemies = query(world, [Position, Enemy]);
  for (const eid of enemies) {
    enemyHash.insert(eid, Position.x[eid], Position.y[eid]);
  }

  const projectiles = query(world, [Position, Projectile]);
  for (const eid of projectiles) {
    projectileHash.insert(eid, Position.x[eid], Position.y[eid]);
  }

  gameState.enemyHash = enemyHash;
  gameState.projectileHash = projectileHash;

  const removedProjectiles = new Set<number>();

  // Projectile vs Enemy
  for (const projEid of projectiles) {
    if (removedProjectiles.has(projEid)) continue;
    const px = Position.x[projEid];
    const py = Position.y[projEid];
    const pr = CollisionRadius.r[projEid];
    const nearby = enemyHash.queryRadius(px, py, pr + 20);

    for (const enemyEid of nearby) {
      const er = CollisionRadius.r[enemyEid];
      const threshold = (pr + er) * (pr + er);
      const dSq = distanceSq(px, py, Position.x[enemyEid], Position.y[enemyEid]);
      if (dSq < threshold) {
        // Hit! Apply damage to enemy
        Health.current[enemyEid] -= Damage.amount[projEid];
        // Mark projectile for removal
        removedProjectiles.add(projEid);
        break;
      }
    }
  }

  // Enemy vs Player
  gameState.damageImmunityTimer -= dt;
  const playerEid = gameState.playerEid;
  const playerX = Position.x[playerEid];
  const playerY = Position.y[playerEid];
  const playerR = CollisionRadius.r[playerEid];

  if (gameState.damageImmunityTimer <= 0 && !gameState.godMode) {
    const nearPlayer = enemyHash.queryRadius(playerX, playerY, playerR + 20);
    for (const enemyEid of nearPlayer) {
      const er = CollisionRadius.r[enemyEid];
      const threshold = (playerR + er) * (playerR + er);
      const dSq = distanceSq(playerX, playerY, Position.x[enemyEid], Position.y[enemyEid]);
      if (dSq < threshold) {
        Health.current[playerEid] -= Damage.amount[enemyEid];
        gameState.damageImmunityTimer = 0.3; // brief immunity
        break;
      }
    }
  }

  // XP Gems vs Player
  const gems = query(world, [Position, XPGem]);
  const pickupRadiusSq = gameState.pickupRadius * gameState.pickupRadius;

  for (const gemEid of gems) {
    const dSq = distanceSq(playerX, playerY, Position.x[gemEid], Position.y[gemEid]);
    if (dSq < pickupRadiusSq) {
      gameState.xp += XPReward.amount[gemEid];
      entitiesToRemove.push(gemEid);
    }
  }

  // Add destroyed projectiles
  for (const eid of removedProjectiles) {
    entitiesToRemove.push(eid);
  }
}
