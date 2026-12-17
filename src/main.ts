import Phaser from 'phaser';
import { SCREEN } from './config';
import { GameScene } from './scenes/GameScene';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#0b0a12',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: SCREEN.w,
    height: SCREEN.h,
  },
  scene: [GameScene],
});

// 디버깅·자동 검증용
(window as unknown as { __game: Phaser.Game }).__game = game;
