export interface WaveDef {
  startTime: number;
  enemyType: string;
  spawnRate: number;
  maxOnScreen: number;
}

export const WAVES: WaveDef[] = [
  { startTime: 0, enemyType: 'grunt', spawnRate: 0.5, maxOnScreen: 30 },
  { startTime: 30, enemyType: 'grunt', spawnRate: 1.0, maxOnScreen: 60 },
  { startTime: 60, enemyType: 'runner', spawnRate: 0.5, maxOnScreen: 40 },
  { startTime: 90, enemyType: 'grunt', spawnRate: 2.0, maxOnScreen: 100 },
  { startTime: 120, enemyType: 'runner', spawnRate: 1.5, maxOnScreen: 80 },
  { startTime: 180, enemyType: 'grunt', spawnRate: 3.0, maxOnScreen: 150 },
  { startTime: 240, enemyType: 'runner', spawnRate: 2.5, maxOnScreen: 120 },
];
