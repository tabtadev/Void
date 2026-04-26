import * as Phaser from 'phaser';
import { setSkinConfig, skin } from '../config/skins';
import { setLevelDefs } from '../config/levels';
import { setBlueprintRegistry, getAllBlueprints, DEFAULT_BLUEPRINTS, type EntityBlueprint } from '../config/entities';

const IDLE_FRAMES = 8;
const RUN_FRAMES = 10;
const BAT_FLY_FRAMES = 7;

/** Tileset images used by the map editor — loaded as spritesheets for in-game rendering */
export const TILESET_PATHS = [
  'Assets/tilesets/plains.png',
  'Assets/tilesets/grass.png',
  'Assets/tilesets/fences.png',
  'Assets/tilesets/walls/walls.png',
  'Assets/tilesets/decor_16x16.png',
  'Assets/tilesets/water-sheet.png',
  'Assets/tilesets/water_decorations.png',
  'Assets/tilesets/water_lillies.png',
  'Assets/tilesets/floors/wooden.png',
  'Assets/tilesets/floors/carpet.png',
  'Assets/tilesets/floors/flooring.png',
  'Assets/tilesets/walls/wooden_door.png',
  'Assets/tilesets/walls/wooden_door_b.png',
];

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload(): void {
    // Load player idle frames
    for (let i = 0; i < IDLE_FRAMES; i++) {
      this.load.image(`player_idle_${i}`, `Assets/Player/idle/player_idle_${i}.png`);
    }
    // Load player run frames
    for (let i = 0; i < RUN_FRAMES; i++) {
      const idx = i.toString().padStart(2, '0');
      this.load.image(`player_run_${idx}`, `Assets/Player/run/player_run_${idx}.png`);
    }
    // Load bat fly frames
    for (let i = 0; i < BAT_FLY_FRAMES; i++) {
      this.load.image(`bat_fly_${i}`, `Assets/Player/Enemy/Bat/fly/bat_fly_${i}.png`);
    }
    // Load skin config
    this.load.json('skin-config', 'skin-config.json');
    // Load level definitions
    this.load.json('levels', 'levels.json');
    // Load entity blueprints — then dynamically load all frames defined in blueprints
    this.load.json('entities', 'entities.json');
    this.load.once('filecomplete-json-entities', (_key: string, _type: string, data: unknown) => {
      const bps = Array.isArray(data) ? (data as EntityBlueprint[]) : [];
      for (const bp of bps) {
        for (const anim of bp.animations ?? []) {
          (anim.frames ?? []).forEach((path, fi) => {
            const texKey = `${anim.key}_${fi}`;
            this.load.image(texKey, path);
          });
        }
      }
      this.load.start(); // flush newly queued frames into the loader
    });
    // Load tileset spritesheets for map rendering
    for (let i = 0; i < TILESET_PATHS.length; i++) {
      this.load.spritesheet(`tileset_${i}`, TILESET_PATHS[i], { frameWidth: 16, frameHeight: 16 });
    }
  }

  create(): void {
    // Apply skin config (may be undefined if JSON failed to load)
    const cfg = this.cache.json.get('skin-config');
    if (cfg) setSkinConfig(cfg);

    // Apply level definitions
    const lvls = this.cache.json.get('levels');
    if (Array.isArray(lvls)) setLevelDefs(lvls);

    // Apply entity blueprints
    const entities = this.cache.json.get('entities');
    if (Array.isArray(entities) && entities.length > 0) {
      setBlueprintRegistry(entities as EntityBlueprint[]);
    } else {
      setBlueprintRegistry(DEFAULT_BLUEPRINTS);
    }

    this.generateFallbackTextures();
    this.generateBlueprintFallbacks();
    this.generateTilesetFallbacks();
    this.generateTextures();
    this.createAnimations();
    this.scene.start('MenuScene');
  }

  /** Generate fallback colored rectangles for ALL sprite frame keys.
   *  Real assets loaded in preload() overwrite these. If assets are missing
   *  (e.g. Assets/ is gitignored), the game still runs with colored shapes. */
  private generateFallbackTextures(): void {
    const g = this.add.graphics();

    // Player idle/run fallback — read color/shape from player blueprint
    const playerBp = getAllBlueprints().find(bp => bp.skin === 'player_idle');
    const playerColor = this.parseColor(playerBp?.fallbackColor, 0x4488ff);
    const playerShape = playerBp?.fallbackShape ?? 'circle';

    for (let i = 0; i < IDLE_FRAMES; i++) {
      const key = `player_idle_${i}`;
      if (!this.textures.exists(key)) {
        this.drawFallback(g, playerColor, playerShape, 32);
        g.generateTexture(key, 32, 32);
        g.clear();
      }
    }
    for (let i = 0; i < RUN_FRAMES; i++) {
      const key = `player_run_${i.toString().padStart(2, '0')}`;
      if (!this.textures.exists(key)) {
        this.drawFallback(g, playerColor, playerShape, 32);
        g.generateTexture(key, 32, 32);
        g.clear();
      }
    }

    // Bat fly fallback — read color/shape from grunt blueprint
    const batBp = getAllBlueprints().find(bp => bp.skin === 'bat_fly');
    const batColor = this.parseColor(batBp?.fallbackColor, 0xaa44ff);
    const batShape = batBp?.fallbackShape ?? 'diamond';

    for (let i = 0; i < BAT_FLY_FRAMES; i++) {
      const key = `bat_fly_${i}`;
      if (!this.textures.exists(key)) {
        this.drawFallback(g, batColor, batShape, 20);
        g.generateTexture(key, 20, 20);
        g.clear();
      }
    }

    g.destroy();
  }

  private generateTextures(): void {
    const g = this.add.graphics();

    // Enemy — red square 20x20 (generic fallback, overridden by bat_fly for kind=1)
    g.fillStyle(0xff4444);
    g.fillRect(0, 0, 20, 20);
    g.generateTexture('enemy', 20, 20);
    g.clear();

    // Projectile — yellow circle 8x8
    g.fillStyle(0xffee44);
    g.fillCircle(4, 4, 4);
    g.generateTexture('projectile', 8, 8);
    g.clear();

    // XP Gem — green square 10x10
    g.fillStyle(0x44ff88);
    g.fillRect(0, 0, 10, 10);
    g.generateTexture('xpgem', 10, 10);
    g.clear();

    g.destroy();
  }

  private createAnimations(): void {
    // Player idle animation
    this.anims.create({
      key: 'player_idle',
      frames: Array.from({ length: IDLE_FRAMES }, (_, i) => ({ key: `player_idle_${i}` })),
      frameRate: skin('player_idle').frameRate,
      repeat: -1,
    });

    // Player run animation
    this.anims.create({
      key: 'player_run',
      frames: Array.from({ length: RUN_FRAMES }, (_, i) => ({
        key: `player_run_${i.toString().padStart(2, '0')}`,
      })),
      frameRate: skin('player_run').frameRate,
      repeat: -1,
    });

    // Bat fly animation
    this.anims.create({
      key: 'bat_fly',
      frames: Array.from({ length: BAT_FLY_FRAMES }, (_, i) => ({ key: `bat_fly_${i}` })),
      frameRate: skin('bat_fly').frameRate,
      repeat: -1,
    });
    // Register animations defined in blueprints (frames-based, new format)
    const registered = new Set<string>();
    for (const bp of getAllBlueprints()) {
      for (const anim of bp.animations ?? []) {
        if (!anim.frames || anim.frames.length === 0) continue;
        if (registered.has(anim.key)) continue;
        registered.add(anim.key);
        const isDie = anim.key === 'die' || anim.key.endsWith('_die');
        this.anims.create({
          key: anim.key,
          frames: anim.frames.map((_p, fi) => ({ key: `${anim.key}_${fi}` })),
          frameRate: anim.frameRate ?? 8,
          repeat: isDie ? 0 : -1, // die animations play once
        });
      }
    }
  }

  /** Generate grey fallback textures for all frame keys from blueprint animations. */
  private generateBlueprintFallbacks(): void {
    const g = this.add.graphics();
    for (const bp of getAllBlueprints()) {
      const color = this.parseColor(bp.fallbackColor, 0x888888);
      const shape = bp.fallbackShape ?? 'rect';
      for (const anim of bp.animations ?? []) {
        (anim.frames ?? []).forEach((_path, fi) => {
          const key = `${anim.key}_${fi}`;
          if (!this.textures.exists(key)) {
            this.drawFallback(g, color, shape, 32);
            g.generateTexture(key, 32, 32);
            g.clear();
          }
        });
      }
    }
    g.destroy();
  }

  /** Generate solid-color fallback textures for missing tilesets.
   *  Each tileset gets a distinct color. Tiles all look the same per tileset
   *  but the map remains navigable.
   *  Uses a single 16×16 tile per tileset — Phaser automatically falls back
   *  to the base frame (__BASE) for any requested frame index that doesn't exist. */
  private generateTilesetFallbacks(): void {
    // One color per tileset path (must match TILESET_PATHS order)
    const TILESET_COLORS = [
      0x6a994e, // plains
      0xa7c957, // grass
      0x8b5e3c, // fences
      0x888888, // walls
      0x6c757d, // decor_16x16
      0x219ebc, // water-sheet
      0x8ecae6, // water_decorations
      0x52b788, // water_lillies
      0xbc6c25, // floors/wooden
      0xae2012, // floors/carpet
      0xadb5bd, // floors/flooring
      0x9c6b3c, // walls/wooden_door
      0x7a4f2d, // walls/wooden_door_b
    ];
    const g = this.add.graphics();
    for (let i = 0; i < TILESET_PATHS.length; i++) {
      const key = `tileset_${i}`;
      if (!this.textures.exists(key)) {
        const color = TILESET_COLORS[i] ?? 0x888888;
        // Draw a 16×16 colored tile with a subtle dark border
        g.fillStyle(color);
        g.fillRect(0, 0, 16, 16);
        g.lineStyle(1, Math.max(0, color - 0x333333), 0.8);
        g.strokeRect(0, 0, 16, 16);
        g.generateTexture(key, 16, 16);
        g.clear();
        // Add frame 0 explicitly so sprite(key, 0) always works
        const tex = this.textures.get(key);
        if (tex && !tex.frames['0']) {
          tex.add(0, 0, 0, 0, 16, 16);
        }
      }
    }
    g.destroy();
  }

  /** Parse a hex color string ("#rrggbb") to a Phaser color integer. */
  private parseColor(hex: string | undefined, fallback: number): number {
    if (!hex) return fallback;
    const n = parseInt(hex.replace('#', ''), 16);
    return isNaN(n) ? fallback : n;
  }

  /** Draw a fallback shape (rect / circle / diamond) into a Graphics object at origin (0,0). */
  private drawFallback(g: Phaser.GameObjects.Graphics, color: number, shape: string, size: number): void {
    g.fillStyle(color);
    if (shape === 'circle') {
      g.fillCircle(size / 2, size / 2, size / 2);
    } else if (shape === 'diamond') {
      // Two triangles forming a diamond / rhombus
      g.fillTriangle(size / 2, 0, size, size / 2, size / 2, size);
      g.fillTriangle(size / 2, 0, 0,    size / 2, size / 2, size);
    } else {
      g.fillRect(0, 0, size, size);
    }
  }
}
