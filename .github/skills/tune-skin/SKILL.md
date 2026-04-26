---
name: tune-skin
description: "Apply skin-config.json values (scale, hitboxRadius, frameRate) to game code. Use when: user says apply skin config, apply tuner values, update hitbox from config, resize sprites from skin-tuner output, apply skin-config.json."
argument-hint: "Usually no argument needed — reads entities.json and skin-config.json automatically"
---

# Tune Skin — Visual Config System

## Overview

Entity visuals (scale, hitboxRadius, animation fps) are controlled by **`public/entities.json`**, edited
via the **Entity Editor** at `http://localhost:8080/entity-editor.html`.

`public/skin-config.json` still exists as a **legacy fallback** but is no longer the primary config.

## Priority Order

```
entities.json  bp.scale / bp.hitboxRadius           ← WINS (edited via Entity Editor)
      ↓ fallback
skin-config.json  skin(key).scale / hitboxRadius     ← legacy fallback
      ↓ fallback
hardcoded defaults in world.ts / SpriteRenderer.ts
```

## Entity Editor Workflow (Recommended)

1. Open **http://localhost:8080/entity-editor.html** (link also at `/dev.html`)
2. Select the entity to tune in the left list
3. Adjust **Échelle** (scale) and **Rayon hitbox** sliders — **auto-save after 1.5 s**
4. Adjust animation **FPS** in each animation row
5. Click the preview canvas animation to verify visually
6. **Reload the game** — new values applied immediately

No code edits needed. No copy-paste.

## Architecture (How Values Flow)

```
Entity Editor UI
  └─ auto-saves to public/entities.json (debounce 1.5s)
          │
          ▼
  BootScene.create()
    └─ setBlueprintRegistry(entities)
            │
            ├─ SpriteRenderer.onAdd()   → sprite.setScale(bp.scale)
            ├─ world.ts createEnemy()   → CollisionRadius.r = bp.hitboxRadius
            └─ BootScene.createAnimations() → frameRate from bp.animations[n].frameRate
```

## Code That Reads Entities.json

| File | What it reads | How |
|------|--------------|-----|
| `src/rendering/SpriteRenderer.ts` | `bp.scale` | `bp?.scale ?? skin(skinKey).scale` |
| `src/ecs/world.ts` | `bp.hitboxRadius` | `bp.hitboxRadius ?? stats.collisionRadius ?? skin().hitboxRadius ?? 10` |
| `src/scenes/BootScene.ts` | `anim.frameRate` | `anim.frameRate ?? 8` |

## Legacy Fallback: `skin-config.json`

Still present and still works if `entities.json` does not set `scale` / `hitboxRadius`.

```json
{
  "player_idle": { "scale": 0.35, "hitboxRadius": 24, "frameRate": 8 },
  "bat_fly":     { "scale": 0.35, "hitboxRadius": 31, "frameRate": 18 }
}
```

Read via `skin(key)` from `src/config/skins.ts`. Provides built-in defaults so the game works
even if both JSON files are missing.

## Debug Verification

Press **F2** in-game to toggle hitbox circles:
- Green circle = collision hitbox (from `bp.hitboxRadius`)
- Sprite bounds = visual size (from `bp.scale`)
- They should roughly match for good gameplay feel

## Key Files

- [entities.json](../../../public/entities.json) — source of truth (scale, hitboxRadius, fps)
- [entity-editor.html](../../../public/entity-editor.html) — visual editor UI
- [skin-config.json](../../../public/skin-config.json) — legacy fallback config
- [skins.ts](../../../src/config/skins.ts) — legacy reader with built-in defaults
- [SpriteRenderer.ts](../../../src/rendering/SpriteRenderer.ts) — applies scale
- [world.ts](../../../src/ecs/world.ts) — applies hitboxRadius
