import { query } from 'bitecs';
import { Position, Weapon, Player } from '../components';
import { gameState } from '../state';
import { WEAPONS } from '../../config/weapons';
import { createProjectile, type GameWorld } from '../world';

export function weaponSystem(world: GameWorld): void {
  const dt = gameState.delta;
  const players = query(world, [Position, Weapon, Player]);

  for (const eid of players) {
    const idx = Weapon.configIdx[eid];
    const weaponDef = WEAPONS[idx];
    if (!weaponDef) continue;

    Weapon.timer[eid] -= dt;
    if (Weapon.timer[eid] > 0) continue;

    // Fire!
    Weapon.timer[eid] = weaponDef.cooldown * gameState.cooldownMultiplier;

    const px = Position.x[eid];
    const py = Position.y[eid];
    const count = weaponDef.projectileCount + gameState.projectileCountBonus;
    const angleStep = (Math.PI * 2) / count;
    const damage = weaponDef.damage * gameState.damageMultiplier;

    for (let i = 0; i < count; i++) {
      const angle = angleStep * i;
      const vx = Math.cos(angle) * weaponDef.projectileSpeed;
      const vy = Math.sin(angle) * weaponDef.projectileSpeed;
      createProjectile(world, px, py, vx, vy, damage, weaponDef.projectileLifespan);
    }
  }
}
