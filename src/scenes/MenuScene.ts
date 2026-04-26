import * as Phaser from 'phaser';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    this.add.text(w / 2, h * 0.3, 'VOID', {
      fontFamily: 'monospace',
      fontSize: '64px',
      color: '#4488ff',
    }).setOrigin(0.5);

    this.add.text(w / 2, h * 0.45, 'Survive the void.', {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#888888',
    }).setOrigin(0.5);

    const playBtn = this.add.text(w / 2, h * 0.65, '[ PLAY ]', {
      fontFamily: 'monospace',
      fontSize: '28px',
      color: '#ffffff',
      backgroundColor: '#222244',
      padding: { x: 24, y: 12 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    playBtn.on('pointerover', () => playBtn.setColor('#ffff00'));
    playBtn.on('pointerout', () => playBtn.setColor('#ffffff'));
    playBtn.on('pointerdown', () => {
      this.scene.start('LevelSelectScene');
    });
  }
}
