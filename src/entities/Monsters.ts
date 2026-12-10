import Phaser from 'phaser';
import { Enemy } from './Enemy';
import { ENEMIES, SHOT, type EnemyType } from '../config';
import { FRAMES } from '../assets-map';
import type { GameScene } from '../scenes/GameScene';

export class Rat extends Enemy {
  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, 'tiles', FRAMES.rat, ENEMIES.rat);
  }
}

export class Bat extends Enemy {
  nextChange = 0;
  flyingAtPlayer = false;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, 'tiles', FRAMES.bat, ENEMIES.bat);
  }

  think(time: number): void {
    if (time < this.nextChange) {
      return;
    }
    this.flyingAtPlayer = !this.flyingAtPlayer;
    if (this.flyingAtPlayer) {
      this.walkToPlayer(this.speed * 1.6);
      this.nextChange = time + 550;
    } else {
      const angle = Math.random() * Math.PI * 2;
      this.scene.physics.velocityFromRotation(angle, this.speed * 0.6, this.body.velocity);
      this.nextChange = time + 600;
    }
  }
}

export class Skeleton extends Enemy {
  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, 'skeleton', undefined, ENEMIES.skeleton);
    this.knockback = 100;
  }
}

export class Cultist extends Enemy {
  nextShotTime: number;
  aiming = false;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, 'tiles', FRAMES.cultist, ENEMIES.cultist);
    this.setColor(0xd8b8ff);
    this.nextShotTime = scene.time.now + 1500;
  }

  think(time: number): void {
    const player = this.scene.player;
    this.setFlipX(player.x < this.x);

    if (this.aiming) {
      this.body.setVelocity(0, 0);
      if (time >= this.nextShotTime) {
        this.aiming = false;
        this.setTint(this.normalColor);
        this.shoot();
        this.nextShotTime = time + SHOT.cultistDelay;
      }
      return;
    }

    const distance = this.distanceToPlayer();
    if (distance < 60) {
      const angle = Phaser.Math.Angle.Between(player.x, player.y, this.x, this.y);
      this.scene.physics.velocityFromRotation(angle, this.speed, this.body.velocity);
    } else if (distance > 110) {
      this.walkToPlayer(this.speed);
    } else {
      this.body.setVelocity(0, 0);
    }

    if (time >= this.nextShotTime - 450) {
      this.aiming = true;
      this.setTint(0xff5ad0);
    }
  }

  shoot(): void {
    const player = this.scene.player;
    const angle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
    this.scene.enemyShot(this.x, this.y, angle, 'orb');
    if (this.elite) {
      this.scene.enemyShot(this.x, this.y, angle - 0.25, 'orb');
      this.scene.enemyShot(this.x, this.y, angle + 0.25, 'orb');
    }
  }
}

export class Slime extends Enemy {
  small: boolean;
  nextJumpTime: number;
  jumpEndTime = 0;

  constructor(scene: GameScene, x: number, y: number, small: boolean) {
    let stats = ENEMIES.slime;
    if (small) {
      stats = ENEMIES.smallSlime;
    }
    super(scene, x, y, 'tiles', FRAMES.slime, stats);
    this.small = small;
    if (small) {
      this.resize(0.65);
      this.setColor(0xb6f5c8);
    }
    this.nextJumpTime = scene.time.now + 600;
  }

  think(time: number): void {
    if (time >= this.nextJumpTime) {
      this.walkToPlayer(this.speed);
      this.jumpEndTime = time + 260;
      this.nextJumpTime = time + 900;
    } else if (time >= this.jumpEndTime) {
      this.body.setVelocity(0, 0);
    }
  }

  die(): void {
    if (!this.small) {
      const left = new Slime(this.scene, this.x - 5, this.y, true);
      const right = new Slime(this.scene, this.x + 5, this.y, true);
      if (this.elite) {
        left.makeElite();
        right.makeElite();
      }
      this.scene.addEnemy(left, this.roomIndex, 'slime');
      this.scene.addEnemy(right, this.roomIndex, 'slime');
    }
    super.die();
  }
}

export function createEnemy(type: EnemyType, scene: GameScene, x: number, y: number): Enemy {
  if (type === 'bat') return new Bat(scene, x, y);
  if (type === 'skeleton') return new Skeleton(scene, x, y);
  if (type === 'slime') return new Slime(scene, x, y, false);
  if (type === 'cultist') return new Cultist(scene, x, y);
  return new Rat(scene, x, y);
}

export function pickEnemyType(floor: number): EnemyType {
  const list: EnemyType[] = ['rat', 'rat', 'rat', 'bat', 'slime', 'slime'];
  if (floor >= 2) {
    list.push('skeleton', 'skeleton', 'cultist');
  }
  if (floor >= 3) {
    list.push('skeleton', 'cultist', 'bat');
  }
  return Phaser.Utils.Array.GetRandom(list);
}
