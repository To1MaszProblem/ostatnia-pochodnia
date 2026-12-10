import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, FLOORS, CLASSES } from '../config';
import { textStyle, makePanel, setupCamera, Button, MenuNav, toggleMute, soundLabel } from '../ui';
import { scoreOf } from '../RunState';
import type { GameScene } from './GameScene';

export class UIScene extends Phaser.Scene {
  leftPanel!: Phaser.GameObjects.NineSlice;
  rightPanel!: Phaser.GameObjects.NineSlice;
  hearts: Phaser.GameObjects.Image[] = [];
  coinIcon!: Phaser.GameObjects.Image;
  goldText!: Phaser.GameObjects.Text;
  scoreText!: Phaser.GameObjects.Text;
  dashBar!: Phaser.GameObjects.Rectangle;
  floorText!: Phaser.GameObjects.Text;
  map!: Phaser.GameObjects.Graphics;
  toastText!: Phaser.GameObjects.Text;
  toastHideTime = 0;
  comboText!: Phaser.GameObjects.Text;
  comboHideTime = 0;
  bossPanel!: Phaser.GameObjects.NineSlice;
  bossName!: Phaser.GameObjects.Text;
  bossBarBack!: Phaser.GameObjects.Rectangle;
  bossBar!: Phaser.GameObjects.Rectangle;
  paused = false;
  pauseObjects: Phaser.GameObjects.GameObject[] = [];
  pauseButtons: Button[] = [];
  nav!: MenuNav;

  constructor() {
    super('UIScene');
  }

  game2(): GameScene {
    return this.scene.get('GameScene') as GameScene;
  }

  create(): void {
    setupCamera(this);
    this.hearts = [];
    this.paused = false;
    this.pauseObjects = [];
    this.pauseButtons = [];

    this.leftPanel = makePanel(this, 2, 2, 78, 32, false).setOrigin(0);
    this.coinIcon = this.add.image(10, 22, 'coin');
    this.goldText = this.add.text(17, 17, '', textStyle(8, '#fee761'));
    this.scoreText = this.add.text(76, 18, '', textStyle(6, '#c0cbdc')).setOrigin(1, 0);
    this.dashBar = this.add.rectangle(6, 29, 70, 2, 0x7fd8ff).setOrigin(0, 0.5);

    this.rightPanel = makePanel(this, GAME_WIDTH - 2, 2, 78, 30, false).setOrigin(1, 0);
    this.floorText = this.add.text(GAME_WIDTH - 41, 5, '', textStyle(8, '#ffffff')).setOrigin(0.5, 0);
    this.map = this.add.graphics();

    this.bossPanel = makePanel(this, GAME_WIDTH / 2, 14, 132, 20, false);
    this.bossName = this.add.text(GAME_WIDTH / 2, 10, '', textStyle(6, '#ff9090')).setOrigin(0.5);
    this.bossBarBack = this.add.rectangle(GAME_WIDTH / 2, 19, 118, 4, 0x1a0a10);
    this.bossBar = this.add.rectangle(GAME_WIDTH / 2 - 59, 19, 118, 4, 0xe43b44).setOrigin(0, 0.5);
    this.hideBossBar();

    this.toastText = this.add.text(GAME_WIDTH / 2, 44, '', textStyle(8, '#ffffff')).setOrigin(0.5).setVisible(false);
    this.comboText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 14, '', textStyle(9, '#ffb040')).setOrigin(0.5).setVisible(false);

    this.nav = new MenuNav(this, []);
    this.nav.enabled = false;
    this.input.keyboard!.on('keydown-ESC', () => this.togglePause());
    this.input.keyboard!.on('keydown-M', () => {
      toggleMute(this);
      this.showToast(soundLabel(), '#c0cbdc');
      if (this.pauseButtons.length > 0) {
        this.pauseButtons[1].setText(soundLabel());
      }
    });

    this.refresh();
  }

  update(time: number): void {
    if (time > this.toastHideTime) {
      this.toastText.setVisible(false);
    }
    if (time > this.comboHideTime) {
      this.comboText.setVisible(false);
    }

    const game = this.game2();
    if (!this.scene.isActive('GameScene') || !game.player) {
      return;
    }
    this.dashBar.setScale(game.player.dashReady(), 1);

    const view = game.cameras.main.worldView;
    const playerX = game.player.x - view.x;
    const playerY = game.player.y - view.y;

    const chests = game.getChests();
    const enemies = game.getEnemies();

    const leftHidden = (playerX < 84 && playerY < 40) ||
                        chests.some(c => game.chestInArea(c, view, 0, 84, 40) ||
                        enemies.some(e => game.enemiesInArea(e, view, 0, 84, 40))
                      );
    const rightHidden = playerX > GAME_WIDTH - 84 && playerY < 50 ||
                        chests.some(c => game.chestInArea(c, view, GAME_WIDTH - 84, GAME_WIDTH, 50)) ||
                        enemies.some(e => game.enemiesInArea(e, view, GAME_WIDTH - 84, GAME_WIDTH, 50)
                      );

    this.setLeftAlpha(leftHidden ? 0.3 : 1);
    this.setRightAlpha(rightHidden? 0.3 : 1);
  }

  setLeftAlpha(alpha: number): void {
    this.leftPanel.setAlpha(alpha);
    this.coinIcon.setAlpha(alpha);
    this.goldText.setAlpha(alpha);
    this.scoreText.setAlpha(alpha);
    this.dashBar.setAlpha(alpha);
    for (const heart of this.hearts) {
      heart.setAlpha(alpha);
    }
  }

  setRightAlpha(alpha: number): void {
    this.rightPanel.setAlpha(alpha);
    this.floorText.setAlpha(alpha);
    this.map.setAlpha(alpha);
  }

  refresh(): void {
    const game = this.game2();
    const run = game.run;
    if (!run) {
      return;
    }

    for (const heart of this.hearts) {
      heart.destroy();
    }
    this.hearts = [];
    const heartCount = Math.ceil(run.maxHp / 2);
    for (let i = 0; i < heartCount; i++) {
      let texture = 'heart-empty';
      if (run.hp >= i * 2 + 2) {
        texture = 'heart';
      } else if (run.hp === i * 2 + 1) {
        texture = 'heart-half';
      }
      const x = 10 + (i % 7) * 10;
      const y = 10 + Math.floor(i / 7) * 9;
      this.hearts.push(this.add.image(x, y, texture));
    }

    const extraRows = Math.floor((heartCount - 1) / 7);
    const shift = extraRows * 9;
    this.leftPanel.setSize(78, 32 + shift);
    this.coinIcon.setY(22 + shift);
    this.goldText.setY(17 + shift);
    this.scoreText.setY(18 + shift);
    this.dashBar.setY(29 + shift);

    this.goldText.setText('' + run.gold);
    this.scoreText.setText('Wynik ' + scoreOf(run));
    this.floorText.setText('Piętro ' + run.floor + '/' + FLOORS);

    this.drawMap();
  }

  drawMap(): void {
    const game = this.game2();
    const rooms = game.floor.rooms;
    this.map.clear();

    let minX = 999;
    let minY = 999;
    let maxX = -999;
    let maxY = -999;
    for (const room of rooms) {
      minX = Math.min(minX, room.gx);
      minY = Math.min(minY, room.gy);
      maxX = Math.max(maxX, room.gx);
      maxY = Math.max(maxY, room.gy);
    }
    const mapWidth = (maxX - minX) * 11 + 8;
    const mapHeight = (maxY - minY) * 8 + 5;
    const left = GAME_WIDTH - 41 - Math.floor(mapWidth / 2);
    const top = 18;
    this.rightPanel.setSize(78, 22 + mapHeight);

    for (const room of rooms) {
      const x = left + (room.gx - minX) * 11;
      const y = top + (room.gy - minY) * 8;

      this.map.fillStyle(0x8b9bb4, 1);
      if (room.doorRight) this.map.fillRect(x + 8, y + 2, 3, 1);
      if (room.doorDown) this.map.fillRect(x + 3, y + 5, 2, 3);

      let color = 0x3a4466;
      if (room.visited) color = 0x8b9bb4;
      if (room.cleared) color = 0xc0cbdc;
      if (room.challenge && !room.cleared) color = 0xd07020;
      if (room.isBoss) color = 0xe43b44;
      if (room.index === game.currentRoom) color = 0xfee761;
      this.map.fillStyle(color, 1);
      this.map.fillRect(x, y, 8, 5);

      if (game.roomHasChest(room)) {
        this.map.fillStyle(0xb8860b, 1);
        this.map.fillRect(x, y, 3, 3);
      }
      if (room.isLast && !room.isBoss) {
        this.map.fillStyle(0x181425, 1);
        this.map.fillRect(x + 5, y + 1, 2, 3);
      }
    }
  }

  showToast(text: string, color: string): void {
    this.toastText.setText(text);
    this.toastText.setColor(color);
    this.toastText.setVisible(true);
    this.toastHideTime = this.time.now + 1800;
  }

  showCombo(count: number, bonus: number): void {
    this.comboText.setText('Seria x' + count + '  +' + bonus);
    this.comboText.setVisible(true);
    this.comboHideTime = this.time.now + 1500;
  }

  showBossBar(name: string): void {
    this.bossName.setText(name);
    this.bossBar.setScale(1, 1);
    this.bossPanel.setVisible(true);
    this.bossName.setVisible(true);
    this.bossBarBack.setVisible(true);
    this.bossBar.setVisible(true);
  }

  setBossHp(percent: number): void {
    if (percent < 0) {
      percent = 0;
    }
    this.bossBar.setScale(percent, 1);
  }

  hideBossBar(): void {
    this.bossPanel.setVisible(false);
    this.bossName.setVisible(false);
    this.bossBarBack.setVisible(false);
    this.bossBar.setVisible(false);
  }

  togglePause(): void {
    if (this.paused) {
      this.closePause();
      return;
    }
    const game = this.game2();
    if (!this.scene.isActive('GameScene') || game.leaving) {
      return;
    }
    this.paused = true;
    this.scene.pause('GameScene');

    const run = game.run;
    const centerX = GAME_WIDTH / 2;
    const lines = [
      CLASSES[run.classId].name + ' · Serca: ' + run.hp / 2 + ' / ' + run.maxHp / 2 + ' · Siła: ' + run.damage,
      'Atak co ' + run.attackCooldown + ' ms   Zasięg: ' + run.attackRange,
      'Szybkość: ' + run.speed + '   Złoto: ' + run.gold,
      'Zabici: ' + run.kills + '   Wynik: ' + scoreOf(run),
    ];

    const shade = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.7).setOrigin(0).setInteractive();
    const panel = makePanel(this, centerX, 90, 190, 150, true);
    const title = this.add.text(centerX, 26, 'PAUZA', textStyle(14, '#fee761')).setOrigin(0.5);
    const stats = this.add.text(centerX, 40, lines.join('\n'), textStyle(6, '#fff6dc')).setOrigin(0.5, 0).setAlign('center');
    const help = this.add.text(centerX, 156, 'Esc – wróć do gry   M – dźwięk', textStyle(5, '#e8d0b0')).setOrigin(0.5);
    this.pauseObjects = [shade, panel, title, stats, help];

    const resume = new Button(this, centerX, 98, 'Wznów', () => this.closePause());
    const sound = new Button(this, centerX, 117, soundLabel(), () => {
      toggleMute(this);
      sound.setText(soundLabel());
    });
    const menu = new Button(this, centerX, 136, 'Wyjdź do menu', () => {
      this.scene.stop('GameScene');
      this.scene.start('MenuScene');
    });
    this.pauseButtons = [resume, sound, menu];
    this.nav.setButtons(this.pauseButtons, 0);
    this.nav.enabled = true;
  }

  closePause(): void {
    this.paused = false;
    this.nav.enabled = false;
    for (const object of this.pauseObjects) {
      object.destroy();
    }
    for (const button of this.pauseButtons) {
      button.destroy();
    }
    this.pauseObjects = [];
    this.pauseButtons = [];
    this.scene.resume('GameScene');
  }
}
