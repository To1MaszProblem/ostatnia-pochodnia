import Phaser from 'phaser';
import { TRAPS } from '../config';
import type { Player } from '../entities/Player';

const CYCLE = TRAPS.down + TRAPS.warn + TRAPS.up;

export interface Trap {
  image: Phaser.GameObjects.Image;
  delay: number;
}

export class Traps {
  traps: Trap[] = [];
  scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  addRandom(places: { x: number; y: number }[]): void {
    Phaser.Utils.Array.Shuffle(places);
    const count = Phaser.Math.Between(TRAPS.perRoom[0], TRAPS.perRoom[1]);
    for (let i = 0; i < count && i < places.length; i++) {
      const image = this.scene.add.image(places[i].x, places[i].y, 'spikes0').setDepth(1);
      let delay = 0;
      if (i % 2 === 1) {
        delay = CYCLE / 2;
      }
      this.traps.push({ image: image, delay: delay });
    }
  }

  getState(trap: Trap, time: number): number {
    const moment = (time + trap.delay) % CYCLE;
    if (moment < TRAPS.down) {
      return 0;
    }
    if (moment < TRAPS.down + TRAPS.warn) {
      return 1;
    }
    return 2;
  }

  update(time: number): void {
    for (const trap of this.traps) {
      trap.image.setTexture('spikes' + this.getState(trap, time));
    }
  }

  findHit(time: number, player: Player): Trap | null {
    if (player.isDashing()) {
      return null;
    }
    for (const trap of this.traps) {
      const closeX = Math.abs(player.x - trap.image.x) < 9;
      const closeY = Math.abs(player.body.center.y - trap.image.y) < 9;
      if (closeX && closeY && this.getState(trap, time) === 2) {
        return trap;
      }
    }
    return null;
  }
}
