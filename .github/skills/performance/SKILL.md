---
name: performance
description: "Spatial hashing, entity lifecycle, frame budget, optimization rules. Use when: performance issues, collision optimization, entity caps, memory management."
applyTo: "src/utils/**,src/ecs/systems/**,src/rendering/**"
---

# Performance

## Spatial Hashing
- All collision detection uses `SpatialHash` (cell size: 64px).
- Hash is rebuilt every frame (clear + insert all entities). This is O(n) and avoids stale data.
- Query returns candidate entity IDs within radius; caller does exact distance check.

## Object Lifecycle
- Entities are created with `addEntity()` + component setup.
- Entities are destroyed with `removeEntity()` which triggers `onRemove` observers.
- The `CleanupSystem` batches removals at end of frame to avoid iterator invalidation.
- Projectiles auto-expire via `Lifespan` component.
- Enemies despawn at >1200px from player.

## Entity Caps
| Type | Soft Max |
|---|---|
| Enemies | 150 (per wave config `maxOnScreen`) |
| Projectiles | ~2000 (limited by fire rate × lifespan) |
| XP Gems | Unlimited (auto-collected by proximity) |

## Frame Budget
- Target: 60 FPS = 16.6ms per frame.
- Systems run sequentially: Movement < 1ms, Weapon < 0.5ms, WaveSpawn < 0.5ms, Collision < 3ms, Cleanup < 1ms, Render sync < 2ms.
- Most expensive: CollisionSystem (spatial hash build + queries).

## Rules
- NEVER use `Array.filter()` or `Array.map()` in hot paths (systems). Use for-loops.
- NEVER allocate objects in the game loop. Pre-allocate and reuse.
- Use `distanceSq()` instead of `distance()` when comparing distances (avoid sqrt).
