---
name: combat-system
description: "Weapon firing, collision detection, damage, XP, leveling, upgrades. Use when: weapon changes, collision logic, damage tuning, XP/leveling, adding upgrades."
applyTo: "src/ecs/systems/{Weapon,Collision,Experience,Cleanup}*"
---

# Combat System

## Weapon System
- Weapons auto-fire on cooldown (no manual trigger).
- Weapon config defines: damage, cooldown, projectileCount, projectileSpeed, projectileLifespan.
- WeaponSystem checks `Weapon.timer[eid]`, decrements by delta, fires when <= 0.
- Burst pattern: N projectiles evenly spaced in a circle (2π / count).
- All multipliers from `gameState` apply: damageMultiplier, cooldownMultiplier, projectileCountBonus.

## Collision Detection
- Uses `SpatialHash` (grid=64px) rebuilt each frame.
- Three collision pairs:
  1. **Projectile vs Enemy**: projectile damages enemy, projectile destroyed.
  2. **Enemy vs Player**: enemy contact damages player (with 0.3s immunity cooldown).
  3. **XP Gem vs Player**: collected within `gameState.pickupRadius`, adds XP, gem destroyed.

## Damage
- `Damage.amount[eid]` stores the raw damage value.
- Final damage = `Damage.amount * gameState.damageMultiplier` (already applied at projectile creation).
- Player has `damageImmunityTimer` to prevent frame-by-frame drain from persistent contact.

## Death System (Enemies)

When an enemy's HP drops to 0, a **delayed removal** system kicks in so the death animation has time to play:

1. `CleanupSystem` detects `Health.current[eid] <= 0`.
2. Adds `DeathTimer` component: `remaining = frames / fps` of the `*_die` animation (default **0.6s**).
3. XP gem is dropped **immediately** (not after the timer).
4. `CollisionRadius.r[eid] = 0` — entity becomes intangible.
5. Each frame the timer counts down; when it reaches 0, the entity is removed from world.
6. Despawn (>1200px) skips entities that already have `DeathTimer` (no double-trigger).

```ts
// DeathTimer component (src/ecs/components.ts)
export const DeathTimer = soa({ remaining: [] as number[] });
```

The `AnimationSystem` auto-triggers any animation keyed `die` or ending with `_die` when HP ≤ 0,
even without explicit conditions in the blueprint.

## Death System (Player)

Defined in `src/scenes/GameScene.ts`:

```ts
const PLAYER_DEATH_DELAY = 2.0; // seconds before GameOverScene
```

- On HP ≤ 0 (first frame detected): `playerDying = true`, starts `playerDeathTimer = PLAYER_DEATH_DELAY`.
- While dying: `readInput()`, `weaponSystem()`, `waveSpawnSystem()` are all **blocked**.
- After delay → `this.scene.start('GameOverScene')`.
- The `player_die` animation auto-triggers via AnimationSystem (no conditions needed in blueprint).

## Experience & Leveling
- Enemies drop XP gems on death (value from `XPReward.amount`).
- XP threshold: `level * 15 + 20`.
- On level up: `gameState.levelUpPending = true` → HUD shows 3 random upgrades.
- Game pauses (systems skip) until player picks an upgrade.

## Upgrade Pool
- +15% damage, +12% speed, -12% cooldown, +15 max HP, +1 projectile, +25% pickup range.
- Upgrades modify gameState multipliers. They stack multiplicatively.

## Adding New Weapons
1. Add a `WeaponDef` to `src/config/weapons.ts`.
2. If the firing pattern differs (homing, orbit, etc.), add a branch in `WeaponSystem` keyed by `Weapon.configIdx`.

## Key Files
- `src/ecs/systems/CleanupSystem.ts` — handles DeathTimer countdown, enemy despawn, gem spawn
- `src/ecs/components.ts` — `DeathTimer` component definition
- `src/scenes/GameScene.ts` — `PLAYER_DEATH_DELAY`, `playerDying` flag
- `src/config/weapons.ts` — weapon definitions (damage, cooldown, projectile params)
