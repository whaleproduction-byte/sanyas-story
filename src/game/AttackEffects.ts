import Phaser from 'phaser';
import type { EnemyKind } from '../data/campaign';

export function drawThreat(graphics: Phaser.GameObjects.Graphics, kind: EnemyKind, x: number, floor: number, width: number, progress: number) {
  const color = kind === 'python' ? 0x63ff63 : kind === 'golem' ? 0xde8aff : 0xff9a73;
  const boss = kind === 'python' || kind === 'golem';
  const alpha = (boss ? .58 : .34) + progress * (boss ? .38 : .45);
  const height = boss ? 23 : 15;
  if (boss) graphics.fillStyle(color, .18).fillEllipse(x, floor, width + 10, height + 12);
  graphics.fillStyle(color, alpha * (boss ? .46 : .2)).fillEllipse(x, floor, width, height);
  graphics.lineStyle(boss ? 3 : 2, color, alpha).strokeEllipse(x, floor, width, height);
  if (kind === 'python') {
    graphics.lineStyle(2, color, alpha);
    graphics.beginPath();
    for (let point = 0; point <= 24; point++) {
      const step = point / 24;
      const px = x + (step - .5) * width;
      const py = floor - 3 + Math.sin(step * 12 - progress * 9) * 5;
      if (point === 0) graphics.moveTo(px, py);
      else graphics.lineTo(px, py);
    }
    graphics.strokePath();
  }
  if (kind === 'golem') {
    for (let ring = 1; ring <= 3; ring++) {
      graphics.lineStyle(1.5, color, alpha * .77);
      graphics.strokeEllipse(x, floor, width * ring / 3, 5 + ring * 3);
    }
  }
}

export function playBossImpact(scene: Phaser.Scene, kind: 'python' | 'golem', x: number, floor: number, halfWidth: number, face: number) {
  const art = scene.add.graphics().setPosition(x, floor).setDepth(6);
  const frame = { progress: 0 };
  const poison = kind === 'python';
  const color = poison ? 0x97ff82 : 0xf0b1ff;
  scene.tweens.add({
    targets: frame,
    progress: 1,
    duration: poison ? 340 : 570,
    onUpdate: () => {
      const t = frame.progress;
      art.clear();
      if (poison) {
        for (let ribbon = 0; ribbon < 3; ribbon++) {
          art.lineStyle(7 - ribbon * 2, color, (1 - t) * (.95 - ribbon * .15));
          art.beginPath();
          for (let i = 0; i <= 20; i++) {
            const step = i / 20;
            const offset = (Math.min(1, t * 1.7) * step - .48) * 2 * halfWidth * face;
            const height = -8 - (1 - t) * Math.sin(step * Math.PI) * (26 - ribbon * 6) +
              Math.sin(step * 12 - t * 9 + ribbon) * 4;
            if (i === 0) art.moveTo(offset, height);
            else art.lineTo(offset, height);
          }
          art.strokePath();
        }
      } else {
        for (let ring = 0; ring < 3; ring++) {
          const size = Math.max(.03, t - ring * .15);
          art.lineStyle(4 - ring * .5, color, 1 - t);
          art.strokeEllipse(0, 0, halfWidth * 2 * size, 22 * size);
        }
      }
    },
    onComplete: () => art.destroy(),
  });
  for (let i = 0; i < (poison ? 12 : 17); i++) {
    const offset = Phaser.Math.FloatBetween(-halfWidth * .85, halfWidth * .85);
    const particle = poison
      ? scene.add.circle(x + offset, floor - 7, Phaser.Math.Between(2, 4), color, .8)
      : scene.add.triangle(x + offset, floor, 0, 9, 5, 0, 10, 9, i % 2 ? color : 0x64506f, .9);
    particle.setDepth(6);
    scene.tweens.add({
      targets: particle, x: x + offset * 1.2, y: floor - Phaser.Math.Between(8, poison ? 22 : 61),
      alpha: 0, angle: Phaser.Math.Between(-100, 100), duration: Phaser.Math.Between(220, 540),
      ease: 'Quad.Out', onComplete: () => particle.destroy(),
    });
  }
}
