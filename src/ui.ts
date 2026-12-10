import Phaser from 'phaser';
import { FONT, ZOOM, GAME_WIDTH, GAME_HEIGHT, MUTE_KEY } from './config';
import { UI_FRAMES } from './assets-map';

export function textStyle(size: number, color: string): Phaser.Types.GameObjects.Text.TextStyle {
  let outline = 2;
  if (size > 10) {
    outline = 4;
  }
  return {
    fontFamily: FONT,
    fontSize: size + 'px',
    fontStyle: 'bold',
    color: color,
    stroke: '#120a18',
    strokeThickness: outline,
    resolution: ZOOM,
  };
}

export function setupCamera(scene: Phaser.Scene): void {
  scene.cameras.main.setZoom(ZOOM);
  scene.cameras.main.centerOn(GAME_WIDTH / 2, GAME_HEIGHT / 2);
}

export function makePanel(scene: Phaser.Scene, x: number, y: number, width: number, height: number, wood: boolean): Phaser.GameObjects.NineSlice {
  let frame = UI_FRAMES.panelSlate;
  if (wood) {
    frame = UI_FRAMES.panelWood;
  }
  return scene.add.nineslice(x, y, 'ui', frame, width, height, 5, 5, 5, 5);
}

export function playSound(scene: Phaser.Scene, key: string, volume = 0.5): void {
  if (scene.cache.audio.exists(key)) {
    scene.sound.play(key, { volume: volume });
  }
}

export function goToScene(scene: Phaser.Scene, key: string, data?: object): void {
  const camera = scene.cameras.main;
  if (camera.fadeEffect.isRunning) {
    return;
  }
  camera.fadeOut(300);
  camera.once('camerafadeoutcomplete', () => {
    scene.scene.start(key, data);
  });
}

export class Button {
  background: Phaser.GameObjects.NineSlice;
  label: Phaser.GameObjects.Text;
  onClick: () => void;
  scene: Phaser.Scene;

  constructor(scene: Phaser.Scene, x: number, y: number, text: string, onClick: () => void, width = 84) {
    this.scene = scene;
    this.onClick = onClick;
    this.background = scene.add.nineslice(x, y, 'ui', 'btn', width, 15, 4, 4, 4, 4);
    this.label = scene.add.text(x, y - 0.5, text, textStyle(8, '#fff6dc')).setOrigin(0.5);
    this.background.setInteractive({ useHandCursor: true });
    this.background.on('pointerdown', () => {
      this.press();
    });
  }

  setText(text: string): void {
    this.label.setText(text);
  }

  setSelected(selected: boolean): void {
    if (selected) {
      this.background.setFrame('btn-hover');
    } else {
      this.background.setFrame('btn');
    }
  }

  press(): void {
    playSound(this.scene, 'coin', 0.35);
    this.onClick();
  }

  destroy(): void {
    this.background.destroy();
    this.label.destroy();
  }
}

export class MenuNav {
  buttons: Button[] = [];
  selected = 0;
  enabled = true;

  constructor(scene: Phaser.Scene, buttons: Button[]) {
    const keyboard = scene.input.keyboard!;
    keyboard.on('keydown-UP', () => this.move(-1));
    keyboard.on('keydown-W', () => this.move(-1));
    keyboard.on('keydown-LEFT', () => this.move(-1));
    keyboard.on('keydown-A', () => this.move(-1));
    keyboard.on('keydown-DOWN', () => this.move(1));
    keyboard.on('keydown-S', () => this.move(1));
    keyboard.on('keydown-RIGHT', () => this.move(1));
    keyboard.on('keydown-D', () => this.move(1));
    keyboard.on('keydown-ENTER', () => this.confirm());
    keyboard.on('keydown-SPACE', () => this.confirm());
    this.setButtons(buttons, 0);
  }

  setButtons(buttons: Button[], selected: number): void {
    this.buttons = buttons;
    for (let i = 0; i < buttons.length; i++) {
      const index = i;
      buttons[i].background.on('pointerover', () => this.select(index));
    }
    this.select(selected);
  }

  select(index: number): void {
    this.selected = index;
    for (let i = 0; i < this.buttons.length; i++) {
      this.buttons[i].setSelected(i === index);
    }
  }

  move(step: number): void {
    if (!this.enabled || this.buttons.length === 0) {
      return;
    }
    let index = this.selected + step;
    if (index < 0) {
      index = this.buttons.length - 1;
    }
    if (index >= this.buttons.length) {
      index = 0;
    }
    this.select(index);
  }

  confirm(): void {
    if (this.enabled && this.buttons.length > 0) {
      this.buttons[this.selected].press();
    }
  }
}

let muted = false;

export function loadMute(scene: Phaser.Scene): void {
  muted = localStorage.getItem(MUTE_KEY) === '1';
  scene.sound.mute = muted;
}

export function toggleMute(scene: Phaser.Scene): void {
  muted = !muted;
  scene.sound.mute = muted;
  if (muted) {
    localStorage.setItem(MUTE_KEY, '1');
  } else {
    localStorage.setItem(MUTE_KEY, '0');
  }
}

export function soundLabel(): string {
  if (muted) {
    return 'Dźwięk: wył.';
  }
  return 'Dźwięk: wł.';
}
