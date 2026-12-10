import Phaser from 'phaser';
import { CLASSES, UPGRADES } from './config';
import type { RunState } from './RunState';

export function addMaxHeart(run: RunState): void {
  run.maxHp = run.maxHp + UPGRADES.maxHpStep;
  run.hp = run.hp + UPGRADES.maxHpStep;
}

export function applyRandomUpgrade(run: RunState): string {
  const hero = CLASSES[run.classId];

  const possible: string[] = ['heart'];
  if (run.attackCooldown > UPGRADES.minCooldown) possible.push('attack');
  if (run.speed < UPGRADES.maxSpeed) possible.push('speed');
  if (run.attackRange < UPGRADES.maxRange) possible.push('range');
  if (run.damage < hero.damage + 2) possible.push('damage');

  const choice = Phaser.Utils.Array.GetRandom(possible);

  if (choice === 'attack') {
    run.attackCooldown = Math.round(run.attackCooldown * UPGRADES.cooldownFactor);
    if (run.attackCooldown < UPGRADES.minCooldown) run.attackCooldown = UPGRADES.minCooldown;
    return 'Szybszy atak';
  }
  if (choice === 'speed') {
    run.speed = run.speed + UPGRADES.speedStep;
    if (run.speed > UPGRADES.maxSpeed) run.speed = UPGRADES.maxSpeed;
    return 'Szybszy ruch';
  }
  if (choice === 'range') {
    run.attackRange = run.attackRange + UPGRADES.rangeStep;
    if (run.attackRange > UPGRADES.maxRange) run.attackRange = UPGRADES.maxRange;
    return hero.rangeUpgrade;
  }
  if (choice === 'damage') {
    run.damage = run.damage + 1;
    return 'Silniejszy cios';
  }
  addMaxHeart(run);
  return '+1 max ♥';
}
