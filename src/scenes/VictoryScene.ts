import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, CLASSES, BOSS } from '../config';
import { type RunState, newRun, scoreOf, getRecord, saveRecord, formatTime, unlockNextClass } from '../RunState';
import { textStyle, makePanel, setupCamera, Button, MenuNav, goToScene } from '../ui';

export class VictoryScene extends Phaser.Scene {
  constructor() {
    super('VictoryScene');
  }

  create(data: { run: RunState }): void {
    const run = data.run;
    const score = scoreOf(run);
    const newRecord = saveRecord(score);
    const unlocked = unlockNextClass(run.classId);
    const centerX = GAME_WIDTH / 2;
    setupCamera(this);
    this.cameras.main.setBackgroundColor('#0d1424');
    this.cameras.main.fadeIn(500);

    this.add.image(centerX - 80, 20, 'tiles', CLASSES[run.classId].frame).setScale(2);
    this.add.text(centerX + 10, 20, 'Zwycięstwo!', textStyle(20, '#fee761')).setOrigin(0.5);

    makePanel(this, centerX, 58, 220, 38, true);
    this.add.text(centerX - 100, 44, 'Wynik: ' + score, textStyle(9, '#fee761'));
    this.add.text(centerX + 100, 45, 'Czas: ' + formatTime(run.timeMs), textStyle(8, '#fff6dc')).setOrigin(1, 0);
    this.add.text(centerX - 100, 57, 'Monety: ' + run.coins + '   Zabici: ' + run.kills, textStyle(7, '#fff6dc'));
    let recordText = 'Rekord: ' + getRecord();
    if (newRecord) {
      recordText = '★ NOWY REKORD!';
    }
    this.add.text(centerX + 100, 58, recordText, textStyle(7, '#fee761')).setOrigin(1, 0);

    if (unlocked !== null) {
      this.add.text(centerX, 90, 'Nowy bohater: ' + CLASSES[unlocked].name + '!', textStyle(8, '#7fffd4')).setOrigin(0.5);
    }

    const thanks = [
      'Pokonano: ' + BOSS.name + '.',
      'Pochodnia wciąż płonie, a krypta znów jest cicha.',
      '',
      'Autor gry: Tomasz Musioł',
      'Grafika i dźwięki: Kenney (www.kenney.nl)',
      'Dziękuję za grę!',
    ];
    this.add.text(centerX, 104, thanks.join('\n'), textStyle(6, '#c0cbdc')).setOrigin(0.5, 0).setAlign('center');

    const again = new Button(this, centerX - 50, GAME_HEIGHT - 12, 'Jeszcze raz', () => goToScene(this, 'GameScene', { run: newRun(run.classId) }), 90);
    const menu = new Button(this, centerX + 50, GAME_HEIGHT - 12, 'Menu', () => goToScene(this, 'MenuScene'), 90);
    new MenuNav(this, [again, menu]);
  }
}
