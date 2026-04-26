import { gameState } from '../state';
import { Health } from '../components';

const XP_SCALE = 15; // XP needed increases by this per level

export function experienceSystem(): void {
  if (gameState.levelUpPending) return;

  while (gameState.xp >= gameState.xpToNext) {
    gameState.xp -= gameState.xpToNext;
    gameState.level++;
    gameState.xpToNext = gameState.level * XP_SCALE + 20;
    gameState.levelUpPending = true;
    break; // handle one level at a time
  }
}

export interface UpgradeOption {
  name: string;
  description: string;
  apply: () => void;
}

export function getRandomUpgrades(count: number): UpgradeOption[] {
  const pool: UpgradeOption[] = [
    {
      name: 'Damage+',
      description: '+15% damage',
      apply: () => { gameState.damageMultiplier *= 1.15; },
    },
    {
      name: 'Speed+',
      description: '+12% move speed',
      apply: () => { gameState.speedMultiplier *= 1.12; },
    },
    {
      name: 'Firerate+',
      description: '-12% cooldown',
      apply: () => { gameState.cooldownMultiplier *= 0.88; },
    },
    {
      name: 'Max HP+',
      description: '+15 max HP',
      apply: () => {
        const eid = gameState.playerEid;
        Health.max[eid] += 15;
        Health.current[eid] = Math.min(Health.current[eid] + 15, Health.max[eid]);
      },
    },
    {
      name: 'Projectile+',
      description: '+1 projectile per burst',
      apply: () => { gameState.projectileCountBonus += 1; },
    },
    {
      name: 'Magnet+',
      description: '+25% pickup range',
      apply: () => { gameState.pickupRadius *= 1.25; },
    },
  ];

  // Shuffle and pick
  const shuffled = pool.sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}
