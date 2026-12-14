import { Spell } from './Spell';

/** Пассивка: скорость (в GameScene.recalcStats) и множитель урона электричества (в GameScene.hit). */
export class Overload extends Spell {
  onUpgrade() { this.w.recalcStats(); }
}
