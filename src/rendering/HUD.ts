import * as Phaser from 'phaser';
import { gameState } from '../ecs/state';
import { Health } from '../ecs/components';
import { getRandomUpgrades, type UpgradeOption } from '../ecs/systems/ExperienceSystem';

const BAR_WIDTH = 200;
const BAR_HEIGHT = 16;

export class HUD {
  private scene: Phaser.Scene;
  private hpBarBg!: Phaser.GameObjects.Rectangle;
  private hpBarFill!: Phaser.GameObjects.Rectangle;
  private xpBarBg!: Phaser.GameObjects.Rectangle;
  private xpBarFill!: Phaser.GameObjects.Rectangle;
  private timerText!: Phaser.GameObjects.Text;
  private killText!: Phaser.GameObjects.Text;
  private levelText!: Phaser.GameObjects.Text;
  private upgradeElements: Phaser.GameObjects.GameObject[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.createBars();
    this.createTexts();
  }

  private createBars(): void {
    const y = 20;

    // HP bar
    this.hpBarBg = this.scene.add.rectangle(120, y, BAR_WIDTH, BAR_HEIGHT, 0x333333)
      .setScrollFactor(0).setDepth(100).setOrigin(0, 0.5);
    this.hpBarFill = this.scene.add.rectangle(120, y, BAR_WIDTH, BAR_HEIGHT, 0xff4444)
      .setScrollFactor(0).setDepth(101).setOrigin(0, 0.5);

    // XP bar (bottom of screen)
    const xpY = this.scene.scale.height - 12;
    this.xpBarBg = this.scene.add.rectangle(0, xpY, this.scene.scale.width, 8, 0x333333)
      .setScrollFactor(0).setDepth(100).setOrigin(0, 0.5);
    this.xpBarFill = this.scene.add.rectangle(0, xpY, 0, 8, 0x44ff44)
      .setScrollFactor(0).setDepth(101).setOrigin(0, 0.5);
  }

  private createTexts(): void {
    const style: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#ffffff',
    };

    this.scene.add.text(10, 12, 'HP', style).setScrollFactor(0).setDepth(102);
    this.timerText = this.scene.add.text(10, 40, '00:00', style).setScrollFactor(0).setDepth(102);
    this.killText = this.scene.add.text(10, 60, 'Kills: 0', style).setScrollFactor(0).setDepth(102);
    this.levelText = this.scene.add.text(10, 80, 'Lv 1', style).setScrollFactor(0).setDepth(102);
  }

  update(): void {
    const eid = gameState.playerEid;
    if (eid < 0) return;

    // HP bar
    const hpRatio = Math.max(0, Health.current[eid] / Health.max[eid]);
    this.hpBarFill.width = BAR_WIDTH * hpRatio;

    // XP bar
    const xpRatio = gameState.xpToNext > 0 ? gameState.xp / gameState.xpToNext : 0;
    this.xpBarFill.width = this.scene.scale.width * xpRatio;

    // Timer
    const totalSec = Math.floor(gameState.elapsed);
    const min = Math.floor(totalSec / 60).toString().padStart(2, '0');
    const sec = (totalSec % 60).toString().padStart(2, '0');
    this.timerText.setText(`${min}:${sec}`);

    // Kills
    this.killText.setText(`Kills: ${gameState.kills}`);
    this.levelText.setText(`Lv ${gameState.level}`);

    // Level up overlay
    if (gameState.levelUpPending && this.upgradeElements.length === 0) {
      this.showUpgradeMenu();
    }
  }

  private clearUpgradeMenu(): void {
    for (const el of this.upgradeElements) {
      el.destroy();
    }
    this.upgradeElements = [];
  }

  private showUpgradeMenu(): void {
    const w = this.scene.scale.width;
    const h = this.scene.scale.height;
    const options = getRandomUpgrades(3);
    const els = this.upgradeElements;

    // Dark overlay
    const overlay = this.scene.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0.7)
      .setScrollFactor(0).setDepth(200);
    els.push(overlay);

    // Title
    const title = this.scene.add.text(w / 2, h * 0.2, 'LEVEL UP!', {
      fontFamily: 'monospace', fontSize: '32px', color: '#ffff00',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(201);
    els.push(title);

    // Option cards
    options.forEach((opt, i) => {
      const cardX = w / 2 - 180 + i * 180;
      const cardY = h * 0.5;

      const card = this.scene.add.rectangle(cardX, cardY, 160, 120, 0x222244)
        .setStrokeStyle(2, 0x6666ff)
        .setScrollFactor(0).setDepth(202)
        .setInteractive({ useHandCursor: true });
      const nameText = this.scene.add.text(cardX, cardY - 25, opt.name, {
        fontFamily: 'monospace', fontSize: '16px', color: '#ffffff',
      }).setOrigin(0.5).setScrollFactor(0).setDepth(203);
      const descText = this.scene.add.text(cardX, cardY + 15, opt.description, {
        fontFamily: 'monospace', fontSize: '12px', color: '#aaaaaa',
      }).setOrigin(0.5).setScrollFactor(0).setDepth(203);

      els.push(card, nameText, descText);

      card.on('pointerdown', () => {
        opt.apply();
        gameState.levelUpPending = false;
        this.clearUpgradeMenu();
      });

      card.on('pointerover', () => card.setFillStyle(0x333366));
      card.on('pointerout', () => card.setFillStyle(0x222244));
    });
  }
}
