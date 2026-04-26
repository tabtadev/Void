# Void — Copilot Instructions

## Project Overview
Void is a Vampire Survivors-like top-down auto-attack bullet hell game built with **Phaser 4 + TypeScript + bitECS + Vite**.

## Architecture Rules

### ECS-First
- All game logic uses **bitECS 0.4** (Entity Component System). NO OOP inheritance for game entities.
- Components are defined with `soa()` from bitECS. Tags are empty objects `{}`.
- Systems are plain functions: `(world: GameWorld) => void`.
- bitECS 0.4 API: `addComponent(world, eid, component)` — entity ID comes BEFORE component.
- Use `query(world, [Comp1, Comp2])` for inline queries — no `defineQuery`.
- Use `observe(world, onAdd(...), callback)` for reactive entity lifecycle.

### Data-Driven Design
- Enemies, weapons, waves, and upgrades are defined as **config objects** in `src/config/`.
- Game data is never hardcoded in system logic. Systems read from config arrays/records.

### Phaser 4 Only
- This project uses **Phaser 4.0.0**. Do NOT use Phaser 3 API patterns.
- Use `this.add.sprite()`, `this.add.rectangle()`, `this.add.text()` — standard Phaser 4 factories.
- For mass rendering optimization, consider `SpriteGPULayer` (single draw call for thousands of sprites).

### TypeScript Strict
- `strict: true` is enabled. No `any` unless absolutely necessary.
- All function parameters and return types should be inferrable or explicit.

### Object Pooling
- Frequently spawned entities (projectiles, XP gems, enemies) use `removeEntity` + `addEntity` recycling.
- Never create Phaser objects without a corresponding ECS entity.

### System Execution Order
```
InputRead → Movement → Animation → Weapon → WaveSpawn → Collision → Experience → Cleanup → Render → HUD
```

### File Structure
- `src/ecs/components.ts` — All component definitions (includes `DeathTimer` for death animation delay)
- `src/ecs/state.ts` — Global game state singleton (`showHitboxes` debug flag)
- `src/ecs/world.ts` — World creation + entity factories. Scale/hitbox reads `bp.scale` / `bp.hitboxRadius` first, then skin-config fallback
- `src/ecs/systems/` — One file per system
- `src/ecs/systems/AnimationSystem.ts` — Data-driven animation state machine (evaluates conditions per entity per frame)
- `src/scenes/` — Phaser scenes (Boot, Menu, Game, GameOver)
- `src/rendering/` — SpriteRenderer (ECS→Phaser sync, hitbox debug) + HUD + DebugOverlay
- `src/config/` — Data definitions (weapons, enemies, waves, skins)
- `src/config/entities.ts` — Blueprint types: `EntityBlueprint`, `AnimationDef`, `AnimCondition`
- `src/config/skins.ts` — Legacy skin config reader: `skin(key).scale / hitboxRadius / frameRate`
- `src/utils/` — Math helpers, SpatialHash
- `public/skin-config.json` — Legacy fallback visual config (used only if `bp.scale` / `bp.hitboxRadius` not set)
- `public/entities.json` — Source of truth for all entity blueprints (edited via Entity Editor)
- `public/entity-editor.html` — Full CRUD editor: scale, hitbox, animations, conditions, preview canvas
- `public/dev.html` — Dev tools hub page

### Entity Blueprint Format (entities.json)
All entity data lives in `public/entities.json` and is edited via `entity-editor.html`. Scale and hitbox are now per-entity, not per-skin.

```json
{
  "id": "bat", "name": "Bat", "category": 1,
  "scale": 0.35, "hitboxRadius": 10,
  "stats": { "health": 10, "speed": 50, "contactDamage": 5, "collisionRadius": 10 },
  "animations": [
    { "key": "fly",       "frames": ["Assets/.../bat_fly_0.png", ...], "frameRate": 10, "priority": 0 },
    { "key": "bat_die",   "frames": ["Assets/.../bat_die_0.png", ...], "frameRate": 8,  "priority": 2,
      "conditions": [{ "field": "health", "op": "<=", "value": 0 }] }
  ],
  "ai": { "type": 3 }
}
```

### Animation Conditions
- Defined per animation in the blueprint, evaluated each frame by `AnimationSystem`.
- Fields: `speed`, `health`, `healthPct`, `vx`, `vy`, `isDead`
- Operators: `>`, `<`, `>=`, `<=`, `==`, `!=`
- `priority` (0–99): higher = checked first. First match wins.
- `conditionsMode`: `'all'` (AND) or `'any'` (OR), default `'all'`.
- Animation keyed `die` or ending with `_die` auto-triggers when HP ≤ 0 even without conditions.

### Death Animation System
- **Enemies**: On HP ≤ 0, `DeathTimer` component added. Entity stays alive for duration = `frames / fps` (default 0.6s). XP gem drops immediately. Removed after timer.
- **Player**: On HP ≤ 0, input/weapons/spawns blocked for `PLAYER_DEATH_DELAY = 2.0s`, then GameOverScene.

### Skin Config (Legacy)
- `public/skin-config.json` still exists as fallback but is **no longer the source of truth**.
- `bp.scale` and `bp.hitboxRadius` from `entities.json` take priority in `SpriteRenderer` and `world.ts`.
- Use the Entity Editor for all visual tuning.

### Dev Tools
- **Dev Menu**: `http://localhost:8080/dev.html` — links to all dev tools.
- **Entity Editor**: `http://localhost:8080/entity-editor.html` — full entity CRUD with scale, hitbox, animation conditions, live preview canvas. Auto-saves scale/hitbox on slider move.
- **In-game debug**: F1 = debug mode, F2 = hitbox overlay, G/L/K/H/X/P shortcuts.

### Skills (`.github/skills/`)
All skills live in `.github/skills/{name}/SKILL.md`. Available skills:
- `add-skin` — Procedure for adding sprite skins to entities
- `tune-skin` — Entity Editor workflow (scale, hitbox, animation conditions)
- `asset-pipeline` — Texture loading, fallbacks, rendering architecture
- `combat-system` — Weapons, collisions, XP, leveling, death system
- `game-architecture` — bitECS patterns, scene lifecycle, entity types, AnimationSystem
- `performance` — Spatial hashing, entity caps, optimization rules
- `entity-editor` — How to use and extend the Entity Editor tool

### Performance Targets
- 60 FPS with 300+ enemies on screen
- Spatial hashing for collision detection (grid size: 64px)
- Entity despawn at >1200px from player
