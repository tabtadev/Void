import * as Phaser from 'phaser';

interface GameOverData {
  kills: number;
  time: number;
  level: number;
  levelId: number;
  won: boolean;
}

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOverScene');
  }

  create(data: GameOverData): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const won = data.won ?? false;

    const totalSec = Math.floor(data.time ?? 0);
    const min = Math.floor(totalSec / 60).toString().padStart(2, '0');
    const sec = (totalSec % 60).toString().padStart(2, '0');

    // Title
    this.add.text(w / 2, h * 0.15, won ? 'VICTOIRE !' : 'GAME OVER', {
      fontFamily: 'monospace',
      fontSize: '48px',
      color: won ? '#22cc66' : '#ff4444',
    }).setOrigin(0.5);

    if (won) {
      this.add.text(w / 2, h * 0.28, 'Niveau suivant debloque !', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#44ccff',
      }).setOrigin(0.5);
    }

    const stats = [
      `Temps: ${min}:${sec}`,
      `Kills: ${data.kills ?? 0}`,
      `Niveau: ${data.level ?? 1}`,
    ];

    this.add.text(w / 2, h * 0.45, stats.join('\n'), {
      fontFamily: 'monospace',
      fontSize: '20px',
      color: '#cccccc',
      align: 'center',
      lineSpacing: 10,
    }).setOrigin(0.5);

    // Retry same level
    const retryBtn = this.add.text(w / 2, h * 0.65, '[ REJOUER ]', {
      fontFamily: 'monospace',
      fontSize: '28px',
      color: '#ffffff',
      backgroundColor: '#222244',
      padding: { x: 24, y: 12 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    retryBtn.on('pointerover', () => retryBtn.setColor('#ffff00'));
    retryBtn.on('pointerout', () => retryBtn.setColor('#ffffff'));
    retryBtn.on('pointerdown', () => {
      this.scene.start('GameScene', { levelId: data.levelId ?? 1 });
    });

    // Back to level select
    const levelsBtn = this.add.text(w / 2, h * 0.78, '[ NIVEAUX ]', {
      fontFamily: 'monospace',
      fontSize: '20px',
      color: '#44ccff',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    levelsBtn.on('pointerover', () => levelsBtn.setColor('#ffffff'));
    levelsBtn.on('pointerout', () => levelsBtn.setColor('#44ccff'));
    levelsBtn.on('pointerdown', () => {
      this.scene.start('LevelSelectScene');
    });

    // Menu
    const menuBtn = this.add.text(w / 2, h * 0.88, '[ MENU ]', {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#888888',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    menuBtn.on('pointerover', () => menuBtn.setColor('#ffffff'));
    menuBtn.on('pointerout', () => menuBtn.setColor('#888888'));
    menuBtn.on('pointerdown', () => {
      this.scene.start('MenuScene');
    });
  }
}
