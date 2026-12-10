import { Enemy } from './Enemy';
import { BOSS } from '../config';
import type { GameScene } from '../scenes/GameScene';

export class Boss extends Enemy {
  mode = 'walk';
  modeEndTime: number;
  attackNumber = 0;
  angry = false;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, 'boss', undefined, { hp: BOSS.hp, speed: BOSS.walkSpeed, damage: BOSS.damage, score: BOSS.score });
    this.resize(2.5);
    this.setDepth(12);
    this.knockback = 25;
    this.body.setSize(12, 12);
    this.body.setOffset(2, 3);
    this.stunnedUntil = scene.time.now + 1500;
    this.modeEndTime = this.stunnedUntil + 1000;
  }

  speedBonus(): number {
    if (this.angry) {
      return BOSS.rageMultiplier;
    }
    return 1;
  }

  think(time: number): void {
    const timeIsUp = time > this.modeEndTime;

    if (this.mode === 'walk') {
      this.walkToPlayer(this.speed * this.speedBonus());
      if (timeIsUp) {
        this.attackNumber++;
        if (this.attackNumber % 3 === 1) this.startMode('getReady', time, 500, 0xff8080);
        if (this.attackNumber % 3 === 2) this.startMode('summon', time, 600, 0xb080ff);
        if (this.attackNumber % 3 === 0) this.startMode('skulls', time, 700, 0x80ffb0);
      }
      return;
    }

    if (this.mode === 'charge') {
      if (timeIsUp || !this.body.blocked.none) {
        this.startWalking(time);
      }
      return;
    }

    this.body.setVelocity(0, 0);
    if (!timeIsUp) {
      return;
    }

    if (this.mode === 'getReady') {
      const player = this.scene.player;
      this.scene.physics.moveToObject(this, player, BOSS.chargeSpeed * this.speedBonus());
      this.setFlipX(player.x < this.x);
      this.scene.playSfx('swing');
      this.startMode('charge', time, 800, this.normalColor);
      return;
    }

    if (this.mode === 'summon') {
      this.scene.summonSkeletons(this);
    }

    if (this.mode === 'skulls') {
      let count = BOSS.volley;
      if (this.angry) {
        count = BOSS.rageVolley;
      }
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        this.scene.enemyShot(this.x, this.y, angle, 'skull');
      }
    }

    this.startWalking(time);
  }

  startMode(mode: string, time: number, duration: number, color: number): void {
    this.mode = mode;
    this.modeEndTime = time + duration / this.speedBonus();
    this.setTint(color);
  }

  startWalking(time: number): void {
    this.startMode('walk', time, 1400, this.normalColor);
  }

  takeHit(damage: number, fromX: number, fromY: number): void {
    if (this.mode === 'charge') {
      this.knockback = 0;
    } else {
      this.knockback = 25;
    }
    const scene = this.scene;
    super.takeHit(damage, fromX, fromY);
    scene.updateBossBar(this.hp / this.maxHp);
    if (this.dead) {
      return;
    }
    if (this.mode === 'charge') {
      this.stunnedUntil = 0;
    }

    if (!this.angry && this.hp < this.maxHp / 2) {
      this.angry = true;
      this.setColor(0xff7070);
      scene.toast(BOSS.name + ' wpada w szał!', '#ff5050');
    }
  }

  contactDamage(): number {
    if (this.mode === 'charge') {
      return this.damage + 1;
    }
    return this.damage;
  }
}
