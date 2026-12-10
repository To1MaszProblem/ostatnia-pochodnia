import Phaser from 'phaser';
import {
  ZOOM, TILE, ROOM_W, ROOM_H, ROOM_COLS, ROOM_ROWS, BOSS, SPAWN, FLOOR_SCALING, DROPS, FLOOR_THEMES, CLASSES, BOLT,
  MERCY, ELITE, SHOT, TRAPS, FLOORS, QUEEN, CHALLENGE, CURSE, COMBO, type EnemyType,
} from '../config';
import { FRAMES } from '../assets-map';
import { Floor, type RoomData } from '../world/Floor';
import { Shop, type ShopItem } from '../world/Shop';
import { Traps } from '../world/Traps';
import { Player } from '../entities/Player';
import { Enemy } from '../entities/Enemy';
import { Skeleton, createEnemy, pickEnemyType } from '../entities/Monsters';
import { Boss } from '../entities/Boss';
import { SlimeQueen } from '../entities/SlimeQueen';
import { newRun, type RunState } from '../RunState';
import { textStyle, playSound } from '../ui';
import { applyRandomUpgrade, addMaxHeart } from '../upgrades';
import type { UIScene } from './UIScene';

type Img = Phaser.Physics.Arcade.Image;
type Body = Phaser.Physics.Arcade.Body;

export class GameScene extends Phaser.Scene {
  run!: RunState;
  player!: Player;
  floor!: Floor;
  boss: Enemy | null = null;
  shop: Shop | null = null;
  traps!: Traps;
  stairs: Phaser.GameObjects.Image | null = null;
  leaving = false;
  currentRoom = 0;

  walls!: Phaser.Physics.Arcade.StaticGroup;
  doors!: Phaser.Physics.Arcade.StaticGroup;
  chests!: Phaser.Physics.Arcade.StaticGroup;
  enemies!: Phaser.Physics.Arcade.Group;
  pickups!: Phaser.Physics.Arcade.Group;
  bolts!: Phaser.Physics.Arcade.Group;
  shots!: Phaser.Physics.Arcade.Group;

  roomDoors: Img[][] = [];
  stairsReady = false;
  attackPressed = false;
  attackWithMouse = false;
  mouseHeld = false;
  dashPressed = false;
  usePressed = false;
  restedOnStairs = false;
  hint!: Phaser.GameObjects.Text;
  weapon: Phaser.GameObjects.Image | null = null;
  combo = 0;
  lastKillTime = 0;
  theme = FLOOR_THEMES[0];

  constructor() {
    super('GameScene');
  }

  init(data: { run?: RunState; rested?: boolean }): void {
    if (data.run) {
      this.run = data.run;
    } else {
      this.run = newRun('knight');
    }
    this.restedOnStairs = data.rested === true;
    this.theme = FLOOR_THEMES[this.run.floor - 1];
    this.traps = new Traps(this);
    this.shop = null;
    this.boss = null;
    this.stairs = null;
    this.weapon = null;
    this.roomDoors = [];
    this.currentRoom = 0;
    this.combo = 0;
    this.lastKillTime = 0;
    this.leaving = false;
    this.stairsReady = false;
    this.attackPressed = false;
    this.mouseHeld = false;
    this.dashPressed = false;
    this.usePressed = false;
  }

  create(): void {
    this.floor = new Floor(this.run.floor);
    this.walls = this.physics.add.staticGroup();
    this.doors = this.physics.add.staticGroup();
    this.chests = this.physics.add.staticGroup();
    this.enemies = this.physics.add.group();
    this.pickups = this.physics.add.group();
    this.bolts = this.physics.add.group();
    this.shots = this.physics.add.group();

    for (const room of this.floor.rooms) {
      this.buildRoom(room);
    }

    const start = this.floor.rooms[0];
    this.player = new Player(this, start.x + ROOM_W / 2, start.y + ROOM_H / 2, this.run);
    if (this.run.floor > 1) {
      this.shop = new Shop(this, start);
    }

    this.addCollisions();
    this.addControls();

    this.cameras.main.setZoom(ZOOM);
    this.cameras.main.centerOn(start.x + ROOM_W / 2, start.y + ROOM_H / 2);
    this.cameras.main.fadeIn(500);

    this.hint = this.add.text(0, 0, '', textStyle(6, '#fee761')).setOrigin(0.5, 1).setDepth(20).setVisible(false);

    if (!this.scene.isActive('UIScene')) {
      this.scene.launch('UIScene');
    }

    this.time.delayedCall(300, () => {
      this.toast('Piętro ' + this.run.floor + ' – ' + this.theme.name, '#fee761');
    });
    if (this.restedOnStairs) {
      this.time.delayedCall(2300, () => this.toast('Odpoczynek na schodach: +1 ♥', '#ff9090'));
    }

    this.events.once('shutdown', () => {
      this.input.setDefaultCursor('default');
    });
  }

  addCollisions(): void {
    this.physics.add.collider(this.player, this.walls);
    this.physics.add.collider(this.player, this.doors);
    this.physics.add.collider(this.player, this.chests, (_player, chest) => {
      this.hitChest(chest as Img);
    });

    this.physics.add.collider(this.enemies, this.walls);
    this.physics.add.collider(this.enemies, this.doors);
    this.physics.add.collider(this.enemies, this.chests);
    this.physics.add.collider(this.enemies, this.enemies);
    this.physics.add.overlap(this.player, this.enemies, (_player, enemy) => {
      const e = enemy as Enemy;
      if (!e.dead) {
        this.hurtPlayer(e.contactDamage(), e.x, e.y);
      }
    });

    this.physics.add.overlap(this.player, this.pickups, (_player, item) => {
      this.collect(item as Img);
    });

    this.physics.add.collider(this.bolts, this.walls, (bolt) => this.removeShot(bolt as Img));
    this.physics.add.collider(this.bolts, this.doors, (bolt) => this.removeShot(bolt as Img));
    this.physics.add.collider(this.bolts, this.chests, (bolt, chest) => {
      this.hitChest(chest as Img);
      this.removeShot(bolt as Img);
    });
    this.physics.add.overlap(this.bolts, this.enemies, (bolt, enemy) => {
      this.boltHitEnemy(bolt as Img, enemy as Enemy);
    });

    this.physics.add.collider(this.shots, this.walls, (shot) => this.removeShot(shot as Img));
    this.physics.add.collider(this.shots, this.doors, (shot) => this.removeShot(shot as Img));
    this.physics.add.collider(this.shots, this.chests, (shot) => this.removeShot(shot as Img));
    this.physics.add.overlap(this.player, this.shots, (_player, shot) => {
      const s = shot as Img;
      if (this.player.isDashing() || !s.active) {
        return;
      }
      this.hurtPlayer(1, s.x, s.y);
      this.removeShot(s);
    });
  }

  addControls(): void {
    const keyboard = this.input.keyboard!;
    keyboard.on('keydown-SPACE', () => {
      this.attackPressed = true;
      this.attackWithMouse = false;
    });
    keyboard.on('keydown-E', () => {
      this.usePressed = true;
    });
    keyboard.on('keydown-SHIFT', () => {
      this.dashPressed = true;
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.rightButtonDown()) {
        this.dashPressed = true;
      }
      if (pointer.leftButtonDown()) {
        this.mouseHeld = true;
        this.attackPressed = true;
        this.attackWithMouse = true;
      }
    });
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.leftButtonDown()) {
        this.mouseHeld = false;
      }
    });

    if (CLASSES[this.run.classId].ranged) {
      this.input.setDefaultCursor('crosshair');
    }
  }

  update(time: number, delta: number): void {
    if (this.leaving) {
      return;
    }
    this.run.timeMs = this.run.timeMs + delta;
    this.player.update(time);

    if (this.dashPressed) {
      this.dashPressed = false;
      if (this.player.dash(time)) {
        this.playSfx('dash');
      }
    }

    if (this.mouseHeld && this.input.activePointer.leftButtonDown()) {
      this.attackPressed = true;
      this.attackWithMouse = true;
    }
    if (this.attackPressed) {
      this.attackPressed = false;
      this.playerAttack(time);
    }

    if (this.weapon) {
      this.weapon.setPosition(this.player.x, this.player.y + 1);
    }

    this.moveCoinsToPlayer();
    this.updateTraps(time);
    this.updateHint();
    this.updateRooms();

    if (this.stairsReady && this.stairs && this.isNearPlayer(this.stairs.x, this.stairs.y, 9)) {
      this.nextFloor();
    }
  }

  isNearPlayer(x: number, y: number, distance: number): boolean {
    return Phaser.Math.Distance.Between(x, y, this.player.x, this.player.y) < distance;
  }

  worldPos(room: RoomData, col: number, row: number): { x: number; y: number } {
    return {
      x: room.x + col * TILE + TILE / 2,
      y: room.y + row * TILE + TILE / 2,
    };
  }

  ui(): UIScene {
    return this.scene.get('UIScene') as UIScene;
  }

  toast(text: string, color: string): void {
    if (this.scene.isActive('UIScene')) {
      this.ui().showToast(text, color);
    }
  }

  syncHud(): void {
    if (this.scene.isActive('UIScene')) {
      this.ui().refresh();
    }
  }

  updateBossBar(percent: number): void {
    if (this.scene.isActive('UIScene')) {
      this.ui().setBossHp(percent);
    }
  }

  playSfx(key: string, volume = 0.5): void {
    playSound(this, key, volume);
  }

  buildRoom(room: RoomData): void {
    const doors: Img[] = [];
    const trapPlaces: { x: number; y: number }[] = [];
    const center = this.floor.centerFreeTile(room);

    for (let row = 0; row < ROOM_ROWS; row++) {
      for (let col = 0; col < ROOM_COLS; col++) {
        const letter = room.tiles[row][col];
        const pos = this.worldPos(room, col, row);

        if (letter === '#') {
          const wall = this.walls.create(pos.x, pos.y, 'tiles', FRAMES.wall) as Img;
          wall.setTint(this.theme.wallTint);
          continue;
        }

        const floorFrame = Phaser.Utils.Array.GetRandom(FRAMES.floor);
        this.add.image(pos.x, pos.y, 'tiles', floorFrame).setTint(this.theme.floorTint);

        if (letter === 'D') {
          const door = this.doors.create(pos.x, pos.y, 'tiles', FRAMES.doorOpen) as Img;
          door.setTint(this.theme.wallTint);
          (door.body as Phaser.Physics.Arcade.StaticBody).enable = false;
          doors.push(door);
        } else if (letter === 'C' && !room.isStart) {
          this.createChest(pos.x, pos.y, true);
        } else if (letter === '$') {
          this.spawnPickup('coin', pos.x, pos.y);
        } else if (letter === 'H') {
          this.spawnPickup('heart', pos.x, pos.y);
        } else if (letter === '.' && !room.isStart) {
          const isCenter = row === center.row && col === center.col;
          if (!isCenter && !this.isNearDoor(row, col)) {
            trapPlaces.push(pos);
          }
        }
      }
    }
    this.roomDoors[room.index] = doors;

    if (room.tiles[0][6] === '#' && room.tiles[1][6] !== '#') {
      this.add.image(room.x + 6 * TILE + 8, room.y + 10, 'torch');
    }
    if (room.tiles[0][13] === '#' && room.tiles[1][13] !== '#') {
      this.add.image(room.x + 13 * TILE + 8, room.y + 10, 'torch');
    }

    if (!room.isStart && !room.isBoss && this.run.floor >= TRAPS.fromFloor) {
      this.traps.addRandom(trapPlaces);
    }
  }

  isNearDoor(row: number, col: number): boolean {
    const nearSideDoor = Math.abs(row - 5) + Math.min(col, ROOM_COLS - 1 - col) < 4;
    const nearTopOrBottomDoor = Math.abs(col - 9.5) + Math.min(row, ROOM_ROWS - 1 - row) < 4;
    return nearSideDoor || nearTopOrBottomDoor;
  }

  createChest(x: number, y: number, canBeCursed: boolean): void {
    const chest = this.chests.create(x, y, 'tiles', FRAMES.chestClosed) as Img;
    chest.setDepth(3);
    chest.setData('opened', false);
    chest.setData('cursed', false);
    if (canBeCursed && Math.random() < CURSE.chance) {
      chest.setData('cursed', true);
      chest.setTint(0xc890ff);
    }
  }

  updateRooms(): void {
    let index = this.floor.roomAt(this.player.x, this.player.y);
    if (index < 0) {
      return;
    }

    if (index !== this.currentRoom) {
      const newRoom = this.floor.rooms[index];
      const deepInside =
        this.player.x > newRoom.x + 6 &&
        this.player.x < newRoom.x + ROOM_W - 6 &&
        this.player.y > newRoom.y + 6 &&
        this.player.y < newRoom.y + ROOM_H - 6;
      if (deepInside) {
        this.currentRoom = index;
        newRoom.visited = true;
        this.cameras.main.centerOn(newRoom.x + ROOM_W / 2, newRoom.y + ROOM_H / 2);
        this.syncHud();
      } else {
        index = this.currentRoom;
      }
    }

    const room = this.floor.rooms[index];
    const body = this.player.body;
    const inside =
      body.left > room.x + TILE &&
      body.right < room.x + ROOM_W - TILE &&
      body.top > room.y + TILE &&
      body.bottom < room.y + ROOM_H - TILE;

    if (!room.cleared && !room.active && inside) {
      this.startFight(room);
    }

    if (!room.active || room.enemiesComing > 0 || this.enemiesLeftInRoom(index) > 0) {
      return;
    }

    if (room.wavesLeft > 0) {
      room.wavesLeft--;
      this.toast('Fala ' + (CHALLENGE.waves - room.wavesLeft) + ' / ' + CHALLENGE.waves, '#ffb040');
      this.spawnWave(room);
    } else {
      this.clearRoom(room);
    }
  }

  enemiesLeftInRoom(index: number): number {
    let count = 0;
    for (const child of this.enemies.getChildren()) {
      const enemy = child as Enemy;
      if (enemy.roomIndex === index && !enemy.dead) {
        count++;
      }
    }
    return count;
  }

  setRoomDoors(room: RoomData, closed: boolean): void {
    for (const door of this.roomDoors[room.index]) {
      if (closed) {
        door.setFrame(FRAMES.doorClosed);
      } else {
        door.setFrame(FRAMES.doorOpen);
      }
      (door.body as Phaser.Physics.Arcade.StaticBody).enable = closed;
    }
  }

  startFight(room: RoomData): void {
    room.active = true;
    this.setRoomDoors(room, true);
    this.playSfx('doorClose');

    if (room.isBoss) {
      const x = room.x + ROOM_W / 2;
      const y = room.y + ROOM_H / 2 - 16;
      if (this.run.floor >= FLOORS) {
        this.boss = new Boss(this, x, y);
        this.addEnemy(this.boss, room.index, 'boss');
        this.ui().showBossBar(BOSS.name);
      } else {
        this.boss = new SlimeQueen(this, x, y);
        this.addEnemy(this.boss, room.index, 'slime');
        this.ui().showBossBar(QUEEN.name);
      }
      return;
    }

    if (room.challenge) {
      room.wavesLeft = CHALLENGE.waves - 1;
      this.toast('Wyzwanie! Przetrwaj ' + CHALLENGE.waves + ' fale', '#ffb040');
    }
    this.spawnWave(room);
  }

  spawnWave(room: RoomData): void {
    const enemyPlaces: { x: number; y: number }[] = [];
    const freePlaces: { x: number; y: number }[] = [];

    for (let row = 0; row < ROOM_ROWS; row++) {
      for (let col = 0; col < ROOM_COLS; col++) {
        const pos = this.worldPos(room, col, row);
        const farFromPlayer = !this.isNearPlayer(pos.x, pos.y, SPAWN.minPlayerDistance);
        if (room.tiles[row][col] === 'E') {
          enemyPlaces.push(pos);
        } else if (room.tiles[row][col] === '.' && farFromPlayer) {
          freePlaces.push(pos);
        }
      }
    }
    Phaser.Utils.Array.Shuffle(freePlaces);

    for (let i = 0; i < enemyPlaces.length; i++) {
      const tooClose = this.isNearPlayer(enemyPlaces[i].x, enemyPlaces[i].y, SPAWN.minPlayerDistance);
      if (tooClose && freePlaces.length > 0) {
        enemyPlaces[i] = freePlaces.pop()!;
      }
    }

    const extraEnemies = Math.floor((this.run.floor - 1) * FLOOR_SCALING.extraEnemiesPerFloor);
    for (let i = 0; i < extraEnemies && freePlaces.length > 0; i++) {
      enemyPlaces.push(freePlaces.pop()!);
    }

    for (const place of enemyPlaces) {
      this.spawnEnemyLater(place.x, place.y, room);
    }
  }

  spawnEnemyLater(x: number, y: number, room: RoomData): void {
    room.enemiesComing++;
    const mark = this.add.ellipse(x, y + 4, 12, 5, 0x8a1a2c).setDepth(2);
    this.time.delayedCall(SPAWN.delay, () => {
      mark.destroy();
      room.enemiesComing--;
      this.spawnEnemy(pickEnemyType(this.run.floor), x, y, room.index);
    });
  }

  spawnEnemy(type: EnemyType, x: number, y: number, roomIndex: number): Enemy {
    const enemy = createEnemy(type, this, x, y);
    if (this.run.floor >= ELITE.fromFloor && this.boss === null && Math.random() < ELITE.chance) {
      enemy.makeElite();
    }
    this.addEnemy(enemy, roomIndex, type);
    return enemy;
  }

  addEnemy(enemy: Enemy, roomIndex: number, type: string): void {
    enemy.roomIndex = roomIndex;
    enemy.type = type;
    this.enemies.add(enemy);
  }

  summonSkeletons(boss: Boss): void {
    let skeletonsAlive = 0;
    for (const child of this.enemies.getChildren()) {
      if (child instanceof Skeleton && !child.dead) {
        skeletonsAlive++;
      }
    }
    const room = this.floor.rooms[boss.roomIndex];
    const howMany = Math.min(2, BOSS.maxMinions - skeletonsAlive);
    for (let i = 0; i < howMany; i++) {
      let x = boss.x - 28;
      if (i === 1) {
        x = boss.x + 28;
      }
      x = Phaser.Math.Clamp(x, room.x + 40, room.x + ROOM_W - 40);
      const y = Phaser.Math.Clamp(boss.y + 20, room.y + 40, room.y + ROOM_H - 40);
      this.spawnEnemy('skeleton', x, y, boss.roomIndex);
    }
  }

  enemyShot(x: number, y: number, angle: number, texture: string): void {
    const shot = this.shots.create(x, y, texture) as Img;
    shot.setDepth(13);
    (shot.body as Body).setCircle(3, 1, 1);
    this.physics.velocityFromRotation(angle, SHOT.speed, (shot.body as Body).velocity);
    this.time.delayedCall(5000, () => this.removeShot(shot));
    this.playSfx('shoot', 0.25);
  }

  removeShot(shot: Img): void {
    if (shot.active) {
      shot.destroy();
    }
  }

  clearShots(): void {
    const all = this.shots.getChildren().slice();
    for (const shot of all) {
      shot.destroy();
    }
  }

  clearRoom(room: RoomData): void {
    room.active = false;
    room.cleared = true;
    this.setRoomDoors(room, false);
    this.playSfx('door');
    this.clearShots();

    if (room.isBoss && this.run.floor >= FLOORS) {
      return;
    }

    const tile = this.floor.centerFreeTile(room);
    const center = this.worldPos(room, tile.col, tile.row);

    if (room.challenge) {
      this.createChest(center.x, center.y, false);
      for (let i = 0; i < CHALLENGE.coins; i++) {
        this.spawnPickup('coin', center.x - 21 + i * 14, center.y + 16);
      }
      this.toast('Wyzwanie ukończone! Nagroda czeka', '#fee761');
    } else if (room.isLast) {
      this.spawnStairs(center.x, center.y);
    } else {
      this.toast('Pokój oczyszczony', '#c0ffb0');
    }

    const lowHp = this.run.hp <= this.run.maxHp * MERCY.lowHpRatio;
    if (lowHp && Math.random() < MERCY.roomHeartChance) {
      if (room.isLast || room.challenge) {
        this.spawnPickup('heart', this.player.x, this.player.y);
      } else {
        this.spawnPickup('heart', center.x, center.y);
      }
    }
    this.syncHud();
  }

  spawnStairs(x: number, y: number): void {
    this.stairs = this.add.image(x, y, 'tiles', FRAMES.stairs).setDepth(1);
    this.toast('Pojawiły się schody w dół!', '#fee761');
    this.time.delayedCall(800, () => {
      this.stairsReady = true;
    });
  }

  hurtPlayer(damage: number, fromX: number, fromY: number): void {
    if (this.leaving) {
      return;
    }
    const gotHurt = this.player.hurt(damage, fromX, fromY, this.time.now);
    if (!gotHurt) {
      return;
    }
    this.playSfx('hurt');
    this.floatingText(this.player.x, this.player.y - 8, '-' + damage / 2 + ' ♥', '#ff5050');
    this.syncHud();
    if (this.run.hp <= 0) {
      this.gameOver();
    }
  }

  updateTraps(time: number): void {
    this.traps.update(time);
    const trap = this.traps.findHit(time, this.player);
    if (trap !== null) {
      this.hurtPlayer(1, trap.image.x, trap.image.y);
    }
  }

  onEnemyKilled(enemy: Enemy): void {
    this.run.kills++;
    this.run.killScore = this.run.killScore + enemy.score;
    this.playSfx('enemyDeath');
    this.floatingText(enemy.x, enemy.y - 12, '+' + enemy.score, '#c0ffb0');

    const now = this.time.now;
    if (now - this.lastKillTime < COMBO.window) {
      this.combo++;
    } else {
      this.combo = 1;
    }
    this.lastKillTime = now;
    if (this.combo >= COMBO.min) {
      const bonus = this.combo * COMBO.bonus;
      this.run.killScore = this.run.killScore + bonus;
      this.ui().showCombo(this.combo, bonus);
    }

    if (enemy instanceof Boss) {
      this.bossDefeated();
      return;
    }

    if (enemy instanceof SlimeQueen) {
      this.ui().hideBossBar();
      this.toast(QUEEN.name + ' – pokonano!', '#fee761');
      this.dropCoins(enemy.x, enemy.y, 5);
      this.spawnPickup('heart', enemy.x, enemy.y + 10);
    } else if (enemy.elite) {
      this.dropCoins(enemy.x, enemy.y, 3);
      if (Math.random() < 0.5) {
        this.spawnPickup('heart', enemy.x, enemy.y + 7);
      }
    } else {
      const roll = Math.random();
      if (roll < DROPS.heartChance) {
        this.spawnPickup('heart', enemy.x, enemy.y);
      } else if (roll < DROPS.heartChance + DROPS.coinChance) {
        this.spawnPickup('coin', enemy.x, enemy.y);
      }
    }
    this.syncHud();
  }

  dropCoins(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.spawnPickup('coin', x + (i - (count - 1) / 2) * 8, y);
    }
  }

  playerAttack(time: number): void {
    const player = this.player;
    if (!player.canAttack(time)) {
      return;
    }
    player.lastAttackTime = time;
    this.playSfx('swing');

    const hero = CLASSES[this.run.classId];
    const direction = this.getAttackDirection(hero.ranged || this.attackWithMouse);

    if (hero.ranged) {
      this.shootBolt(direction.x, direction.y);
      return;
    }

    const reach = this.run.attackRange;
    const centerX = player.x + direction.x * (6 + reach / 2);
    const centerY = player.y + 2 + direction.y * (6 + reach / 2);
    let width = hero.arcWidth;
    let height = hero.arcWidth;
    if (Math.abs(direction.x) > 0.1) width = reach + 4;
    if (Math.abs(direction.y) > 0.1) height = reach + 4;
    const hitArea = new Phaser.Geom.Rectangle(centerX - width / 2, centerY - height / 2, width, height);

    this.showWeapon(hero.weapon, direction.x, direction.y);

    for (const child of this.chests.getChildren()) {
      const chest = child as Img;
      if (Phaser.Geom.Rectangle.Overlaps(hitArea, chest.getBounds())) {
        this.hitChest(chest);
      }
    }

    const shots = this.shots.getChildren().slice();
    for (const child of shots) {
      const shot = child as Img;
      if (hitArea.contains(shot.x, shot.y)) {
        this.removeShot(shot);
      }
    }

    const enemies = this.enemies.getChildren().slice();
    for (const child of enemies) {
      const enemy = child as Enemy;
      if (enemy.dead || !enemy.active) {
        continue;
      }
      const enemyArea = new Phaser.Geom.Rectangle(enemy.body.x, enemy.body.y, enemy.body.width, enemy.body.height);
      if (Phaser.Geom.Rectangle.Overlaps(hitArea, enemyArea)) {
        this.damageEnemy(enemy, player.x, player.y);
      }
    }
  }

  damageEnemy(enemy: Enemy, fromX: number, fromY: number): void {
    this.floatingText(enemy.x, enemy.y - 8, '' + this.run.damage, '#ffffff');
    this.playSfx('hit');
    enemy.takeHit(this.run.damage, fromX, fromY);
  }

  showWeapon(frame: number, directionX: number, directionY: number): void {
    if (this.weapon) {
      this.weapon.destroy();
    }
    const weapon = this.add.image(this.player.x, this.player.y + 1, 'tiles', frame);
    weapon.setOrigin(0.5, 0.9);
    weapon.setDepth(12);
    weapon.setRotation(Math.atan2(directionY, directionX) + Math.PI / 2);
    this.weapon = weapon;
    this.time.delayedCall(150, () => {
      weapon.destroy();
      if (this.weapon === weapon) {
        this.weapon = null;
      }
    });
  }

  getAttackDirection(useMouse: boolean): { x: number; y: number } {
    const player = this.player;
    const pointer = this.input.activePointer;
    if (useMouse && (pointer.x !== 0 || pointer.y !== 0)) {
      const world = pointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
      const dx = world.x - player.x;
      const dy = world.y - player.y;
      const length = Math.sqrt(dx * dx + dy * dy);
      if (length > 2) {
        player.facingX = dx / length;
        player.facingY = dy / length;
        player.setFlipX(dx < 0);
      }
    }
    return { x: player.facingX, y: player.facingY };
  }

  shootBolt(directionX: number, directionY: number): void {
    const player = this.player;
    this.showWeapon(CLASSES.mage.weapon, directionX, directionY);

    const bolt = this.bolts.create(player.x + directionX * 8, player.y + 2 + directionY * 8, 'bolt') as Img;
    bolt.setDepth(13);
    const body = bolt.body as Body;
    body.setCircle(3);
    body.setVelocity(directionX * BOLT.speed, directionY * BOLT.speed);

    const distance = BOLT.baseDistance + this.run.attackRange * BOLT.distancePerRange;
    const flyTime = (distance / BOLT.speed) * 1000;
    this.time.delayedCall(flyTime, () => this.removeShot(bolt));
  }

  boltHitEnemy(bolt: Img, enemy: Enemy): void {
    if (!bolt.active || enemy.dead) {
      return;
    }
    this.removeShot(bolt);
    this.damageEnemy(enemy, this.player.x, this.player.y);
  }

  spawnPickup(kind: string, x: number, y: number): void {
    const item = this.pickups.create(x, y, kind) as Img;
    item.setData('kind', kind);
    item.setDepth(3);
    const body = item.body as Body;
    body.setAllowGravity(false);
    body.setImmovable(true);
  }

  moveCoinsToPlayer(): void {
    for (const child of this.pickups.getChildren()) {
      const item = child as Img;
      if (item.getData('kind') === 'coin' && this.isNearPlayer(item.x, item.y, 30)) {
        this.physics.moveToObject(item, this.player, 150);
      }
    }
  }

  collect(item: Img): void {
    if (!item.active) {
      return;
    }
    if (item.getData('kind') === 'heart') {
      if (this.run.hp >= this.run.maxHp) {
        return;
      }
      this.player.heal(2);
      this.floatingText(item.x, item.y - 6, '+1 ♥', '#ff8080');
      this.playSfx('chest');
    } else {
      this.run.coins++;
      this.run.gold++;
      this.floatingText(item.x, item.y - 6, '+1 zł', '#fee761');
      this.playSfx('coin');
    }
    item.destroy();
    this.syncHud();
  }

  updateHint(): void {
    const pressed = this.usePressed;
    this.usePressed = false;

    for (const child of this.chests.getChildren()) {
      const chest = child as Img;
      if (chest.getData('opened') || !this.isNearPlayer(chest.x, chest.y, 22)) {
        continue;
      }
      if (chest.getData('cursed')) {
        this.showHint(chest.x, chest.y, 'Przeklęta: −1 ♥, 2 ulepszenia\nE – otwórz', '#d090ff');
      } else {
        this.showHint(chest.x, chest.y, 'E – otwórz', '#fee761');
      }
      if (pressed) {
        this.openChest(chest);
      }
      return;
    }

    if (this.shop) {
      for (const item of this.shop.items) {
        if (!this.isNearPlayer(item.image.x, item.image.y, 18)) {
          continue;
        }
        let color = '#fee761';
        if (this.run.gold < item.price) {
          color = '#ff7070';
        }
        this.showHint(item.image.x, item.image.y, item.name + '\nE – kup za ' + item.price + ' zł', color);
        if (pressed) {
          this.buyItem(item);
        }
        return;
      }
    }

    this.hint.setVisible(false);
  }

  showHint(x: number, y: number, text: string, color: string): void {
    this.hint.setText(text);
    this.hint.setColor(color);
    this.hint.setVisible(true);
    const view = this.cameras.main.worldView;
    const halfWidth = this.hint.width / 2 + 2;
    const hintX = Phaser.Math.Clamp(x, view.x + halfWidth, view.right - halfWidth);
    if (y - view.y < 3 * TILE) {
      this.hint.setOrigin(0.5, 0);
      this.hint.setPosition(hintX, y + 9);
    } else {
      this.hint.setOrigin(0.5, 1);
      this.hint.setPosition(hintX, y - 9);
    }
  }

  buyItem(item: ShopItem): void {
    if (!this.shop) {
      return;
    }
    if (this.run.gold < item.price) {
      this.floatingText(item.image.x, item.image.y - 12, 'Za mało złota!', '#ff7070');
      this.playSfx('hurt', 0.3);
      return;
    }
    this.run.gold = this.run.gold - item.price;
    if (item.type === 'heal') {
      this.player.heal(2);
    } else if (item.type === 'upgrade') {
      this.giveUpgrade(item.image.x, item.image.y);
    } else {
      addMaxHeart(this.run);
    }
    this.floatingText(item.image.x, item.image.y - 12, item.name, '#7fffd4');
    this.playSfx('chest');
    this.shop.remove(item);
    this.syncHud();
  }

  hitChest(chest: Img): void {
    if (!chest.getData('cursed')) {
      this.openChest(chest);
    }
  }

  openChest(chest: Img): void {
    if (chest.getData('opened')) {
      return;
    }
    chest.setData('opened', true);
    chest.setFrame(FRAMES.chestOpen);
    chest.clearTint();
    this.playSfx('chest');
    this.giveUpgrade(chest.x, chest.y);

    if (chest.getData('cursed')) {
      this.run.hp = this.run.hp - CURSE.cost;
      if (this.run.hp < 1) {
        this.run.hp = 1;
      }
      this.giveUpgrade(chest.x, chest.y - 8);
      this.toast('Klątwa! −1 ♥', '#d090ff');
    }
    this.syncHud();
  }

  giveUpgrade(x: number, y: number): void {
    const name = applyRandomUpgrade(this.run);
    this.floatingText(x, y - 10, name, '#7fffd4');
    this.toast('Ulepszenie: ' + name, '#7fffd4');
    this.syncHud();
  }

  floatingText(x: number, y: number, text: string, color: string): void {
    const label = this.add.text(x, y, text, textStyle(7, color)).setOrigin(0.5).setDepth(20);
    this.time.delayedCall(700, () => {
      label.destroy();
    });
  }

  roomHasChest(room: RoomData): boolean {
    for (const child of this.chests.getChildren()) {
      const chest = child as Img;
      if (!chest.getData('opened') && this.floor.roomAt(chest.x, chest.y) === room.index) {
        return true;
      }
    }
    return false;
  }

  getChests() : Img[] {
    return (this.chests.getChildren() as Img[]).filter(chest =>
      !chest.getData('opened') &&
      this.floor.roomAt(chest.x, chest.y)
    )
  }

  chestInArea(chest: Img, view: Phaser.Geom.Rectangle, left: number, right: number, bottom: number): boolean {
    const cx = chest.x - view.x;
    const cy = chest.y - view.y;
    const hw = chest.displayWidth / 2;
    const hh = chest.displayHeight / 2;
    return cx + hw > left && cx - hw < right && cy - hh < bottom;
  }

  enemiesInArea(enemy: Img, view: Phaser.Geom.Rectangle, left: number, right: number, bottom: number): boolean {
    const ex = enemy.x - view.x;
    const ey = enemy.y - view.y;
    const hw = enemy.displayWidth / 2;
    const hh = enemy.displayHeight / 2;
    return ex + hw > left && ex - hw < right && ey - hh < bottom;
  }
  getEnemies() : Img[] {
    return (this.enemies.getChildren() as Img[]).filter(enemie =>
      this.floor.roomAt(enemie.x, enemie.y)
    )
  }

  /* 
  roomChestPossitionX(room: RoomData): number {
    for (const child of this.chests.getChildren()) {
        
    }
  }
  */

  nextFloor(): void {
    if (this.leaving) {
      return;
    }
    this.leaving = true;
    this.player.body.setVelocity(0, 0);
    this.playSfx('stairs');
    this.cameras.main.fadeOut(500);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.run.floor++;
      this.player.heal(MERCY.stairsHeal);
      this.scene.restart({ run: this.run, rested: true });
    });
  }

  bossDefeated(): void {
    this.leaving = true;
    this.ui().hideBossBar();
    const enemies = this.enemies.getChildren().slice();
    for (const enemy of enemies) {
      enemy.destroy();
    }
    this.clearShots();
    this.player.body.setVelocity(0, 0);
    this.toast(BOSS.name + ' – pokonano!', '#fee761');
    this.time.delayedCall(1500, () => this.endRun('VictoryScene'));
  }

  gameOver(): void {
    if (this.player.dead) {
      return;
    }
    this.leaving = true;
    this.player.die();
    this.physics.pause();
    this.time.delayedCall(1200, () => this.endRun('GameOverScene'));
  }

  endRun(sceneName: string): void {
    this.cameras.main.fadeOut(500);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.stop('UIScene');
      this.scene.start(sceneName, { run: this.run });
    });
  }
}
