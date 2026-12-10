import { COIN_VALUE, RECORD_KEY, UNLOCK_KEY, CLASSES, CLASS_ORDER, type ClassId } from './config';

export interface RunState {
  classId: ClassId;
  floor: number;
  hp: number;
  maxHp: number;
  speed: number;
  attackCooldown: number;
  attackRange: number;
  damage: number;
  coins: number;
  gold: number;
  kills: number;
  killScore: number;
  timeMs: number;
}

export function newRun(classId: ClassId): RunState {
  const hero = CLASSES[classId];
  return {
    classId: classId,
    floor: 1,
    hp: hero.maxHp,
    maxHp: hero.maxHp,
    speed: hero.speed,
    attackCooldown: hero.attackCooldown,
    attackRange: hero.attackRange,
    damage: hero.damage,
    coins: 0,
    gold: 0,
    kills: 0,
    killScore: 0,
    timeMs: 0,
  };
}

export function scoreOf(run: RunState): number {
  return run.coins * COIN_VALUE + run.killScore;
}

export function getRecord(): number {
  const saved = localStorage.getItem(RECORD_KEY);
  if (saved === null) {
    return 0;
  }
  return Number(saved);
}

export function saveRecord(score: number): boolean {
  if (score <= getRecord()) {
    return false;
  }
  localStorage.setItem(RECORD_KEY, String(score));
  return true;
}

function unlockedCount(): number {
  const saved = localStorage.getItem(UNLOCK_KEY);
  if (saved === null) {
    return 1;
  }
  return Number(saved);
}

export function isUnlocked(classId: ClassId): boolean {
  return CLASS_ORDER.indexOf(classId) < unlockedCount();
}

export function unlockNextClass(winner: ClassId): ClassId | null {
  const nextIndex = CLASS_ORDER.indexOf(winner) + 1;
  if (nextIndex >= CLASS_ORDER.length) {
    return null;
  }
  const next = CLASS_ORDER[nextIndex];
  if (isUnlocked(next)) {
    return null;
  }
  localStorage.setItem(UNLOCK_KEY, String(nextIndex + 1));
  return next;
}

export function formatTime(ms: number): string {
  const allSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(allSeconds / 60);
  const seconds = allSeconds % 60;
  let text = '';
  if (minutes < 10) text += '0';
  text += minutes + ':';
  if (seconds < 10) text += '0';
  text += seconds;
  return text;
}
