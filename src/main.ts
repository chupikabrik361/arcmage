import { RES } from './gfx/render';
import Phaser from 'phaser';
import './style.css';
import { platform } from './platform';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { GameScene } from './scenes/GameScene';
import { UIScene } from './scenes/UIScene';
import { GameOverScene } from './scenes/GameOverScene';
import { initDebug } from './ui/debug';

platform.init();

/**
 * Виртуальное разрешение: короткая сторона фиксирована (пиксели остаются крупными и одинаковыми
 * на всех телефонах), длинная подстраивается под соотношение сторон экрана.
 */
function computeSize() {
  const vw = window.innerWidth || 360, vh = window.innerHeight || 640;
  if (vh >= vw) {
    const w = 360;
    return { w: w * RES, h: Math.round(Phaser.Math.Clamp((w * vh) / vw, 480, 860)) * RES };
  }
  const h = 420;
  return { w: Math.round(Phaser.Math.Clamp((h * vw) / vh, 420, 900)) * RES, h: h * RES };
}

const size = computeSize();
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#060609',
  pixelArt: true,
  roundPixels: true,
  antialias: false,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: size.w,
    height: size.h,
  },
  input: { activePointers: 3 },
  render: { powerPreference: 'high-performance', batchSize: 4096 },
  fps: { target: 60 },
  scene: [BootScene, MenuScene, GameScene, UIScene, GameOverScene],
});

platform.onResize(() => {
  const s = computeSize();
  if (s.w !== game.scale.width || s.h !== game.scale.height) game.scale.setGameSize(s.w, s.h);
  else game.scale.refresh();
});
platform.onVisibilityChange((hidden) => game.events.emit('app-hidden', hidden));

initDebug(game);

// для отладки из консоли
(window as unknown as { game: Phaser.Game }).game = game;
