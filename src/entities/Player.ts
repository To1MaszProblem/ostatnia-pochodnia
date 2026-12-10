import Phaser from 'phaser';
import { PLAYER, CLASSES, DASH } from '../config';
import type { RunState } from '../RunState';

export class Player extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  run: RunState;
  facingX = 1;
  facingY = 0;
  dead = false;
  lastAttackTime = -10000;
  invulnerableUntil = 0;
  stunnedUntil = 0;
  dashUntil = 0;
  nextDashTime = 0;
  keys: Record<string, Phaser.Input.Keyboard.Key>;

  constructor(scene: Phaser.Scene, x: number, y: number, run: RunState) {
    super(scene, x, y, 'tiles', CLASSES[run.classId].frame);
    this.run = run;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(11);
    this.body.setSize(10, 10);
    this.body.setOffset(3, 6);
    this.keys = scene.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT') as Record<string, Phaser.Input.Keyboard.Key>;
  }

  isDashing(): boolean {
    return this.scene.time.now < this.dashUntil;
  }

  dashReady(): number {
    const timeLeft = this.nextDashTime - this.scene.time.now;
    if (timeLeft <= 0) {
      return 1;
    }
    return 1 - timeLeft / DASH.cooldown;
  }

  update(time: number): void {
    if (this.dead) {
      return;
    }

    if (time < this.invulnerableUntil) {
      this.setAlpha(0.5);
    } else {
      this.setAlpha(1);
    }

    if (time < this.stunnedUntil || time < this.dashUntil) {
      return;
    }

    let moveX = 0;
    let moveY = 0;
    if (this.keys.A.isDown || this.keys.LEFT.isDown) moveX = -1;
    if (this.keys.D.isDown || this.keys.RIGHT.isDown) moveX = 1;
    if (this.keys.W.isDown || this.keys.UP.isDown) moveY = -1;
    if (this.keys.S.isDown || this.keys.DOWN.isDown) moveY = 1;

    if (moveX !== 0 && moveY !== 0) {
      moveX = moveX * 0.7071;
      moveY = moveY * 0.7071;
    }

    if (moveX !== 0 || moveY !== 0) {
      this.facingX = moveX;
      this.facingY = moveY;
    }
    if (moveX < 0) this.setFlipX(true);
    if (moveX > 0) this.setFlipX(false);

    this.body.setVelocity(moveX * this.run.speed, moveY * this.run.speed);
  }

  dash(time: number): boolean {
    if (this.dead || time < this.nextDashTime) {
      return false;
    }
    this.nextDashTime = time + DASH.cooldown;
    this.dashUntil = time + DASH.time;
    if (this.invulnerableUntil < this.dashUntil + 60) {
      this.invulnerableUntil = this.dashUntil + 60;
    }
    this.body.setVelocity(this.facingX * DASH.speed, this.facingY * DASH.speed);
    return true;
  }

  canAttack(time: number): boolean {
    return !this.dead && time - this.lastAttackTime >= this.run.attackCooldown;
  }

  hurt(damage: number, fromX: number, fromY: number, time: number): boolean {
    if (this.dead || time < this.invulnerableUntil) {
      return false;
    }
    this.run.hp = this.run.hp - damage;
    if (this.run.hp < 0) {
      this.run.hp = 0;
    }
    this.invulnerableUntil = time + PLAYER.invulnTime;
    this.stunnedUntil = time + 150;

    const angle = Phaser.Math.Angle.Between(fromX, fromY, this.x, this.y);
    this.scene.physics.velocityFromRotation(angle, PLAYER.knockback, this.body.velocity);
    return true;
  }

  heal(amount: number): void {
    this.run.hp = this.run.hp + amount;
    if (this.run.hp > this.run.maxHp) {
      this.run.hp = this.run.maxHp;
    }
  }

  die(): void {
    this.dead = true;
    this.body.setVelocity(0, 0);
    this.setAlpha(1);
    this.setTint(0xe43b44);
  }
}
