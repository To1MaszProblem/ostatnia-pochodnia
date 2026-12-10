import Phaser from 'phaser';
import { Enemy } from './Enemy';
import { Slime } from './Monsters';
import { QUEEN } from '../config';
import { FRAMES } from '../assets-map';
import type { GameScene } from '../scenes/GameScene';

export class SlimeQueen extends Enemy {
  crown: Phaser.GameObjects.Image;
  nextJumpTime: number;
  jumpEndTime = 0;
  landed = true;
  jumps = 0;
  splitsLeft = 2;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, 'tiles', FRAMES.slime, { hp: QUEEN.hp, speed: QUEEN.hop, damage: 1, score: QUEEN.score });
    this.resize(3);
    this.setColor(0xb0ffc8);
    this.setDepth(12);
    this.knockback = 15;
    this.body.setSize(12, 9);
    this.body.setOffset(2, 6);
    this.crown = scene.add.image(x, y - 17, 'crown').setScale(2).setDepth(13);
    this.stunnedUntil = scene.time.now + 1500;
    this.nextJumpTime = this.stunnedUntil + 400;
  }

  preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    this.crown.setPosition(this.x, this.y - 17);
  }

  think(time: number): void {
    if (time >= this.nextJumpTime) {
      let speed = this.speed;
      if (this.hp < this.maxHp / 2) {
        speed = speed * 1.3;
      }
      this.walkToPlayer(speed);
      this.jumpEndTime = time + 380;
      this.nextJumpTime = time + 1150;
      this.landed = false;
    } else if (time >= this.jumpEndTime && !this.landed) {
      this.landed = true;
      this.body.setVelocity(0, 0);
      this.jumps++;
      if (this.jumps % 2 === 0) {
        for (let i = 0; i < QUEEN.ring; i++) {
          const angle = (i / QUEEN.ring) * Math.PI * 2;
          this.scene.enemyShot(this.x, this.y + 6, angle, 'orb');
        }
      }
    }
  }

  takeHit(damage: number, fromX: number, fromY: number): void {
    const scene = this.scene;
    super.takeHit(damage, fromX, fromY);
    scene.updateBossBar(this.hp / this.maxHp);
    if (this.dead) {
      return;
    }
    if (this.hp <= (this.maxHp * this.splitsLeft) / 3) {
      this.splitsLeft--;
      this.scene.addEnemy(new Slime(this.scene, this.x - 14, this.y + 8, true), this.roomIndex, 'slime');
      this.scene.addEnemy(new Slime(this.scene, this.x + 14, this.y + 8, true), this.roomIndex, 'slime');
    }
  }

  die(): void {
    this.crown.destroy();
    super.die();
  }
}
