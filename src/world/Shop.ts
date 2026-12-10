import Phaser from 'phaser';
import { SHOP } from '../config';
import { FRAMES } from '../assets-map';
import { textStyle } from '../ui';
import type { RoomData } from './Floor';

export interface ShopItem {
  name: string;
  price: number;
  type: string;
  image: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
}

export class Shop {
  items: ShopItem[] = [];
  scene: Phaser.Scene;

  constructor(scene: Phaser.Scene, room: RoomData) {
    this.scene = scene;
    const x = room.x + 104;
    const y = room.y + 116;
    scene.add.image(x, y, 'tiles', FRAMES.merchant).setDepth(3);
    scene.add.image(x - 16, y, 'torch').setDepth(3);

    const itemY = y + 26;
    this.addItem(x - 28, itemY, 'Mikstura +1 ♥', SHOP.heal, 'heal', scene.add.image(0, 0, 'tiles', FRAMES.potionRed));
    this.addItem(x, itemY, 'Eliksir ulepszenia', SHOP.upgrade, 'upgrade', scene.add.image(0, 0, 'tiles', FRAMES.potionGreen));
    this.addItem(x + 28, itemY, '+1 max ♥', SHOP.maxHp, 'maxHeart', scene.add.image(0, 0, 'heart'));
  }

  addItem(x: number, y: number, name: string, price: number, type: string, image: Phaser.GameObjects.Image): void {
    image.setPosition(x, y);
    image.setDepth(3);
    const label = this.scene.add.text(x, y + 8, price + ' zł', textStyle(5, '#fee761')).setOrigin(0.5, 0).setDepth(3);
    this.items.push({ name: name, price: price, type: type, image: image, label: label });
  }

  remove(item: ShopItem): void {
    item.image.destroy();
    item.label.destroy();
    const index = this.items.indexOf(item);
    this.items.splice(index, 1);
  }
}
