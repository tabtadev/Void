---
name: entity-editor
description: "How to use and extend the Entity Editor tool. Use when: user asks about entity-editor.html, adding entity types, adding animation conditions, editing blueprints, scale/hitbox from the editor, animation preview."
applyTo: "public/entity-editor.html,public/entities.json"
---

# Entity Editor

The **Entity Editor** is the primary tool for defining all game entities (enemies, player, projectiles, XP gems) without writing code.

**URL:** `http://localhost:8080/entity-editor.html`  
(also accessible via the Dev Menu at `/dev.html`)

---

## What It Controls

Every entity in `public/entities.json` can be edited through the UI:

| Field | Description |
|-------|-------------|
| **Nom** | Display name |
| **Catégorie** | 0=Player, 1=Enemy, 2=Projectile, 3=Gem |
| **Échelle** | Visual scale multiplier (slider, e.g. 0.5 = half size) |
| **Rayon hitbox** | Collision radius in pixels (slider) |
| **Stats** | health, speed, contactDamage, xpReward, collisionRadius |
| **Animations** | One or more animation definitions (see below) |
| **AI** | Enemy AI type (numeric code) |
| **Arme** | Weapon configuration (for player/enemies that shoot) |
| **Loot** | Drop table (blueprint ID + spawn chance) |

---

## Animation Definitions

Each animation has:

| Field | Description |
|-------|-------------|
| **Clé** | Unique animation key (e.g. `bat_die`, `player_run`) |
| **skinKey** | Legacy: references a hardcoded BootScene animation |
| **Frames** | List of image paths (new format, auto-loaded) |
| **FPS** | Frame rate |
| **Priorité** | 0–99: higher = evaluated first when conditions compete |
| **Mode** | `all` (AND) or `any` (OR) for multi-condition evaluation |
| **Conditions** | List of AnimConditions (see below) |

### Animation Formats

**Format A — skinKey (legacy hardcoded):**
```json
{ "key": "bat_fly", "skinKey": "bat_fly" }
```
Requires that `bat_fly_0.png .. bat_fly_N.png` are loaded manually in `BootScene.preload()`.

**Format B — frames[] (auto-loaded):**
```json
{
  "key": "bat_die",
  "frames": ["Assets/Player/Enemy/Bat/die/bat_die_00.png", "..."],
  "frameRate": 12
}
```
BootScene automatically loads all paths and registers the Phaser animation. No code needed.

---

## Animation Conditions

Conditions control **when** an animation plays. They are evaluated each frame by `AnimationSystem`.

### Condition Fields

| Field | Meaning |
|-------|---------|
| `speed` | Entity movement speed (magnitude of velocity vector) |
| `vx` | Horizontal velocity |
| `vy` | Vertical velocity |
| `health` | Current HP |
| `healthPct` | HP as fraction (0.0 to 1.0) |
| `isDead` | 1 when HP ≤ 0, 0 otherwise |

### Operators

`>`, `<`, `>=`, `<=`, `==`, `!=`

### Examples

```json
// Play when moving
{ "field": "speed", "op": ">", "value": 0 }

// Play when at low health
{ "field": "healthPct", "op": "<", "value": 0.25 }

// Play when dead (manual — but auto-trigger also exists for *_die keys)
{ "field": "isDead", "op": "==", "value": 1 }
```

### Auto-trigger for Death Animations

Any animation with `key === 'die'` or `key.endsWith('_die')` is **automatically triggered** when HP ≤ 0,
even without any conditions defined. No conditions needed on `player_die` or `bat_die`.

### Priority System

When multiple animations have conditions, they are evaluated in **priority descending** order.
The first one whose conditions match wins.

- `priority: 0` = default (lowest, checked last)
- `priority: 99` = checked first
- Animations without conditions act as the **fallback** (index 0)

---

## Auto-Save

Changes to sliders (scale, hitboxRadius) are auto-saved to `entities.json` after **1.5 seconds**.  
Condition changes also auto-save with the same debounce.  
You can also click **Sauvegarder** to save immediately.

---

## Extending the Entity Editor

### Adding a new entity field

1. Add the field to the `EntityBlueprint` interface in `src/config/entities.ts`.
2. Add an input/slider to `renderEntityForm()` in `entity-editor.html`.
3. Read the value in `collectFormData()` and write to the entity object.
4. Use the field in the relevant ECS system or world factory.

### Adding a new condition field

1. Add the field name to the `AnimCondition.field` union type in `src/config/entities.ts`.
2. Add a `case` in `getFieldValue()` inside `src/ecs/systems/AnimationSystem.ts`.
3. The Entity Editor condition field `<select>` will pick it up automatically if added to the HTML options.

### Adding a new AI type

1. Add an entry to the AI type `<select>` in the Entity Editor form.
2. Add the corresponding branch in the AI/movement system in `src/ecs/systems/`.
3. Reference the numeric type in the entity blueprint's `ai.type` field.

---

## Key Files

- `public/entities.json` — source of truth, edited by this tool
- `public/entity-editor.html` — the editor UI (self-contained HTML/JS/CSS)
- `src/config/entities.ts` — TypeScript interfaces (`EntityBlueprint`, `AnimationDef`, `AnimCondition`)
- `src/ecs/systems/AnimationSystem.ts` — reads conditions, drives animation state
- `src/scenes/BootScene.ts` — auto-loads all `frames[]` from blueprints on startup
- `src/ecs/world.ts` — reads `bp.scale`, `bp.hitboxRadius` from blueprints when creating entities
