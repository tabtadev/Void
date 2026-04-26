import * as Phaser from 'phaser';
import { observe, onAdd, onRemove, query } from 'bitecs';
import { Position, SpriteKind, AnimState, CollisionRadius, BlueprintRef } from '../ecs/components';
import { gameState } from '../ecs/state';
import { skin } from '../config/skins';
import { getBlueprintIdFromIdx } from '../ecs/world';
import { getBlueprint } from '../config/entities';
import type { GameWorld } from '../ecs/world';

// Fallback texture keys per SpriteKind value
const TEXTURE_KEYS = ['player_idle_0', 'bat_fly_0', 'projectile', 'xpgem', 'enemy', 'enemy'];
const DEPTH_MAP = [10, 5, 8, 2, 5, 0]; // player, enemy, projectile, item, npc, trigger

const ANIM_KEYS = ['player_idle', 'player_run'];

const HITBOX_COLORS = [0x00ff00, 0xff0000, 0xffff00, 0x00ffcc]; // player, enemy, proj, gem
const KIND_LABELS = ['PLAYER', 'ENEMY', 'PROJ', 'GEM'];

export class SpriteRenderer {
  private scene: Phaser.Scene;
  private world: GameWorld;
  private sprites: Map<number, Phaser.GameObjects.Sprite> = new Map();
  private unsubscribers: Array<() => void> = [];
  private lastAnimState: Map<number, number> = new Map();
  private hitboxGfx!: Phaser.GameObjects.Graphics;
  private hitboxLabels: Map<number, Phaser.GameObjects.Text> = new Map();

  constructor(scene: Phaser.Scene, world: GameWorld) {
    this.scene = scene;
    this.world = world;
    this.hitboxGfx = scene.add.graphics().setDepth(200);
    this.setupObservers();
  }

  private setupObservers(): void {
    this.unsubscribers.push(
      observe(this.world, onAdd(Position, SpriteKind), (eid: number) => {
        const kind = SpriteKind.kind[eid];

        // Try to resolve texture from blueprint
        let textureKey = TEXTURE_KEYS[kind] ?? 'enemy';
        let skinKey: string | undefined;
        const bpIdx = BlueprintRef.idx[eid];
        const bpId = getBlueprintIdFromIdx(bpIdx);
        const bp = bpId ? getBlueprint(bpId) : undefined;

        if (bp?.skin) {
          skinKey = bp.skin;
          // Use first frame of skin animation as texture
          const firstAnim = bp.animations?.[0];
          if (firstAnim) {
            textureKey = `${firstAnim.key}_0`;
          }
        }

        const sprite = this.scene.add.sprite(
          Position.x[eid],
          Position.y[eid],
          textureKey,
        );
        sprite.setDepth(DEPTH_MAP[kind] ?? 0);

        // Apply scale: blueprint value takes priority over skin-config.json
        if (bp?.scale !== undefined) {
          sprite.setScale(bp.scale);
        } else if (skinKey) {
          sprite.setScale(skin(skinKey).scale);
        }

        // Play first animation if available
        if (bp?.animations && bp.animations.length > 0) {
          const animKey = bp.animations[0].key;
          if (this.scene.anims.exists(animKey)) {
            sprite.play(animKey);
          }
        }

        // Track animation state for all animated entities
        if (bp?.animations && bp.animations.length > 0) {
          this.lastAnimState.set(eid, 0);
        }

        this.sprites.set(eid, sprite);
      }),
    );

    this.unsubscribers.push(
      observe(this.world, onRemove(SpriteKind), (eid: number) => {
        const sprite = this.sprites.get(eid);
        if (sprite) {
          sprite.destroy();
          this.sprites.delete(eid);
          this.lastAnimState.delete(eid);
        }
      }),
    );
  }

  sync(): void {
    const showHitboxes = gameState.showHitboxes;
    this.hitboxGfx.clear();

    for (const [eid, sprite] of this.sprites) {
      sprite.x = Position.x[eid];
      sprite.y = Position.y[eid];

      // Animate all entities with tracked animation state
      if (this.lastAnimState.has(eid)) {
        const state = AnimState.state[eid];
        const lastState = this.lastAnimState.get(eid)!;
        if (state !== lastState) {
          // Look up animations from blueprint
          const bpIdx = BlueprintRef.idx[eid];
          const bpId = getBlueprintIdFromIdx(bpIdx);
          const bp = bpId ? getBlueprint(bpId) : undefined;
          const anims = bp?.animations;
          const animDef = anims?.[state] ?? anims?.[0];
          const animKey = animDef?.key ?? ANIM_KEYS[state] ?? 'player_idle';
          if (this.scene.anims.exists(animKey)) {
            sprite.play(animKey);
          }
          this.lastAnimState.set(eid, state);
        }
        sprite.flipX = AnimState.facingRight[eid] === 0;
      }

      // Draw hitbox circles
      if (showHitboxes) {
        const kind = SpriteKind.kind[eid];
        const r = CollisionRadius.r[eid];
        const color = HITBOX_COLORS[kind] ?? 0xffffff;

        // Circle outline
        this.hitboxGfx.lineStyle(1.5, color, 0.8);
        this.hitboxGfx.strokeCircle(sprite.x, sprite.y, r);

        // Sprite bounding box (actual visual size)
        const sw = sprite.displayWidth;
        const sh = sprite.displayHeight;
        this.hitboxGfx.lineStyle(1, color, 0.3);
        this.hitboxGfx.strokeRect(
          sprite.x - sw / 2, sprite.y - sh / 2, sw, sh,
        );

        // Label for player only (to avoid clutter)
        if (kind === 0) {
          let label = this.hitboxLabels.get(eid);
          if (!label) {
            label = this.scene.add.text(0, 0, '', {
              fontFamily: 'monospace', fontSize: '11px', color: '#00ff00',
              backgroundColor: '#000000aa', padding: { x: 3, y: 2 },
            }).setDepth(201);
            this.hitboxLabels.set(eid, label);
          }
          label.setVisible(true);
          label.setPosition(sprite.x + sw / 2 + 5, sprite.y - sh / 2);
          label.setText([
            `${KIND_LABELS[kind]} eid:${eid}`,
            `hitbox r: ${r}px`,
            `sprite: ${Math.round(sw)}×${Math.round(sh)}`,
            `scale: ${sprite.scaleX.toFixed(2)}`,
          ].join('\n'));
        }
      } else {
        // Hide labels when hitboxes off
        const label = this.hitboxLabels.get(eid);
        if (label) label.setVisible(false);
      }
    }
  }

  getSprite(eid: number): Phaser.GameObjects.Sprite | undefined {
    return this.sprites.get(eid);
  }

  destroy(): void {
    for (const unsub of this.unsubscribers) unsub();
    for (const sprite of this.sprites.values()) sprite.destroy();
    for (const label of this.hitboxLabels.values()) label.destroy();
    this.hitboxGfx.destroy();
    this.sprites.clear();
    this.hitboxLabels.clear();
  }
}
