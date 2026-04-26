import * as Phaser from 'phaser';
import { query } from 'bitecs';
import { gameState } from '../ecs/state';
import { Health, Position, Enemy, Projectile, XPGem } from '../ecs/components';
import type { GameWorld } from '../ecs/world';

/**
 * Debug mode — toggle with F1
 * 
 * Shortcuts (only when debug is ON):
 *   F2     — toggle hitbox circles on ALL entities
 *   L      — instant level up
 *   G      — toggle god mode (no damage)
 *   K      — kill all enemies on screen
 *   H      — full heal
 *   X      — add 100 XP
 *   P      — log gameState to console
 */
export class DebugOverlay {
  private scene: Phaser.Scene;
  private world: GameWorld;
  private debugText!: Phaser.GameObjects.Text;
  private fpsText!: Phaser.GameObjects.Text;
  private indicator!: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, world: GameWorld) {
    this.scene = scene;
    this.world = world;
    this.create();
    this.bindKeys();
  }

  private create(): void {
    // Small "DEBUG" indicator always visible when debug is on
    this.indicator = this.scene.add.text(this.scene.scale.width - 10, 10, '', {
      fontFamily: 'monospace', fontSize: '14px', color: '#ff00ff',
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(300);

    // Detailed debug text
    this.debugText = this.scene.add.text(10, 110, '', {
      fontFamily: 'monospace', fontSize: '12px', color: '#00ffff',
      lineSpacing: 4,
    }).setScrollFactor(0).setDepth(300);

    // FPS counter
    this.fpsText = this.scene.add.text(this.scene.scale.width - 10, 30, '', {
      fontFamily: 'monospace', fontSize: '12px', color: '#00ff00',
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(300);
  }

  private bindKeys(): void {
    if (!this.scene.input.keyboard) return;

    // F1 — toggle debug
    this.scene.input.keyboard.on('keydown-F1', () => {
      gameState.debug = !gameState.debug;
      if (!gameState.debug) gameState.showHitboxes = false;
    });

    // F2 — toggle hitbox overlay (requires debug on)
    this.scene.input.keyboard.on('keydown-F2', () => {
      if (!gameState.debug) {
        gameState.debug = true;
        gameState.showHitboxes = true;
      } else {
        gameState.showHitboxes = !gameState.showHitboxes;
      }
    });

    // L — instant level up
    this.scene.input.keyboard.on('keydown-L', () => {
      if (!gameState.debug || gameState.levelUpPending) return;
      gameState.levelUpPending = true;
    });

    // G — toggle god mode
    this.scene.input.keyboard.on('keydown-G', () => {
      if (!gameState.debug) return;
      gameState.godMode = !gameState.godMode;
    });

    // K — kill all enemies
    this.scene.input.keyboard.on('keydown-K', () => {
      if (!gameState.debug) return;
      const enemies = query(this.world, [Health, Enemy]);
      for (const eid of enemies) {
        Health.current[eid] = 0;
      }
    });

    // H — full heal
    this.scene.input.keyboard.on('keydown-H', () => {
      if (!gameState.debug) return;
      const eid = gameState.playerEid;
      Health.current[eid] = Health.max[eid];
    });

    // X — add 100 XP
    this.scene.input.keyboard.on('keydown-X', () => {
      if (!gameState.debug) return;
      gameState.xp += 100;
    });

    // P — print state
    this.scene.input.keyboard.on('keydown-P', () => {
      if (!gameState.debug) return;
      console.log('=== GAME STATE ===');
      console.log(JSON.parse(JSON.stringify(gameState, (k, v) => {
        if (k === 'enemyHash' || k === 'projectileHash') return undefined;
        return v;
      })));
    });
  }

  update(): void {
    const on = gameState.debug;
    this.indicator.setText(on ? (gameState.godMode ? 'DEBUG [GOD]' : 'DEBUG') : '');
    this.debugText.setVisible(on);
    this.fpsText.setVisible(on);

    if (!on) return;

    // Count entities
    const enemyCount = query(this.world, [Enemy]).length;
    const projCount = query(this.world, [Projectile]).length;
    const gemCount = query(this.world, [XPGem]).length;
    const eid = gameState.playerEid;
    const px = Math.round(Position.x[eid]);
    const py = Math.round(Position.y[eid]);
    const hp = Math.round(Health.current[eid]);
    const hpMax = Math.round(Health.max[eid]);

    this.debugText.setText([
      `--- DEBUG (F1 toggle) ---`,
      `Pos: ${px}, ${py}`,
      `HP: ${hp}/${hpMax}${gameState.godMode ? ' [GOD]' : ''}`,
      `XP: ${gameState.xp}/${gameState.xpToNext}`,
      `Enemies: ${enemyCount}`,
      `Projectiles: ${projCount}`,
      `Gems: ${gemCount}`,
      `DmgMul: ${gameState.damageMultiplier.toFixed(2)}`,
      `SpdMul: ${gameState.speedMultiplier.toFixed(2)}`,
      `CDMul: ${gameState.cooldownMultiplier.toFixed(2)}`,
      `ProjBonus: +${gameState.projectileCountBonus}`,
      `Pickup: ${Math.round(gameState.pickupRadius)}px`,
      ``,
      `[L] Level Up  [G] God Mode`,
      `[K] Kill All  [H] Full Heal`,
      `[X] +100 XP   [P] Print State`,
      `[F2] Hitboxes ${gameState.showHitboxes ? 'ON' : 'OFF'}`,
    ].join('\n'));

    const fps = Math.round(this.scene.game.loop.actualFps);
    this.fpsText.setText(`${fps} FPS`);
  }
}
