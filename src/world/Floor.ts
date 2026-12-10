import Phaser from 'phaser';
import { FLOORS, QUEEN, MIN_ROOMS, MAX_ROOMS, ROOM_COLS, ROOM_ROWS, ROOM_W, ROOM_H } from '../config';
import { ROOM_TEMPLATES, START_ROOM, BOSS_ARENA } from './rooms';

export interface RoomData {
  index: number;
  gx: number;
  gy: number;
  x: number;
  y: number;
  tiles: string[];
  doorUp: boolean;
  doorDown: boolean;
  doorLeft: boolean;
  doorRight: boolean;
  isStart: boolean;
  isLast: boolean;
  isBoss: boolean;
  challenge: boolean;
  wavesLeft: number;
  cleared: boolean;
  active: boolean;
  enemiesComing: number;
  visited: boolean;
}

function makeRoom(index: number, gx: number, gy: number, template: string[]): RoomData {
  return {
    index: index,
    gx: gx,
    gy: gy,
    x: gx * ROOM_W,
    y: gy * ROOM_H,
    tiles: template.slice(),
    doorUp: false,
    doorDown: false,
    doorLeft: false,
    doorRight: false,
    isStart: false,
    isLast: false,
    isBoss: false,
    challenge: false,
    wavesLeft: 0,
    cleared: false,
    active: false,
    enemiesComing: 0,
    visited: false,
  };
}

export class Floor {
  rooms: RoomData[] = [];

  constructor(floorNumber: number) {
    if (floorNumber >= FLOORS) {
      this.rooms.push(makeRoom(0, 0, 0, START_ROOM));
      this.rooms.push(makeRoom(1, 1, 0, BOSS_ARENA));
      this.rooms[1].isBoss = true;
      this.rooms[0].doorRight = true;
      this.rooms[1].doorLeft = true;
    } else {
      this.makeRoomChain(Phaser.Math.Between(MIN_ROOMS, MAX_ROOMS));
      const lastRoom = this.rooms[this.rooms.length - 1];
      if (floorNumber === QUEEN.floor) {
        lastRoom.tiles = BOSS_ARENA.slice();
        lastRoom.isBoss = true;
      }
      const challengeIndex = Phaser.Math.Between(1, this.rooms.length - 2);
      this.rooms[challengeIndex].challenge = true;
    }

    this.rooms[0].isStart = true;
    this.rooms[0].cleared = true;
    this.rooms[0].visited = true;
    this.rooms[this.rooms.length - 1].isLast = true;

    for (const room of this.rooms) {
      this.removeUnusedDoors(room);
      this.fillClosedPlaces(room);
    }
  }

  makeRoomChain(count: number): void {
    let done = false;
    while (!done) {
      this.rooms = [];
      this.rooms.push(makeRoom(0, 0, 0, START_ROOM));
      const templates = Phaser.Utils.Array.Shuffle(ROOM_TEMPLATES.slice());

      for (let i = 1; i < count; i++) {
        const last = this.rooms[i - 1];
        const free: string[] = [];
        if (!this.roomExists(last.gx, last.gy - 1)) free.push('up');
        if (!this.roomExists(last.gx, last.gy + 1)) free.push('down');
        if (!this.roomExists(last.gx - 1, last.gy)) free.push('left');
        if (!this.roomExists(last.gx + 1, last.gy)) free.push('right');
        if (free.length === 0) {
          break;
        }

        const side = Phaser.Utils.Array.GetRandom(free);
        let gx = last.gx;
        let gy = last.gy;
        if (side === 'up') gy--;
        if (side === 'down') gy++;
        if (side === 'left') gx--;
        if (side === 'right') gx++;

        const room = makeRoom(i, gx, gy, templates[(i - 1) % templates.length]);
        if (side === 'up') {
          last.doorUp = true;
          room.doorDown = true;
        }
        if (side === 'down') {
          last.doorDown = true;
          room.doorUp = true;
        }
        if (side === 'left') {
          last.doorLeft = true;
          room.doorRight = true;
        }
        if (side === 'right') {
          last.doorRight = true;
          room.doorLeft = true;
        }
        this.rooms.push(room);
      }

      if (this.rooms.length === count) {
        done = true;
      }
    }
  }

  roomExists(gx: number, gy: number): boolean {
    for (const room of this.rooms) {
      if (room.gx === gx && room.gy === gy) {
        return true;
      }
    }
    return false;
  }

  setTile(room: RoomData, row: number, col: number, letter: string): void {
    const line = room.tiles[row];
    room.tiles[row] = line.substring(0, col) + letter + line.substring(col + 1);
  }

  removeUnusedDoors(room: RoomData): void {
    for (let row = 0; row < ROOM_ROWS; row++) {
      for (let col = 0; col < ROOM_COLS; col++) {
        if (room.tiles[row][col] !== 'D') {
          continue;
        }
        let used = false;
        if (row === 0) used = room.doorUp;
        else if (row === ROOM_ROWS - 1) used = room.doorDown;
        else if (col === 0) used = room.doorLeft;
        else used = room.doorRight;
        if (!used) {
          this.setTile(room, row, col, '#');
        }
      }
    }
  }

  fillClosedPlaces(room: RoomData): void {
    const reached: boolean[][] = [];
    const toVisit: number[][] = [];
    for (let row = 0; row < ROOM_ROWS; row++) {
      reached.push([]);
      for (let col = 0; col < ROOM_COLS; col++) {
        reached[row].push(false);
        if (room.tiles[row][col] === 'D') {
          reached[row][col] = true;
          toVisit.push([row, col]);
        }
      }
    }

    while (toVisit.length > 0) {
      const place = toVisit.pop()!;
      const neighbours = [
        [place[0] + 1, place[1]],
        [place[0] - 1, place[1]],
        [place[0], place[1] + 1],
        [place[0], place[1] - 1],
      ];
      for (const next of neighbours) {
        const row = next[0];
        const col = next[1];
        if (row < 0 || row >= ROOM_ROWS || col < 0 || col >= ROOM_COLS) continue;
        if (room.tiles[row][col] === '#') continue;
        if (reached[row][col]) continue;
        reached[row][col] = true;
        toVisit.push([row, col]);
      }
    }

    for (let row = 0; row < ROOM_ROWS; row++) {
      for (let col = 0; col < ROOM_COLS; col++) {
        if (!reached[row][col]) {
          this.setTile(room, row, col, '#');
        }
      }
    }
  }

  roomAt(x: number, y: number): number {
    const gx = Math.floor(x / ROOM_W);
    const gy = Math.floor(y / ROOM_H);
    for (const room of this.rooms) {
      if (room.gx === gx && room.gy === gy) {
        return room.index;
      }
    }
    return -1;
  }

  centerFreeTile(room: RoomData): { col: number; row: number } {
    const centerCol = 10;
    const centerRow = 5;
    for (let distance = 0; distance < 10; distance++) {
      for (let row = centerRow - distance; row <= centerRow + distance; row++) {
        for (let col = centerCol - distance; col <= centerCol + distance; col++) {
          if (row < 0 || row >= ROOM_ROWS || col < 0 || col >= ROOM_COLS) continue;
          if (room.tiles[row][col] === '.') {
            return { col: col, row: row };
          }
        }
      }
    }
    return { col: centerCol, row: centerRow };
  }
}
