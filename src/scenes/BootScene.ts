import Phaser from 'phaser';
import { TILESET_PATH, SOUNDS, UI_SHEET_PATH, UI_FRAMES } from '../assets-map';
import { textStyle, setupCamera, loadMute } from '../ui';

const COLORS: Record<string, string> = {
  o: '#1a1020',
  w: '#ece4cc',
  s: '#a89c80',
  k: '#140c18',
  r: '#ff3a3a',
  y: '#fee761',
  Y: '#c9922a',
  p: '#8a2fb0',
  P: '#4e1866',
  h: '#e43b44',
  H: '#a22633',
  l: '#ffc0c0',
  e: '#4a2a3a',
  d: '#2a0e18',
  c: '#e8a030',
  b: '#5a2a10',
  m: '#5a6988',
  t: '#733e39',
  f: '#feae34',
  x: '#ffffff',
  v: '#d296ff',
  q: '#ff5ad0',
};

const SKELETON = [
  '................',
  '.....oooooo.....',
  '....owwwwwwo....',
  '...owwwwwwwwo...',
  '...owkkwwkkwo...',
  '...owkrwwrkwo...',
  '...owwwkkwwwo...',
  '....oswwwwso....',
  '....owkwwkwo....',
  '.....oooooo.....',
  '...oowwwwwwoo...',
  '..owwoswwsowwo..',
  '..owoswwwwsowo..',
  '..oo.oswwso.oo..',
  '....owwoowwo....',
  '....ooo..ooo....',
];

const BOSS = [
  '....y..yy..y....',
  '...oyooyyooyo...',
  '...oyyyrryyyo...',
  '...oYYYYYYYYo...',
  '...owwwwwwwwo...',
  '..powkkwwkkwop..',
  '..powkrwwrkwop..',
  '.ppowwwkkwwwopp.',
  '.ppposwwwwsoppp.',
  '.pppowkwwkwoppp.',
  '.ppPooooooooPpp.',
  'ppPowoswwsowoPpp',
  'ppPPoswwwwsoPPpp',
  'pPPPPoyyyyoPPPPp',
  'pPPPPowoowoPPPPp',
  '.pPPPoo..ooPPPp.',
];

const CROWN = ['.y..yy..y.', 'oyooyyooyo', 'oyyyrryyyo', 'oYYYYYYYYo'];

const SKULL = ['..oooo..', '.owwwwo.', 'owwwwwwo', 'owrwwrwo', 'owwwwwwo', '.owkkwo.', '..owwo..', '...oo...'];

const HEART = ['.dd...dd.', 'dhhd.dhhd', 'dhlhdhhhd', 'dhhhhhhHd', '.dhhhhHd.', '..dhhHd..', '...dHd...', '....d....'];
const HEART_HALF = ['.dd...dd.', 'dhhd.deed', 'dhlhdeeed', 'dhhhheeed', '.dhhheed.', '..dheed..', '...ded...', '....d....'];
const HEART_EMPTY = ['.dd...dd.', 'deed.deed', 'deeedeeed', 'deeeeeeed', '.deeeeed.', '..deeed..', '...ded...', '....d....'];

const COIN = ['..bbbb..', '.byyyyb.', 'byxyyycb', 'byyccycb', 'byyccycb', 'byyyyccb', '.bccccb.', '..bbbb..'];

const TORCH = ['......', '.yyyy.', '.fyyf.', '..ff..', '.mmmm.', '..tt..', '..tt..', '..tt..', '..tt..', '..tt..'];

const BOLT = ['..vv..', '.vxxv.', 'vxxxxv', 'vxxxxv', '.vxxv.', '..vv..'];
const ORB = ['..qq..', '.qxxq.', 'qxxxxq', 'qxxxxq', '.qxxq.', '..qq..'];

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload(): void {
    setupCamera(this);
    this.add.text(160, 90, 'Ładowanie...', textStyle(10, '#ffd27f')).setOrigin(0.5);

    this.load.spritesheet('tiles', TILESET_PATH, { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('ui', UI_SHEET_PATH, { frameWidth: 16, frameHeight: 16 });

    const names = Object.keys(SOUNDS);
    for (let i = 0; i < names.length; i++) {
      this.load.audio(names[i], SOUNDS[names[i]]);
    }
  }

  create(): void {
    const ui = this.textures.get('ui');
    ui.add('btn', 0, UI_FRAMES.button.col * 16, UI_FRAMES.button.row * 16 + 2, 16, 12);
    ui.add('btn-hover', 0, UI_FRAMES.buttonHover.col * 16, UI_FRAMES.buttonHover.row * 16 + 2, 16, 12);

    this.makePixelTexture('skeleton', SKELETON);
    this.makePixelTexture('boss', BOSS);
    this.makePixelTexture('crown', CROWN);
    this.makePixelTexture('skull', SKULL);
    this.makePixelTexture('heart', HEART);
    this.makePixelTexture('heart-half', HEART_HALF);
    this.makePixelTexture('heart-empty', HEART_EMPTY);
    this.makePixelTexture('coin', COIN);
    this.makePixelTexture('torch', TORCH);
    this.makePixelTexture('bolt', BOLT);
    this.makePixelTexture('orb', ORB);
    this.makeSpikes('spikes0', 0);
    this.makeSpikes('spikes1', 2);
    this.makeSpikes('spikes2', 6);

    loadMute(this);
    this.scene.start('MenuScene');
  }

  makePixelTexture(key: string, rows: string[]): void {
    const texture = this.textures.createCanvas(key, rows[0].length, rows.length)!;
    const ctx = texture.getContext();
    for (let y = 0; y < rows.length; y++) {
      for (let x = 0; x < rows[y].length; x++) {
        const letter = rows[y][x];
        if (letter === '.') {
          continue;
        }
        ctx.fillStyle = COLORS[letter];
        ctx.fillRect(x, y, 1, 1);
      }
    }
    texture.refresh();
  }

  makeSpikes(key: string, spikeHeight: number): void {
    const texture = this.textures.createCanvas(key, 16, 16)!;
    const ctx = texture.getContext();
    ctx.fillStyle = '#2a2438';
    ctx.fillRect(1, 1, 14, 14);
    ctx.fillStyle = '#4a4458';
    ctx.fillRect(2, 2, 12, 12);

    const holes = [
      [4, 4],
      [10, 4],
      [4, 10],
      [10, 10],
    ];
    for (let i = 0; i < holes.length; i++) {
      const x = holes[i][0];
      const y = holes[i][1];
      ctx.fillStyle = '#120c18';
      ctx.fillRect(x - 1, y, 3, 2);
      if (spikeHeight > 0) {
        ctx.fillStyle = '#dfe6f0';
        ctx.fillRect(x, y + 1 - spikeHeight, 1, spikeHeight);
      }
    }
    texture.refresh();
  }
}
