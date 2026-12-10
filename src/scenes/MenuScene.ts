import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, TILE, BOSS, QUEEN } from '../config';
import { FRAMES } from '../assets-map';
import { getRecord } from '../RunState';
import { textStyle, makePanel, setupCamera, Button, MenuNav, toggleMute, soundLabel, goToScene } from '../ui';

const HOW_TO_PLAY = [
  'WASD / strzałki – ruch     Shift / prawy klik – zryw',
  'Lewy klik (przytrzymaj = seria) – atak w stronę myszki',
  'Spacja – atak w kierunku ruchu (Mag celuje myszką)',
  'E – skrzynia / zakupy     Esc – pauza     M – dźwięk',
  'Pokonaj wrogów, by otworzyć drzwi. Skrzynie dają ulepszenia.',
  'Złoto wydasz u kupca na początku pięter. Uważaj na kolce!',
  'Złoci wrogowie to elita. Fioletowe skrzynie są przeklęte (−1 ♥, 2 nagrody).',
  'Pomarańczowy pokój na mapie to wyzwanie: 3 fale i skarb.',
  'Na 3. piętrze czeka ' + QUEEN.name + '. Wygrana odblokowuje kolejnego bohatera.',
  'Zejdź 4 piętra w dół. Ostatni boss: ' + BOSS.name + '!',
];

const ABOUT = [
  'Autor: Tomasz Musioł',
  'Projekt szkolny',
  'Silnik: Phaser 4 + Vite + TypeScript',
  '',
  'Grafika: Kenney – Tiny Dungeon',
  'Interfejs: Kenney – UI Pack (Pixel Adventure)',
  'Dźwięki: Kenney – RPG Audio',
  'www.kenney.nl (licencja CC0)',
];

export class MenuScene extends Phaser.Scene {
  nav!: MenuNav;
  mainButtons: Button[] = [];
  windowObjects: Phaser.GameObjects.GameObject[] = [];
  backButton: Button | null = null;

  constructor() {
    super('MenuScene');
  }

  create(): void {
    setupCamera(this);
    this.windowObjects = [];
    this.backButton = null;
    const centerX = GAME_WIDTH / 2;

    for (let row = 0; row < 12; row++) {
      for (let col = 0; col < 20; col++) {
        const x = col * TILE + TILE / 2;
        const y = row * TILE + TILE / 2;
        const isEdge = row === 0 || col === 0 || row === 11 || col === 19;
        if (isEdge) {
          this.add.image(x, y, 'tiles', FRAMES.wall).setTint(0xb0b0c8);
        } else {
          this.add.image(x, y, 'tiles', FRAMES.floor[0]).setTint(0xc8b0a0);
        }
      }
    }
    this.add.image(40, 26, 'torch');
    this.add.image(GAME_WIDTH - 40, 26, 'torch');
    this.add.image(centerX - 92, 92, 'tiles', FRAMES.knight).setScale(3);
    this.add.image(centerX + 92, 92, 'boss').setScale(3).setFlipX(true);

    this.add.text(centerX, 26, 'OSTATNIA POCHODNIA', textStyle(20, '#feae34')).setOrigin(0.5);
    this.add.text(centerX, 45, 'Zejdź do krypty. Na dnie czeka ' + BOSS.name + '.', textStyle(6, '#e8d0b0')).setOrigin(0.5);

    makePanel(this, centerX, 97, 112, 84, true);
    this.mainButtons = [
      new Button(this, centerX, 70, 'Graj', () => this.startGame()),
      new Button(this, centerX, 88, 'Jak grać', () => this.openWindow('JAK GRAĆ', HOW_TO_PLAY, 6)),
      new Button(this, centerX, 106, 'O grze', () => this.openWindow('O GRZE', ABOUT, 7)),
      new Button(this, centerX, 124, soundLabel(), () => this.toggleSound()),
    ];
    this.nav = new MenuNav(this, this.mainButtons);

    makePanel(this, 46, 164, 76, 18, false);
    this.add.text(46, 164, 'Rekord: ' + getRecord(), textStyle(7, '#fee761')).setOrigin(0.5);
    this.add.text(GAME_WIDTH - 6, 172, '↑↓ wybór · Enter · M dźwięk', textStyle(5, '#a89880')).setOrigin(1, 0.5);

    this.input.keyboard!.on('keydown-M', () => this.toggleSound());
    this.input.keyboard!.on('keydown-ESC', () => this.closeWindow());
    this.cameras.main.fadeIn(300);
  }

  toggleSound(): void {
    toggleMute(this);
    this.mainButtons[3].setText(soundLabel());
  }

  startGame(): void {
    this.nav.enabled = false;
    goToScene(this, 'ClassSelectScene');
  }

  openWindow(title: string, lines: string[], textSize: number): void {
    if (this.backButton !== null) {
      return;
    }
    const centerX = GAME_WIDTH / 2;
    const shade = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.6).setOrigin(0).setInteractive();
    const panel = makePanel(this, centerX, 90, 250, 160, true);
    const heading = this.add.text(centerX, 22, title, textStyle(12, '#fee761')).setOrigin(0.5);
    const text = this.add.text(centerX, 36, lines.join('\n'), textStyle(textSize, '#fff6dc')).setOrigin(0.5, 0).setAlign('center').setLineSpacing(3);
    this.windowObjects = [shade, panel, heading, text];
    this.backButton = new Button(this, centerX, 156, 'Wróć', () => this.closeWindow());
    this.nav.setButtons([this.backButton], 0);
  }

  closeWindow(): void {
    if (this.backButton === null) {
      return;
    }
    for (const object of this.windowObjects) {
      object.destroy();
    }
    this.windowObjects = [];
    this.backButton.destroy();
    this.backButton = null;
    this.nav.setButtons(this.mainButtons, 0);
  }
}
