---
name: add-skin
description: "Add a sprite skin to any game entity (player, enemy, projectile, XP gem). Use when: adding sprites, skinning enemies, changing texture, adding animation, new enemy type visual, reskinning player, replacing placeholder rectangles with real art."
argument-hint: "Describe what entity to skin and where the sprite frames are located"
---

# Add Skin to Game Entity

Add or replace the visual sprite/animation for any entity type in the Void game.

## When to Use
- Replacing a colored rectangle placeholder with a real sprite
- Adding a new animated skin to an enemy type
- Changing the player sprite or animation
- Adding death / attack / special animations to any entity
- Adding a new enemy type that needs its own sprite

## Architecture Overview

Entity visuals are **data-driven** via `public/entities.json`, edited through the **Entity Editor** at `http://localhost:8080/entity-editor.html`.

For most cases, you do NOT need to edit BootScene.ts manually — the pipeline auto-loads `frames[]` animations.

### Two animation formats

| Format | When to use | Example |
|--------|-------------|---------|
| `skinKey` (legacy) | Fly/idle loops already loaded in BootScene | `{ "key": "bat_fly", "skinKey": "bat_fly" }` |
| `frames[]` (new) | Any animation using direct file paths | `{ "key": "bat_die", "frames": ["Assets/.../bat_die_00.png", ...] }` |

## Recommended Procedure (Entity Editor — no code needed)

### Step 1: Open the Entity Editor
Navigate to `http://localhost:8080/entity-editor.html` (or via Dev Menu at `/dev.html`).

### Step 2: Select or create the entity
- Click the entity in the left list, or click **+ Nouvelle entité**.
- Set **Nom**, **Catégorie** (Player / Enemy / Projectile / Gem).

### Step 3: Set scale and hitbox
- Use the **Échelle** slider (visual size multiplier, e.g. 0.5 for half-size).
- Use the **Rayon hitbox** slider (collision radius in pixels).
- Changes auto-save after 1.5 s.

### Step 4: Add animations
- Click **+ Animation** in the Animations section.
- Fill in **Clé** (unique key, e.g. `bat_die`), **FPS** (e.g. 12).
- Add each frame path in the **Frames** list (e.g. `Assets/Player/Enemy/Bat/die/bat_die_00.png`).
- For death animations: the key must be `die` or end with `_die` — the engine auto-triggers them on HP ≤ 0.
- For conditional animations (e.g. run when speed > 0): set **Priorité** and add **Conditions**.

### Step 5: Reload the game
- The game reads `entities.json` at startup via BootScene.
- BootScene auto-loads all `frames[]` and registers all Phaser animations dynamically.
- No BootScene.ts edits needed for `frames[]`-based animations.

---

## Manual Procedure (for `skinKey`-format animations)

Use this only when adding an animation to BootScene's hardcoded section (e.g. a new looping fly animation).

### Step A: Load frames in BootScene.ts `preload()`

```typescript
const BEE_FLY_FRAMES = 6;
for (let i = 0; i < BEE_FLY_FRAMES; i++) {
  this.load.image(`bee_fly_${i}`, `Assets/Player/Enemy/Bee/fly/bee_fly_${i}.png`);
}
```

### Step B: Add fallback texture in `generateFallbackTextures()`

```typescript
for (let i = 0; i < BEE_FLY_FRAMES; i++) {
  const key = `bee_fly_${i}`;
  if (!this.textures.exists(key)) {
    g.fillStyle(0xffaa00); // orange for bee
    g.fillRect(0, 0, 20, 20);
    g.generateTexture(key, 20, 20);
    g.clear();
  }
}
```

**Fallback color convention:**
- Player idle: `0x4488ff` (blue)
- Player run: `0x44ccff` (cyan)
- Enemies: `0xaa44ff` (purple)
- Projectiles: `0xffee44` (yellow)
- XP gems: `0x44ff88` (green)
- frames[]-based: `0x888888` (grey, auto-generated)

### Step C: Create animation in `createAnimations()`

```typescript
this.anims.create({
  key: 'bee_fly',
  frames: Array.from({ length: BEE_FLY_FRAMES }, (_, i) => ({ key: `bee_fly_${i}` })),
  frameRate: 10,
  repeat: -1, // loop forever
});
```

### Step D: Reference in entities.json (via Entity Editor)

Set `skinKey: "bee_fly"` on the animation in the Entity Editor, or manually:
```json
{ "key": "bee_fly", "skinKey": "bee_fly" }
```

---

## Death Animations — Special Rules

- Key must be `die` or end with `_die` (e.g. `bat_die`, `player_die`).
- **No conditions needed** — AnimationSystem auto-triggers on HP ≤ 0.
- Registered with `repeat: 0` (plays once and freezes on last frame).
- Duration determines how long the enemy stays on screen before despawning.

## Debug

Press **F2** in-game to show hitbox circles — useful for verifying hitboxRadius vs sprite size.

## Key Files

- `public/entities.json` — source of truth for all entity visuals
- `public/entity-editor.html` — visual editor (no code needed)
- `src/scenes/BootScene.ts` — auto-loads all `frames[]` animations dynamically
- `src/rendering/SpriteRenderer.ts` — reads `bp.scale`, plays animations per entity
- `src/ecs/systems/AnimationSystem.ts` — auto-triggers `_die` on HP ≤ 0

Add a default entry in `src/config/skins.ts` `DEFAULTS` object:
```typescript
bat_fly: { scale: 0.6, hitboxRadius: 10, frameRate: 10 },
```

Use `skin('bat_fly')` anywhere you need the values:
- `skin('bat_fly').scale` — in SpriteRenderer for sprite scale
- `skin('bat_fly').hitboxRadius` — in world.ts `createEnemy()`
- `skin('bat_fly').frameRate` — in BootScene `createAnimations()`

### Step 7: Visual tuning with Skin Tuner

Open **http://localhost:8080/skin-tuner.html** to visually adjust scale, hitbox radius, and frame rate.
Changes auto-save to `public/skin-config.json` — reload the game to see them applied.
Use **F2** in-game to toggle hitbox circles and verify alignment.

## Adding a Per-Enemy-Type Skin (Advanced)

If different enemy types need different skins:

1. Add a `skinId` field to `EnemyDef` in `src/config/enemies.ts`
2. Add a new ECS component or reuse `SpriteKind` with sub-kinds
3. In `SpriteRenderer`, check the skin ID and play the correct animation
4. Load all needed skin frames and create all animations in BootScene

## Checklist

- [ ] Frames loaded in `preload()`
- [ ] Fallback rectangles in `generateFallbackTextures()`
- [ ] Animation created in `createAnimations()`
- [ ] `TEXTURE_KEYS` updated if changing default texture for a kind
- [ ] `sprite.play()` + `sprite.setScale()` in `onAdd` observer
- [ ] Game still runs when `Assets/` folder is missing (fallback works)
- [ ] `tsc --noEmit` passes with no errors

## Key Files
- [BootScene.ts](../../../src/scenes/BootScene.ts) — asset loading, fallbacks, animations
- [SpriteRenderer.ts](../../../src/rendering/SpriteRenderer.ts) — texture binding, animation playback
- [enemies.ts](../../../src/config/enemies.ts) — enemy type definitions
- [components.ts](../../../src/ecs/components.ts) — `SpriteKind`, `AnimState` components
- [world.ts](../../../src/ecs/world.ts) — entity creation factories
