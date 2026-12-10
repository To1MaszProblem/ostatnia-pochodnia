import tileset from '../public/assets/Tilemap/tilemap_packed.png?inline';
import uiSheet from '../public/ui/Tilesheets/Small tiles/Thick outline/tilemap_packed.png?inline';

import swing from '../public/sounds/knifeSlice.ogg?inline';
import hit from '../public/sounds/chop.ogg?inline';
import enemyDeath from '../public/sounds/dropLeather.ogg?inline';
import coin from '../public/sounds/handleCoins.ogg?inline';
import door from '../public/sounds/doorOpen_1.ogg?inline';
import doorClose from '../public/sounds/doorClose_1.ogg?inline';
import stairs from '../public/sounds/footstep04.ogg?inline';
import hurt from '../public/sounds/cloth1.ogg?inline';
import chest from '../public/sounds/metalLatch.ogg?inline';
import dash from '../public/sounds/clothBelt.ogg?inline';
import shoot from '../public/sounds/drawKnife1.ogg?inline';

export const TILESET_PATH = tileset;

export const FRAMES = {
  floor: [48, 48, 48, 49],
  wall: 40,
  doorClosed: 45,
  doorOpen: 9,
  stairs: 39,
  chestClosed: 89,
  chestOpen: 90,
  knight: 96,
  barbarian: 87,
  mage: 84,
  merchant: 100,
  rat: 123,
  bat: 120,
  slime: 108,
  cultist: 111,
  sword: 104,
  axe: 118,
  staff: 129,
  potionRed: 115,
  potionGreen: 114,
};

export const UI_SHEET_PATH = uiSheet;
export const UI_FRAMES = {
  panelWood: 11,
  panelSlate: 13,
  button: { col: 3, row: 1 },
  buttonHover: { col: 3, row: 0 },
};

export const SOUNDS: Record<string, string> = {
  swing, hit, enemyDeath, coin, door, doorClose, stairs, hurt, chest, dash, shoot,
};
