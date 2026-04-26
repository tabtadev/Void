import * as Phaser from 'phaser';
import { createGameWorld, createPlayer } from '../ecs/world';
import { gameState, resetGameState } from '../ecs/state';
import { movementSystem } from '../ecs/systems/MovementSystem';
import { animationSystem } from '../ecs/systems/AnimationSystem';
import { weaponSystem } from '../ecs/systems/WeaponSystem';
import { waveSpawnSystem, resetWaveAccumulators, initWavesForLevel } from '../ecs/systems/WaveSpawnSystem';
import { collisionSystem } from '../ecs/systems/CollisionSystem';
import { cleanupSystem } from '../ecs/systems/CleanupSystem';
import { experienceSystem } from '../ecs/systems/ExperienceSystem';
import { SpriteRenderer } from '../rendering/SpriteRenderer';
import { HUD } from '../rendering/HUD';
import { DebugOverlay } from '../rendering/DebugOverlay';
import { Health, Position } from '../ecs/components';
import { getLevel, completeLevel } from '../config/levels';
import { TILESET_PATHS } from './BootScene';

const DEFAULT_WORLD_SIZE = 4000;
const MAP_TILE_SIZE = 16;

export class GameScene extends Phaser.Scene {
  private world!: ReturnType<typeof createGameWorld>;
  private spriteRenderer!: SpriteRenderer;
  private hud!: HUD;
  private debugOverlay!: DebugOverlay;
  private worldSize = DEFAULT_WORLD_SIZE;
  private surviveTime = 300;
  /** Countdown after player death before switching to GameOverScene (seconds) */
  private playerDeathTimer = -1;
  private readonly PLAYER_DEATH_DELAY = 2.0;
  private keys!: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
    UP: Phaser.Input.Keyboard.Key;
    DOWN: Phaser.Input.Keyboard.Key;
    LEFT: Phaser.Input.Keyboard.Key;
    RIGHT: Phaser.Input.Keyboard.Key;
  };

  constructor() {
    super('GameScene');
  }

  create(data?: { levelId?: number }): void {
    resetGameState();
    resetWaveAccumulators();

    // Apply level config
    const levelId = data?.levelId ?? 1;
    gameState.currentLevelId = levelId;
    const levelDef = getLevel(levelId);
    this.worldSize = levelDef?.worldSize ?? DEFAULT_WORLD_SIZE;
    this.surviveTime = levelDef?.surviveTime ?? 300;

    // Build wave schedule from level's enemyTypes
    initWavesForLevel();

    // Create world
    this.world = createGameWorld();

    // Sprite renderer (observers must be set before creating entities)
    this.spriteRenderer = new SpriteRenderer(this, this.world);

    // Create player at world center
    const center = this.worldSize / 2;
    gameState.playerEid = createPlayer(this.world, center, center);

    // Background — dark base (will be covered by tile map if available)
    this.add.rectangle(center, center, this.worldSize, this.worldSize, 0x0d0d1a).setDepth(-10);

    // Camera
    this.cameras.main.setBounds(0, 0, this.worldSize, this.worldSize);
    this.cameras.main.centerOn(center, center);

    // Load and render the tile map (async, doesn't block gameplay)
    if (levelDef?.mapFile) {
      this.loadTileMap(levelDef.mapFile);
    } else {
      // Fallback simple grid if no map
      this.drawFallbackGrid();
    }

    // Input
    if (this.input.keyboard) {
      this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT') as GameScene['keys'];
    }

    // HUD
    this.hud = new HUD(this);

    // Debug overlay (F1 to toggle)
    this.debugOverlay = new DebugOverlay(this, this.world);
  }

  update(_time: number, delta: number): void {
    if (gameState.gameOver) return;
    if (gameState.levelUpPending) {
      this.hud.update();
      this.debugOverlay.update();
      return;
    }

    const dt = delta / 1000;
    gameState.delta = dt;
    gameState.elapsed += dt;

    const playerDying = Health.current[gameState.playerEid] <= 0;

    // Read input (blocked while player is dying)
    if (!playerDying) this.readInput();

    // Run ECS systems
    movementSystem(this.world);
    animationSystem(this.world);
    if (!playerDying) weaponSystem(this.world);
    if (!playerDying) waveSpawnSystem(this.world);
    collisionSystem(this.world);
    experienceSystem();
    cleanupSystem(this.world);

    // Render
    this.spriteRenderer.sync();

    // Camera follow player
    const px = Position.x[gameState.playerEid];
    const py = Position.y[gameState.playerEid];
    this.cameras.main.centerOn(px, py);

    // HUD
    this.hud.update();

    // Debug
    this.debugOverlay.update();

    // Check win condition (survived required time)
    if (!gameState.levelWon && gameState.elapsed >= this.surviveTime) {
      gameState.levelWon = true;
      completeLevel(gameState.currentLevelId);
      gameState.gameOver = true;
      this.spriteRenderer.destroy();
      this.scene.start('GameOverScene', {
        kills: gameState.kills,
        time: gameState.elapsed,
        level: gameState.level,
        levelId: gameState.currentLevelId,
        won: true,
      });
      return;
    }

    // Check death — start timer on first frame HP hits 0
    if (Health.current[gameState.playerEid] <= 0) {
      if (this.playerDeathTimer < 0) {
        // First frame: freeze input + enemies, start countdown
        this.playerDeathTimer = this.PLAYER_DEATH_DELAY;
        gameState.input.x = 0;
        gameState.input.y = 0;
      } else {
        this.playerDeathTimer -= dt;
      }

      if (this.playerDeathTimer <= 0) {
        gameState.gameOver = true;
        this.spriteRenderer.destroy();
        this.scene.start('GameOverScene', {
          kills: gameState.kills,
          time: gameState.elapsed,
          level: gameState.level,
          levelId: gameState.currentLevelId,
          won: false,
        });
      }
    }
  }

  private readInput(): void {
    let mx = 0;
    let my = 0;

    if (this.keys) {
      if (this.keys.A.isDown || this.keys.LEFT.isDown) mx -= 1;
      if (this.keys.D.isDown || this.keys.RIGHT.isDown) mx += 1;
      if (this.keys.W.isDown || this.keys.UP.isDown) my -= 1;
      if (this.keys.S.isDown || this.keys.DOWN.isDown) my += 1;
    }

    gameState.input.x = mx;
    gameState.input.y = my;
  }

  private drawFallbackGrid(): void {
    const gridG = this.add.graphics().setDepth(-9);
    gridG.lineStyle(1, 0x1a1a2e, 0.5);
    for (let x = 0; x <= this.worldSize; x += 200) {
      gridG.lineBetween(x, 0, x, this.worldSize);
    }
    for (let y = 0; y <= this.worldSize; y += 200) {
      gridG.lineBetween(0, y, this.worldSize, y);
    }
  }

  private async loadTileMap(mapFile: string): Promise<void> {
    try {
      const res = await fetch(`/maps/${encodeURIComponent(mapFile)}`);
      if (!res.ok) { this.drawFallbackGrid(); return; }
      const mapData = await res.json();
      this.renderTileMap(mapData);
    } catch {
      this.drawFallbackGrid();
    }
  }

  private renderTileMap(mapData: { width: number; height: number; tileSize?: number; layers: (number | number[])[][]; tilesets: string[]; collisions?: Record<string, string[]> }): void {
    const mapW = mapData.width;
    const mapH = mapData.height;
    const tileSize = mapData.tileSize || MAP_TILE_SIZE;

    // Scale tiles so map width fills worldSize
    const scale = this.worldSize / (mapW * tileSize);
    const renderSize = tileSize * scale;
    const mapPixelH = mapH * renderSize;
    const offsetX = 0;
    const offsetY = (this.worldSize - mapPixelH) / 2;

    // Load per-cell collision data into gameState
    gameState.mapCollisionW = mapW;
    gameState.mapCollisionH = mapH;
    gameState.mapTileWorldSize = renderSize;
    gameState.mapOffsetX = offsetX;
    gameState.mapOffsetY = offsetY;
    const collGrid: (Set<string> | null)[] = new Array(mapW * mapH).fill(null);
    if (mapData.collisions) {
      for (const [k, tags] of Object.entries(mapData.collisions)) {
        if (k.includes(',')) {
          const [cx, cy] = k.split(',').map(Number);
          if (cx >= 0 && cx < mapW && cy >= 0 && cy < mapH) {
            collGrid[cy * mapW + cx] = new Set(tags);
          }
        }
      }
    }
    gameState.mapCollision = collGrid;

    // Compute column count per tileset (from source image width)
    const tilesetCols: number[] = [];
    for (let i = 0; i < mapData.tilesets.length; i++) {
      const key = `tileset_${i}`;
      if (this.textures.exists(key)) {
        const tex = this.textures.get(key);
        const src = tex.source[0];
        tilesetCols[i] = Math.max(1, Math.floor(src.width / tileSize));
      } else {
        tilesetCols[i] = 1;
      }
    }

    // Draw each layer
    for (let li = 0; li < mapData.layers.length; li++) {
      const layer = mapData.layers[li];
      for (let y = 0; y < mapH; y++) {
        for (let x = 0; x < mapW; x++) {
          const cell = layer[y * mapW + x];
          if (cell === 0 || !cell) continue;
          const [tsIdx, tx, ty] = cell as number[];
          const key = `tileset_${tsIdx}`;
          if (!this.textures.exists(key)) continue;
          const cols = tilesetCols[tsIdx] || 1;
          const frameIdx = ty * cols + tx;
          const px = offsetX + x * renderSize + renderSize / 2;
          const py = offsetY + y * renderSize + renderSize / 2;
          // Graceful frame fallback: if the frame doesn't exist in the texture
          // (e.g. a 16×16 fallback tile), use undefined → Phaser shows the whole texture (__BASE)
          const texObj = this.textures.get(key);
          const texFrames = texObj.frames as Record<string | number, unknown>;
          const safeFrame = texFrames[frameIdx] ? frameIdx : undefined;
          const sprite = this.add.sprite(px, py, key, safeFrame);
          sprite.setScale(scale).setDepth(-9 + li);
        }
      }
    }
  }
}
