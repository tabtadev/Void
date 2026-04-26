---
name: asset-pipeline
description: "Asset loading, fallback textures, sprite naming, rendering architecture. Use when: loading sprites, creating textures, adding visual assets, rendering questions, BootScene changes."
applyTo: "src/rendering/**,src/scenes/BootScene*"
---

# Asset Pipeline

## Source of Truth: `public/entities.json`

All entity visual data (scale, hitboxRadius, frameRate, animation frames) lives in **`public/entities.json`**.
Edit it via the **Entity Editor** at `http://localhost:8080/entity-editor.html`.

`public/skin-config.json` still exists as a **fallback** only — it is no longer the primary source of truth.

### Priority order (scale / hitboxRadius):
1. `bp.scale` / `bp.hitboxRadius` from `entities.json` — **wins**
2. `skin(key).scale` / `skin(key).hitboxRadius` from `skin-config.json` — fallback
3. Hardcoded defaults in world.ts / SpriteRenderer.ts — last resort

## Textures (Current)

Real sprites loaded from `Assets/` with colored rectangle fallbacks if assets are missing.

| Entity | Source | Fallback | Scale source |
|--------|--------|----------|-------------|
| Player idle | `Assets/Player/idle/` (8 frames, `skinKey`) | 32×32 blue `#4488ff` | `bp.scale` |
| Player run | `Assets/Player/run/` (10 frames, `skinKey`) | 32×32 cyan `#44ccff` | `bp.scale` |
| Enemy (bat fly) | `Assets/Player/Enemy/Bat/fly/` (7 frames, `skinKey`) | 20×20 purple `#aa44ff` | `bp.scale` |
| Any `frames[]` anim | Paths from `entities.json` | 32×32 grey `#888888` | `bp.scale` |
| Projectile | Generated 8×8 yellow circle `#ffee44` | same | — |
| XP gem | Generated 10×10 green square `#44ff88` | same | — |

## Two Animation Formats

Blueprints in `entities.json` support two animation formats:

### Format A — `skinKey` (legacy, hardcoded frames in BootScene)
```json
{ "key": "bat_fly", "skinKey": "bat_fly", "frameRate": 10 }
```
- BootScene loads frames manually (e.g. `bat_fly_0.png .. bat_fly_6.png`).
- Used for animations already set up in BootScene `preload()` / `createAnimations()`.

### Format B — `frames[]` (new, auto-loaded)
```json
{
  "key": "bat_die",
  "frames": ["Assets/Player/Enemy/Bat/die/bat_die_00.png", "..."],
  "frameRate": 12
}
```
- BootScene uses the `filecomplete-json-entities` event to dynamically load all frames.
- Fallback textures auto-generated as `${anim.key}_${frameIndex}` grey squares.
- Phaser animation auto-registered in `createAnimations()` with key = `anim.key`.
- **Die animations** (`key === 'die'` or `key.endsWith('_die')`) registered with `repeat: 0`.

## BootScene Dynamic Loading Flow

```
preload()
  └─ load entities.json
       └─ filecomplete-json-entities event fires
            └─ loop all blueprints → all frames[] arrays
                 └─ load.image(`${anim.key}_${fi}`, framePath)
                      └─ load.start()  ← flush new queued frames

create()
  └─ setBlueprintRegistry(entities)
  └─ generateFallbackTextures()   ← hardcoded skins
  └─ generateBlueprintFallbacks() ← all frames[] from blueprints (grey squares)
  └─ generateTextures()           ← projectile, xpgem
  └─ createAnimations()
       ├─ player_idle, player_run, bat_fly (hardcoded)
       └─ all frames[]-based animations (dynamic, from blueprints)
```

## Rendering Architecture

- `SpriteRenderer` uses bitECS observers to auto-create/destroy Phaser sprites.
- `onAdd(Position, SpriteKind)` → create sprite, apply scale from `bp.scale` (fallback to `skin()`)
- `onRemove(SpriteKind)` → destroy Phaser sprite.
- `sync()` called each frame to update sprite x/y, flip on Velocity.vx, play animation on state change.
- All entities with `bp.animations.length > 0` are tracked for animation (not just player kind=0).
- Depth order: gems(2) < enemies(5) < projectiles(8) < player(10) < HUD(100+).

## Sprite Naming Convention

### Hardcoded (skinKey format):
```
{entity}_{action}_{frame}.png
player_idle_0.png        ← frame index, no padding
bat_fly_3.png
player_run_03.png        ← 2-digit padding for run
```

### Blueprint frames[] format:
```
Assets/Player/Enemy/Bat/die/bat_die_00.png   ← full relative path
```
Loaded with key `${anim.key}_${frameIndex}` → `bat_die_0`, `bat_die_1`, ...

## Key Files

- `src/scenes/BootScene.ts` — dynamic frame loading, fallbacks, animation registration
- `src/rendering/SpriteRenderer.ts` — texture binding, animation playback, hitbox debug, flip
- `src/config/skins.ts` — legacy fallback reader for `skin-config.json`
- `public/skin-config.json` — legacy visual config (fallback only, no longer primary)
- `public/entities.json` — source of truth for all entity visuals + animation frames
- `public/entity-editor.html` — visual editor for entities.json
