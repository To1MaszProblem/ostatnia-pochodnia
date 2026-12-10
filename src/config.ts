import { FRAMES } from './assets-map';

export const GAME_WIDTH = 320;
export const GAME_HEIGHT = 180;
export const ZOOM = 4;
export const TILE = 16;
export const ROOM_COLS = 20;
export const ROOM_ROWS = 11;
export const ROOM_W = ROOM_COLS * TILE;
export const ROOM_H = ROOM_ROWS * TILE;
export const FLOORS = 5;
export const MIN_ROOMS = 4;
export const MAX_ROOMS = 6;

export const PLAYER = { invulnTime: 1200, knockback: 90 };
export const DASH = { speed: 250, time: 150, cooldown: 750 };

export type ClassId = 'knight' | 'barbarian' | 'mage';

export interface HeroClass {
  id: ClassId;
  name: string;
  desc: string;
  frame: number;
  weapon: number;
  maxHp: number;
  speed: number;
  attackCooldown: number;
  attackRange: number;
  damage: number;
  ranged: boolean;
  arcWidth: number;
  rangeUpgrade: string;
  unlockHint: string;
  stats: { life: number; power: number; speed: number; reach: number };
}

export const CLASSES: Record<ClassId, HeroClass> = {
  knight: {
    id: 'knight', name: 'Rycerz', desc: 'Zrównoważony wojownik.\nMiecz, tarcza i odwaga.',
    frame: FRAMES.knight, weapon: FRAMES.sword,
    maxHp: 8, speed: 88, attackCooldown: 360, attackRange: 15, damage: 1, ranged: false, arcWidth: 22,
    rangeUpgrade: 'Dłuższy miecz', unlockHint: '', stats: { life: 4, power: 3, speed: 3, reach: 2 },
  },
  barbarian: {
    id: 'barbarian', name: 'Barbarzyńca', desc: 'Wolny, ale wytrzymały.\nTopór tnie szeroko i mocno.',
    frame: FRAMES.barbarian, weapon: FRAMES.axe,
    maxHp: 10, speed: 78, attackCooldown: 560, attackRange: 18, damage: 2, ranged: false, arcWidth: 32,
    rangeUpgrade: 'Dłuższy topór', unlockHint: 'Wygraj Rycerzem', stats: { life: 5, power: 5, speed: 2, reach: 3 },
  },
  mage: {
    id: 'mage', name: 'Mag', desc: 'Strzela czarami z dystansu.\nCelujesz myszką.',
    frame: FRAMES.mage, weapon: FRAMES.staff,
    maxHp: 6, speed: 90, attackCooldown: 400, attackRange: 14, damage: 1, ranged: true, arcWidth: 0,
    rangeUpgrade: 'Dalszy zasięg czarów', unlockHint: 'Wygraj Barbarzyńcą', stats: { life: 3, power: 3, speed: 3, reach: 5 },
  },
};
export const CLASS_ORDER: ClassId[] = ['knight', 'barbarian', 'mage'];

export const BOLT = { speed: 180, baseDistance: 70, distancePerRange: 5 };

export const UPGRADES = { 
  maxHpStep: 2, cooldownFactor: 0.8,
    minCooldown: 150, speedStep: 12,
    maxSpeed: 140, rangeStep: 5,
    maxRange: 34 
};

export const ENEMIES = {
  rat: { hp: 1, speed: 55, damage: 1, score: 5 },
  bat: { hp: 1, speed: 85, damage: 1, score: 8 },
  skeleton: { hp: 3, speed: 26, damage: 1, score: 15 },
  slime: { hp: 2, speed: 95, damage: 1, score: 10 },
  smallSlime: { hp: 1, speed: 110, damage: 1, score: 3 },
  cultist: { hp: 2, speed: 30, damage: 1, score: 20 },
};

export type EnemyType = 'rat' | 'bat' | 'skeleton' | 'slime' | 'cultist';

export const ELITE = { chance: 0.12, fromFloor: 2, hp: 2.5, score: 3 };
export const SHOT = { speed: 70, cultistDelay: 2200 };

export const BOSS = {
  name: 'Spuczny Straszny Szkieleton', hp: 200, damage: 2, walkSpeed: 25, chargeSpeed: 170,
  rageMultiplier: 1.5, score: 200, maxMinions: 3, volley: 8, rageVolley: 12,
};

export const QUEEN = { 
  name: 'Królowa Szlamów', title: 'Strażniczka Trzeciego Piętra',
  floor: 3, hp: 100, hop: 140, score: 100, ring: 6 
};

export const CHALLENGE = { waves: 3, coins: 4 };
export const CURSE = { chance: 0.25, cost: 2 };
export const COMBO = { window: 2500, min: 3, bonus: 2 };

export const FLOOR_SCALING = { 
  hpPerFloor: 0.2, speedPerFloor: 0.05,
  damageEveryFloors: 3, extraEnemiesPerFloor: 0.5
};

export const SPAWN = { minPlayerDistance: 90, delay: 900 };
export const MERCY = { stairsHeal: 2, lowHpRatio: 0.5, roomHeartChance: 0.6 };
export const DROPS = { coinChance: 0.10, heartChance: 0.05 };
export const TRAPS = { fromFloor: 2, perRoom: [2, 4], down: 1600, warn: 450, up: 700 };
export const SHOP = { heal: 3, upgrade: 6, maxHp: 9 };
export const COIN_VALUE = 10;

export const FLOOR_THEMES = [
  { name: 'Zapomniane Piwnice', floorTint: 0xffffff, wallTint: 0xffffff },
  { name: 'Katakumby', floorTint: 0xd8d0e8, wallTint: 0xc8c8e0 },
  { name: 'Zalane Krypty', floorTint: 0xb8e0d0, wallTint: 0xa8d0c8 },
  { name: 'Kuźnia Kości', floorTint: 0xffc0a0, wallTint: 0xe8a8a0 },
  { name: 'Sala Tronowa', floorTint: 0xd8c0ff, wallTint: 0xc0a8e8 },
];

export const RECORD_KEY = 'ostatnia-pochodnia-rekord';
export const MUTE_KEY = 'ostatnia-pochodnia-wycisz';
export const UNLOCK_KEY = 'ostatnia-pochodnia-odblokowane';
export const CLASS_KEY = 'ostatnia-pochodnia-klasa';
export const FONT = '"Trebuchet MS", Verdana, Arial, sans-serif';
