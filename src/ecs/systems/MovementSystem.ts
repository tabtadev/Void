import { query } from 'bitecs';
import { Position, Velocity, Player, Enemy, AnimState, CollisionRadius, Speed } from '../components';
import { gameState } from '../state';
import type { GameWorld } from '../world';
import { normalize } from '../../utils/math';

const DEFAULT_PLAYER_SPEED = 200;

export function movementSystem(world: GameWorld): void {
  const dt = gameState.delta;

  // Move player based on input
  const players = query(world, [Position, Velocity, Player]);
  for (const eid of players) {
    const dir = normalize(gameState.input.x, gameState.input.y);
    const baseSpeed = Speed.base[eid] || DEFAULT_PLAYER_SPEED;
    Velocity.vx[eid] = dir.x * baseSpeed * gameState.speedMultiplier;
    Velocity.vy[eid] = dir.y * baseSpeed * gameState.speedMultiplier;

    // Update animation state
    const moving = dir.x !== 0 || dir.y !== 0;
    AnimState.state[eid] = moving ? 1 : 0; // 1=run, 0=idle
    if (dir.x > 0) AnimState.facingRight[eid] = 1;
    else if (dir.x < 0) AnimState.facingRight[eid] = 0;
  }

  // Move enemies toward player (basic chase — will be replaced by AISystem in Phase 2)
  const px = Position.x[gameState.playerEid];
  const py = Position.y[gameState.playerEid];
  const enemies = query(world, [Position, Velocity, Enemy]);
  for (const eid of enemies) {
    const dx = px - Position.x[eid];
    const dy = py - Position.y[eid];
    const dir = normalize(dx, dy);
    const speed = Speed.base[eid] || 70;
    Velocity.vx[eid] = dir.x * speed;
    Velocity.vy[eid] = dir.y * speed;
  }

  // Apply velocity to all entities with Position + Velocity
  const movables = query(world, [Position, Velocity]);
  for (const eid of movables) {
    const oldX = Position.x[eid];
    const oldY = Position.y[eid];
    const newX = oldX + Velocity.vx[eid] * dt;
    const newY = oldY + Velocity.vy[eid] * dt;

    // Map tile collision: block_all = both, block_player = player only, block_enemy = enemy only
    const isPlayer = players.includes(eid);
    const isEnemy = enemies.includes(eid);
    if ((isPlayer || isEnemy) && gameState.mapCollision) {
      const tileSize = gameState.mapTileWorldSize;
      const offX = gameState.mapOffsetX;
      const offY = gameState.mapOffsetY;
      const mw = gameState.mapCollisionW;
      const mh = gameState.mapCollisionH;

      // Check X movement
      const txNew = Math.floor((newX - offX) / tileSize);
      const tyOld = Math.floor((oldY - offY) / tileSize);
      let blockedX = false;
      if (txNew >= 0 && txNew < mw && tyOld >= 0 && tyOld < mh) {
        const tags = gameState.mapCollision[tyOld * mw + txNew];
        if (tags) {
          if (tags.has('block_all')) blockedX = true;
          else if (isPlayer && tags.has('block_player')) blockedX = true;
          else if (isEnemy && tags.has('block_enemy')) blockedX = true;
        }
      }

      // Check Y movement
      const txOld = Math.floor((oldX - offX) / tileSize);
      const tyNew = Math.floor((newY - offY) / tileSize);
      let blockedY = false;
      if (txOld >= 0 && txOld < mw && tyNew >= 0 && tyNew < mh) {
        const tags = gameState.mapCollision[tyNew * mw + txOld];
        if (tags) {
          if (tags.has('block_all')) blockedY = true;
          else if (isPlayer && tags.has('block_player')) blockedY = true;
          else if (isEnemy && tags.has('block_enemy')) blockedY = true;
        }
      }

      Position.x[eid] = blockedX ? oldX : newX;
      Position.y[eid] = blockedY ? oldY : newY;
    } else {
      Position.x[eid] = newX;
      Position.y[eid] = newY;
    }
  }
}
