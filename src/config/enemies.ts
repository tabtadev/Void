export interface EnemyDef {
  name: string;
  health: number;
  speed: number;
  contactDamage: number;
  xpReward: number;
  size: number;
}

export const ENEMIES: Record<string, EnemyDef> = {
  grunt: {
    name: 'Grunt',
    health: 20,
    speed: 70,
    contactDamage: 5,
    xpReward: 5,
    size: 20,
  },
  runner: {
    name: 'Runner',
    health: 10,
    speed: 130,
    contactDamage: 3,
    xpReward: 3,
    size: 16,
  },
};
