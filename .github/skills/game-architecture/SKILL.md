---
name: game-architecture
description: "bitECS 0.4 patterns, scene lifecycle, entity types, ECS conventions. Use when: creating entities, adding components, writing systems, scene questions."
applyTo: "src/ecs/**"
---

# Game Architecture

## bitECS 0.4 Patterns

### Component Definition
```ts
import { soa } from 'bitecs';
export const Position = soa({ x: [] as number[], y: [] as number[] });
export const TagName = {}; // tag component = empty object
```

### Entity Creation
```ts
const eid = addEntity(world);
addComponent(world, eid, Position);
Position.x[eid] = 100;
Position.y[eid] = 200;
// Add SpriteKind LAST (triggers render observer)
SpriteKind.kind[eid] = 1;
addComponent(world, eid, SpriteKind);
```

### System Pattern
```ts
export function mySystem(world: GameWorld): void {
  const entities = query(world, [Position, Velocity, MyTag]);
  for (const eid of entities) {
    Position.x[eid] += Velocity.vx[eid] * gameState.delta;
  }
}
```

### Observer Pattern (for render sync)
```ts
observe(world, onAdd(Position, SpriteKind), (eid) => { /* create sprite */ });
observe(world, onRemove(SpriteKind), (eid) => { /* destroy sprite */ });
```

## Scene Lifecycle
1. **BootScene** — Load assets, generate fallbacks, create animations, load blueprints from `entities.json` → start MenuScene
2. **MenuScene** — Title + Play button → start GameScene
3. **GameScene** — Main loop: input → ECS systems → render → HUD
4. **GameOverScene** — Stats display, Retry/Menu buttons

## System Execution Order
```
InputRead → Movement → Animation → Weapon → WaveSpawn → Collision → Experience → Cleanup → Render → HUD
```

## Entity Types
| Type | Components | Tag | SpriteKind |
|---|---|---|---|
| Player | Position, Velocity, Health, CollisionRadius, Weapon, AnimState | Player | 0 |
| Enemy | Position, Velocity, Health, Damage, CollisionRadius, XPReward, AnimState | Enemy | 1 |
| Projectile | Position, Velocity, Damage, CollisionRadius, Lifespan | Projectile | 2 |
| XP Gem | Position, CollisionRadius, XPReward | XPGem | 3 |

## Entity Blueprint Format
All entities are defined in `public/entities.json` (edited via Entity Editor). The TypeScript interface is in `src/config/entities.ts`.

```ts
interface EntityBlueprint {
  id: string;            // unique key (e.g. 'bat')
  name: string;
  category: EntityCategory;
  scale?: number;        // sprite scale (from entity editor, priority over skin-config)
  hitboxRadius?: number; // hitbox radius in px (from entity editor, priority over skin-config)
  stats: EntityStats;
  animations?: AnimationDef[];
  ai?: BehaviorConfig;
  weapon?: EntityWeaponConfig;
  loot?: LootEntry[];
}

interface AnimationDef {
  key: string;             // e.g. 'fly', 'bat_die'
  frames?: string[];       // asset paths
  frameRate?: number;
  priority?: number;       // higher = evaluated first (default 0)
  conditions?: AnimCondition[];
  conditionsMode?: 'all' | 'any';
}

interface AnimCondition {
  field: 'speed' | 'vx' | 'vy' | 'health' | 'healthPct' | 'isDead';
  op: '>' | '<' | '>=' | '<=' | '==' | '!=';
  value: number;
}
```

## AnimationSystem
- Runs each frame after Movement.
- Evaluates animation conditions per entity, selects highest-priority matching animation.
- Sets `AnimState.state[eid]` to the matching animation index.
- `SpriteRenderer.sync()` detects state changes and calls `sprite.play(key)`.
- **Auto-triggers `die` / `*_die`** animation when HP ≤ 0, even without conditions defined.
- If no animation has conditions, leaves `AnimState` untouched (manual/legacy control).

## DeathTimer Component
- Added to enemies when HP ≤ 0 (instead of immediate removal).
- `DeathTimer.remaining[eid]` counts down each frame.
- Entity removed when timer reaches 0.
- Duration = `frames / fps` of the die animation (default 0.6s).
- XP gem drops immediately when `DeathTimer` is added.
- CollisionRadius set to 0 on death (no more damage).

## Global State
- `src/ecs/state.ts` — singleton `gameState` holds delta, score, level, multipliers, debug flags
- `showHitboxes` — toggled via F2 for visual debugging
