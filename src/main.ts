import Phaser from 'phaser';
import { SCREEN, setScreenHeight } from './config';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import { LobbyScene } from './scenes/LobbyScene';
import { UpgradeScene } from './scenes/UpgradeScene';
import { RES } from './ui/widgets';

// 기기 화면비에 맞춰 세로 길이를 늘린다 (16:9 ~ 약 20:9). 가로 720 기준.
const parent = document.getElementById('game')!;
const aspect = parent.clientHeight / Math.max(1, parent.clientWidth);
setScreenHeight(Math.round(Phaser.Math.Clamp(SCREEN.w * aspect, 1280, 1600)));

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent,
  backgroundColor: '#0b1220',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: SCREEN.w * RES,
    height: SCREEN.h * RES,
  },
  scene: [BootScene, LobbyScene, UpgradeScene, GameScene],
});

// 디버깅·자동 검증용
(window as unknown as { __game: Phaser.Game }).__game = game;
