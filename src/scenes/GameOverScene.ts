import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COIN_VALUE, FLOOR_THEMES, CLASSES } from '../config';
import { type RunState, newRun, scoreOf, getRecord, saveRecord, formatTime } from '../RunState';
import { textStyle, makePanel, setupCamera, Button, MenuNav, goToScene } from '../ui';

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOverScene');
  }

  create(data: { run: RunState }): void {
    const run = data.run;
    const score = scoreOf(run);
    const newRecord = saveRecord(score);
    const centerX = GAME_WIDTH / 2;
    setupCamera(this);
    this.cameras.main.setBackgroundColor('#12060c');
    this.cameras.main.fadeIn(500);

    this.add.image(centerX, 56, 'tiles', CLASSES[run.classId].frame).setScale(2).setTint(0x8080a0);
    this.add.text(centerX, 20, 'KONIEC GRY', textStyle(18, '#e43b44')).setOrigin(0.5);
    const floorName = FLOOR_THEMES[run.floor - 1].name;
    this.add.text(centerX, 36, CLASSES[run.classId].name + ' poległ na piętrze ' + run.floor + ' – ' + floorName, textStyle(7, '#c0cbdc')).setOrigin(0.5);

    makePanel(this, centerX, 104, 190, 58, true);
    this.add.text(centerX - 84, 80, 'Monety', textStyle(7, '#fff6dc'));
    this.add.text(centerX + 84, 80, run.coins + ' × ' + COIN_VALUE + ' = ' + run.coins * COIN_VALUE, textStyle(7, '#fee761')).setOrigin(1, 0);
    this.add.text(centerX - 84, 90, 'Zabici wrogowie', textStyle(7, '#fff6dc'));
    this.add.text(centerX + 84, 90, run.kills + ' (+' + run.killScore + ')', textStyle(7, '#fee761')).setOrigin(1, 0);
    this.add.text(centerX - 84, 100, 'Czas gry', textStyle(7, '#fff6dc'));
    this.add.text(centerX + 84, 100, formatTime(run.timeMs), textStyle(7, '#fee761')).setOrigin(1, 0);
    this.add.text(centerX, 118, 'WYNIK: ' + score, textStyle(10, '#feae34')).setOrigin(0.5);

    let recordText = 'Rekord: ' + getRecord();
    if (newRecord) {
      recordText = '★ NOWY REKORD! ★';
    }
    this.add.text(centerX, 140, recordText, textStyle(8, '#fee761')).setOrigin(0.5);

    const again = new Button(this, centerX - 50, GAME_HEIGHT - 16, 'Jeszcze raz', () => goToScene(this, 'GameScene', { run: newRun(run.classId) }), 90);
    const menu = new Button(this, centerX + 50, GAME_HEIGHT - 16, 'Menu', () => goToScene(this, 'MenuScene'), 90);
    new MenuNav(this, [again, menu]);
  }
}
