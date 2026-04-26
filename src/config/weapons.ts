export interface WeaponDef {
  name: string;
  damage: number;
  cooldown: number;
  projectileCount: number;
  projectileSpeed: number;
  projectileLifespan: number;
}

export const WEAPONS: WeaponDef[] = [
  {
    name: 'Void Burst',
    damage: 10,
    cooldown: 1.5,
    projectileCount: 8,
    projectileSpeed: 300,
    projectileLifespan: 0.8,
  },
];
