import Phaser from 'phaser';
import { FLOOR_SCALING, ELITE } from '../config';
import type { GameScene } from '../scenes/GameScene';

export interface EnemyStats {
  hp: number;
  speed: number;
  damage: number;
  score: number;
}

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;
  declare scene: GameScene;

  type = '';
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  score: number;
  dead = false;
  elite = false;
  roomIndex = -1;
  knockback = 160;
  stunnedUntil = 0;
  normalColor = 0xffffff;
  size = 1;

  constructor(scene: GameScene, x: number, y: number, texture: string, frame: number | undefined, stats: EnemyStats) {
    super(scene, x, y, texture, frame);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(10);
    this.body.setSize(10, 10);
    this.body.setOffset(3, 5);

    const floorsDown = scene.run.floor - 1;
    this.maxHp = Math.ceil(stats.hp * (1 + FLOOR_SCALING.hpPerFloor * floorsDown));
    this.hp = this.maxHp;
    this.speed = stats.speed * (1 + FLOOR_SCALING.speedPerFloor * floorsDown);
    this.damage = stats.damage + Math.floor(floorsDown / FLOOR_SCALING.damageEveryFloors);
    this.score = stats.score;

    this.stunnedUntil = scene.time.now + 500;
  }

  makeElite(): void {
    this.elite = true;
    this.maxHp = Math.ceil(this.maxHp * ELITE.hp);
    this.hp = this.maxHp;
    this.score = this.score * ELITE.score;
    this.knockback = this.knockback / 2;
    this.resize(this.size * 1.3);
    this.setColor(0xffd36a);
  }

  setColor(color: number): void {
    this.normalColor = color;
    this.setTint(color);
  }

  resize(size: number): void {
    this.size = size;
    this.setScale(size);
  }

  preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    if (this.dead || !this.scene.player) {
      return;
    }
    if (time >= this.stunnedUntil) {
      this.think(time);
    }
  }

  think(_time: number): void {
    this.walkToPlayer(this.speed);
  }

  walkToPlayer(speed: number): void {
    const player = this.scene.player;
    this.scene.physics.moveToObject(this, player, speed);
    this.setFlipX(player.x < this.x);
  }

  distanceToPlayer(): number {
    return Phaser.Math.Distance.Between(this.x, this.y, this.scene.player.x, this.scene.player.y);
  }

  takeHit(damage: number, fromX: number, fromY: number): void {
    if (this.dead) {
      return;
    }
    this.hp = this.hp - damage;

    this.setTint(0xff4040);
    this.scene.time.delayedCall(100, () => {
      if (this.active) {
        this.setTint(this.normalColor);
      }
    });

    if (this.knockback > 0) {
      const angle = Phaser.Math.Angle.Between(fromX, fromY, this.x, this.y);
      this.scene.physics.velocityFromRotation(angle, this.knockback, this.body.velocity);
      this.stunnedUntil = this.scene.time.now + 180;
    }

    if (this.hp <= 0) {
      this.die();
    }
  }

  die(): void {
    this.dead = true;
    this.body.enable = false;
    this.scene.onEnemyKilled(this);
    this.destroy();
  }

  contactDamage(): number {
    return this.damage;
  }
}
