import Phaser from 'phaser';
import { HeroId, MonsterId } from '../config';

// 도형으로 그리는 캐릭터. 전장과 카드·로비에서 같이 쓴다.

type G = Phaser.GameObjects.Graphics;

function eyes(g: G, x: number, y: number, r: number, color = 0x1a1028) {
  g.fillStyle(color, 1);
  g.fillCircle(x - r * 0.36, y - r * 0.12, Math.max(1.5, r * 0.17));
  g.fillCircle(x + r * 0.36, y - r * 0.12, Math.max(1.5, r * 0.17));
}

export function drawMonster(g: G, id: MonsterId, x: number, y: number, r: number, color: number, t = 0) {
  g.fillStyle(color, 1);
  switch (id) {
    case 'bats': {
      const flap = Math.sin(t * 18 + x) * r * 0.35;
      g.fillTriangle(x - r * 0.5, y, x - r * 1.7, y - r * 0.7 + flap, x - r * 1.1, y + r * 0.6);
      g.fillTriangle(x + r * 0.5, y, x + r * 1.7, y - r * 0.7 + flap, x + r * 1.1, y + r * 0.6);
      g.fillCircle(x, y, r);
      eyes(g, x, y, r, 0xfff1a8);
      break;
    }
    case 'brute': {
      g.fillCircle(x, y, r);
      g.fillStyle(0x1a1028, 1);
      g.fillCircle(x - r * 0.38, y - r * 0.15, r * 0.24);
      g.fillCircle(x + r * 0.38, y - r * 0.15, r * 0.24);
      g.fillRect(x - r * 0.45, y + r * 0.38, r * 0.9, r * 0.14);
      g.fillStyle(color, 1);
      for (let i = -1; i <= 1; i++) g.fillRect(x + i * r * 0.3 - r * 0.05, y + r * 0.34, r * 0.1, r * 0.22);
      break;
    }
    case 'mage': {
      g.fillTriangle(x, y - r * 1.9, x - r * 0.95, y - r * 0.35, x + r * 0.95, y - r * 0.35);
      g.fillCircle(x, y, r);
      eyes(g, x, y + r * 0.1, r, 0xf4fff8);
      break;
    }
    case 'bomber': {
      g.fillCircle(x, y, r);
      g.fillStyle(0xffe27a, 1);
      g.fillCircle(x + r * 0.7, y - r * 1.1, r * (0.28 + 0.1 * Math.sin(t * 20)));
      g.lineStyle(2, 0x5a3a1a, 1);
      g.lineBetween(x + r * 0.3, y - r * 0.8, x + r * 0.7, y - r * 1.1);
      eyes(g, x, y, r);
      break;
    }
    case 'totem': {
      g.fillRoundedRect(x - r * 0.75, y - r * 1.2, r * 1.5, r * 2.3, r * 0.3);
      g.fillStyle(0x1a1028, 1);
      g.fillRect(x - r * 0.45, y - r * 0.75, r * 0.3, r * 0.3);
      g.fillRect(x + r * 0.15, y - r * 0.75, r * 0.3, r * 0.3);
      g.fillRect(x - r * 0.4, y + r * 0.1, r * 0.8, r * 0.2);
      break;
    }
  }
}

export function drawHero(g: G, id: HeroId, x: number, y: number, r: number, color: number) {
  g.fillStyle(color, 1);
  g.fillCircle(x, y, r);
  g.lineStyle(3, 0xffffff, 0.9);
  g.strokeCircle(x, y, r);
  eyes(g, x, y, r);
  g.fillStyle(0xffffff, 1);
  if (id === 'knight') {
    // 투구 장식
    g.fillTriangle(x, y - r * 1.75, x - r * 0.3, y - r * 0.9, x + r * 0.3, y - r * 0.9);
  } else if (id === 'ranger') {
    // 두건
    g.fillStyle(0x2f7a3a, 1);
    g.fillTriangle(x - r, y - r * 0.5, x + r, y - r * 0.5, x + r * 0.2, y - r * 1.6);
  } else {
    // 후광
    g.lineStyle(3, 0xfff3b0, 1);
    g.strokeEllipse(x, y - r * 1.35, r * 1.3, r * 0.45);
  }
}
