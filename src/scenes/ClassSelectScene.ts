import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, CLASSES, CLASS_ORDER, CLASS_KEY, type ClassId } from '../config';
import { newRun, isUnlocked } from '../RunState';
import { textStyle, makePanel, setupCamera, Button, goToScene, playSound } from '../ui';
import { UI_FRAMES } from '../assets-map';

export class ClassSelectScene extends Phaser.Scene {
  cards: Phaser.GameObjects.NineSlice[] = [];
  selected = 0;
  message!: Phaser.GameObjects.Text;

  constructor() {
    super('ClassSelectScene');
  }

  create(): void {
    setupCamera(this);
    this.cameras.main.setBackgroundColor('#120c18');
    this.cameras.main.fadeIn(300);
    this.cards = [];

    this.add.text(GAME_WIDTH / 2, 14, 'WYBIERZ BOHATERA', textStyle(14, '#feae34')).setOrigin(0.5);
    for (let i = 0; i < CLASS_ORDER.length; i++) {
      this.makeCard(i, 60 + i * 100, 94);
    }

    let saved = CLASS_ORDER.indexOf(localStorage.getItem(CLASS_KEY) as ClassId);
    if (saved < 0 || !isUnlocked(CLASS_ORDER[saved])) {
      saved = 0;
    }
    this.select(saved);

    new Button(this, 36, GAME_HEIGHT - 10, 'Wróć', () => goToScene(this, 'MenuScene'), 52);
    this.message = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 10, '', textStyle(6, '#ff7070')).setOrigin(0.5);
    this.add.text(GAME_WIDTH - 6, GAME_HEIGHT - 10, '←→ wybór · Enter graj', textStyle(5, '#a89880')).setOrigin(1, 0.5);

    const keyboard = this.input.keyboard!;
    keyboard.on('keydown-LEFT', () => this.moveSelection(-1));
    keyboard.on('keydown-A', () => this.moveSelection(-1));
    keyboard.on('keydown-RIGHT', () => this.moveSelection(1));
    keyboard.on('keydown-D', () => this.moveSelection(1));
    keyboard.on('keydown-ENTER', () => this.start());
    keyboard.on('keydown-SPACE', () => this.start());
    keyboard.on('keydown-ESC', () => goToScene(this, 'MenuScene'));
  }

  makeCard(index: number, x: number, y: number): void {
    const hero = CLASSES[CLASS_ORDER[index]];
    const unlocked = isUnlocked(hero.id);

    const card = makePanel(this, x, y, 94, 122, false);
    card.setInteractive({ useHandCursor: true });
    card.on('pointerover', () => this.select(index));
    card.on('pointerdown', () => {
      this.select(index);
      this.start();
    });
    this.cards.push(card);

    const picture = this.add.image(x, y - 34, 'tiles', hero.frame).setScale(2.5);
    this.add.image(x + 22, y - 34, 'tiles', hero.weapon).setAngle(20);
    this.add.text(x, y - 12, hero.name, textStyle(9, '#fee761')).setOrigin(0.5);

    if (!unlocked) {
      picture.setTint(0x202030);
      this.add.text(x, y + 20, 'Zablokowany\n' + hero.unlockHint, textStyle(6, '#fee761')).setOrigin(0.5).setAlign('center');
      return;
    }

    this.add.text(x, y - 3, hero.desc, textStyle(5, '#fff6dc')).setOrigin(0.5, 0).setAlign('center');
    const names = ['Życie', 'Siła', 'Szybkość', 'Zasięg'];
    const values = [hero.stats.life, hero.stats.power, hero.stats.speed, hero.stats.reach];
    for (let row = 0; row < 4; row++) {
      const rowY = y + 22 + row * 8;
      this.add.text(x - 40, rowY, names[row], textStyle(5, '#c0cbdc')).setOrigin(0, 0.5);
      for (let k = 0; k < 5; k++) {
        let color = 0x2a2f45;
        if (k < values[row]) {
          color = 0xfeae34;
        }
        this.add.rectangle(x + 4 + k * 7, rowY, 6, 4, color);
      }
    }
  }

  select(index: number): void {
    this.selected = index;
    for (let i = 0; i < this.cards.length; i++) {
      if (i === index) {
        this.cards[i].setFrame(UI_FRAMES.panelWood);
      } else {
        this.cards[i].setFrame(UI_FRAMES.panelSlate);
      }
    }
  }

  moveSelection(step: number): void {
    let index = this.selected + step;
    if (index < 0) {
      index = CLASS_ORDER.length - 1;
    }
    if (index >= CLASS_ORDER.length) {
      index = 0;
    }
    this.select(index);
  }

  start(): void {
    const classId = CLASS_ORDER[this.selected];
    if (!isUnlocked(classId)) {
      this.message.setText(CLASSES[classId].unlockHint + ', aby odblokować');
      playSound(this, 'hurt', 0.3);
      return;
    }
    localStorage.setItem(CLASS_KEY, classId);
    goToScene(this, 'GameScene', { run: newRun(classId) });
  }
}
