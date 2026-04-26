import { query } from 'bitecs';
import { Position, Enemy } from '../components';
import { gameState } from '../state';
import { WAVES, type WaveDef } from '../../config/waves';
import { createEnemy, type GameWorld } from '../world';
import { randomInRange } from '../../utils/math';
import { getLevel } from '../../config/levels';

const SPAWN_DISTANCE = 600; // spawn outside camera view

// Accumulated fractional spawns per wave
let spawnAccumulators: number[] = new Array(WAVES.length).fill(0);
let activeWaves: WaveDef[] = WAVES;

/** Build waves from level's enemyTypes if available, else fallback to global WAVES */
function buildWavesForLevel(levelId: number): WaveDef[] {
  const levelDef = getLevel(levelId);
  if (!levelDef || !levelDef.enemyTypes || levelDef.enemyTypes.length === 0) {
    return WAVES;
  }

  // Use level-specific wave defs if present
  if (levelDef.waves && levelDef.waves.length > 0) {
    return levelDef.waves;
  }

  // Auto-generate waves from the level's enemyTypes
  const types = levelDef.enemyTypes;
  const generated: WaveDef[] = [];
  const baseMax = 30;
  const rampInterval = 30; // new wave tier every 30s

  // For each enemy type, generate escalating waves
  types.forEach((type, typeIdx) => {
    const startDelay = typeIdx * 30; // stagger each enemy type by 30s
    for (let tier = 0; tier < 4; tier++) {
      generated.push({
        startTime: startDelay + tier * rampInterval,
        enemyType: type,
        spawnRate: 0.5 + tier * 0.5,
        maxOnScreen: baseMax + tier * baseMax,
      });
    }
  });

  // Sort by startTime
  generated.sort((a, b) => a.startTime - b.startTime);
  return generated;
}

export function initWavesForLevel(): void {
  activeWaves = buildWavesForLevel(gameState.currentLevelId);
  spawnAccumulators = new Array(activeWaves.length).fill(0);
}

export function waveSpawnSystem(world: GameWorld): void {
  const dt = gameState.delta;
  const elapsed = gameState.elapsed;
  const px = Position.x[gameState.playerEid];
  const py = Position.y[gameState.playerEid];

  // Count current enemies
  const currentEnemies = query(world, [Position, Enemy]);
  gameState.enemyCount = currentEnemies.length;

  for (let i = 0; i < activeWaves.length; i++) {
    const wave = activeWaves[i];
    if (elapsed < wave.startTime) continue;

    // Check max on screen for this wave
    if (gameState.enemyCount >= wave.maxOnScreen) continue;

    // Accumulate spawn fraction
    spawnAccumulators[i] += wave.spawnRate * dt;

    while (spawnAccumulators[i] >= 1) {
      spawnAccumulators[i] -= 1;

      if (gameState.enemyCount >= wave.maxOnScreen) break;

      // Spawn at random position around player
      const angle = Math.random() * Math.PI * 2;
      const dist = SPAWN_DISTANCE + randomInRange(0, 100);
      const sx = px + Math.cos(angle) * dist;
      const sy = py + Math.sin(angle) * dist;

      createEnemy(world, sx, sy, wave.enemyType);
      gameState.enemyCount++;
    }
  }
}

export function resetWaveAccumulators(): void {
  spawnAccumulators.fill(0);
}
