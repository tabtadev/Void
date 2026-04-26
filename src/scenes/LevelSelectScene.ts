import * as Phaser from 'phaser';
import { getLevels, isUnlocked, type LevelDef } from '../config/levels';

export class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super('LevelSelectScene');
  }

  create(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const levels = getLevels();

    // Title
    this.add.text(w / 2, 40, 'CHOISIR UN NIVEAU', {
      fontFamily: 'monospace', fontSize: '24px', color: '#44ccff',
    }).setOrigin(0.5);

    // Grid of level cards
    const cols = Math.min(3, levels.length);
    const cardW = 240;
    const cardH = 140;
    const gap = 20;
    const totalW = cols * cardW + (cols - 1) * gap;
    const startX = (w - totalW) / 2;
    const startY = 90;

    levels.forEach((lvl, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = startX + col * (cardW + gap) + cardW / 2;
      const cy = startY + row * (cardH + gap) + cardH / 2;
      const unlocked = isUnlocked(lvl.id);

      this.createLevelCard(cx, cy, cardW, cardH, lvl, unlocked);
    });

    // Back button
    const backBtn = this.add.text(w / 2, h - 40, '[ RETOUR ]', {
      fontFamily: 'monospace', fontSize: '16px', color: '#888888',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    backBtn.on('pointerover', () => backBtn.setColor('#ffffff'));
    backBtn.on('pointerout', () => backBtn.setColor('#888888'));
    backBtn.on('pointerdown', () => this.scene.start('MenuScene'));
  }

  private createLevelCard(
    cx: number, cy: number, w: number, h: number,
    lvl: LevelDef, unlocked: boolean,
  ): void {
    const alpha = unlocked ? 1 : 0.35;

    // Background
    const bg = this.add.rectangle(cx, cy, w, h, unlocked ? 0x1a1a2e : 0x111122)
      .setStrokeStyle(2, unlocked ? 0x44ccff : 0x333355)
      .setAlpha(alpha);

    // Level number
    this.add.text(cx - w / 2 + 14, cy - h / 2 + 10, `#${lvl.id}`, {
      fontFamily: 'monospace', fontSize: '20px', color: '#44ccff',
    }).setAlpha(alpha);

    // Difficulty stars
    const diffColors = ['#22cc66', '#ffaa33', '#ff4466'];
    const diffColor = diffColors[Math.min(lvl.difficulty - 1, 2)] ?? '#888';
    const stars = '★'.repeat(Math.min(lvl.difficulty, 5));
    this.add.text(cx + w / 2 - 14, cy - h / 2 + 12, stars, {
      fontFamily: 'monospace', fontSize: '12px', color: diffColor,
    }).setOrigin(1, 0).setAlpha(alpha);

    // Name
    this.add.text(cx, cy - 10, lvl.name, {
      fontFamily: 'monospace', fontSize: '16px', color: '#ffffff',
    }).setOrigin(0.5).setAlpha(alpha);

    // Description
    this.add.text(cx, cy + 12, lvl.description, {
      fontFamily: 'monospace', fontSize: '10px', color: '#888888',
      wordWrap: { width: w - 20 },
    }).setOrigin(0.5, 0).setAlpha(alpha);

    // Survive time
    const min = Math.floor(lvl.surviveTime / 60);
    const sec = lvl.surviveTime % 60;
    const timeStr = `Survivre ${min}:${sec.toString().padStart(2, '0')}`;
    this.add.text(cx, cy + h / 2 - 14, timeStr, {
      fontFamily: 'monospace', fontSize: '9px', color: '#666666',
    }).setOrigin(0.5).setAlpha(alpha);

    // Lock icon
    if (!unlocked) {
      this.add.text(cx, cy - 20, '🔒', {
        fontSize: '28px',
      }).setOrigin(0.5).setDepth(10);
    }

    // Interactive if unlocked
    if (unlocked) {
      bg.setInteractive({ useHandCursor: true });
      bg.on('pointerover', () => bg.setStrokeStyle(2, 0xffff00));
      bg.on('pointerout', () => bg.setStrokeStyle(2, 0x44ccff));
      bg.on('pointerdown', () => {
        this.scene.start('GameScene', { levelId: lvl.id });
      });
    }
  }
}
