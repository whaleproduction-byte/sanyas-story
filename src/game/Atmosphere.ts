import Phaser from 'phaser';

type Light = [number, number, number, number, 'fire' | 'lamp' | 'lava'];
const rooms: Light[][] = [
  [[285,340,43,0xff963f,'fire'], [572,338,40,0xffa140,'fire'], [769,248,23,0xffaa61,'fire'], [932,247,23,0xffaa61,'fire']],
  [[176,140,41,0xffa841,'lamp'], [532,146,34,0xffb355,'lamp'], [650,127,42,0xffa141,'lamp'], [929,200,25,0xffad5b,'lamp']],
  [[122,167,43,0x68ff71,'lamp'], [650,211,28,0x9cff73,'lamp'], [767,208,27,0x88ff77,'lamp'], [928,209,26,0x88ff77,'lamp']],
  [[323,299,48,0xff8731,'fire'], [399,357,57,0xff682a,'lava'], [525,280,31,0xff8238,'lava'], [635,309,38,0xff752c,'lava'], [770,227,22,0xffa05d,'fire']],
];

export function animateRoom(scene: Phaser.Scene, level: number) {
  for (const [x, y, size, color, kind] of rooms[level]) {
    const glow = scene.add.ellipse(x, y, size * 2.2, size * 2.2, color, .055).setDepth(-8).setBlendMode(Phaser.BlendModes.ADD);
    const core = scene.add.ellipse(x, y, size, size * .72, color, .11).setDepth(-8).setBlendMode(Phaser.BlendModes.ADD);
    scene.tweens.add({
      targets: [glow, core], alpha: { from: .045, to: kind === 'lava' ? .19 : .23 },
      scale: { from: .82, to: 1.22 }, duration: Phaser.Math.Between(250, 660), ease: 'Sine.InOut',
      delay: Phaser.Math.Between(0, 340), yoyo: true, repeat: -1,
    });
    if (kind === 'lamp') continue;
    for (let i = 0; i < (kind === 'lava' ? 8 : 10); i++) {
      const startX = x + Phaser.Math.Between(-12, 12);
      const startY = y + Phaser.Math.Between(-9, 12);
      const streak = scene.add.ellipse(startX, startY, kind === 'lava' ? 2 : 3, kind === 'lava' ? 15 : 4,
        i % 3 ? color : 0xffe6a3, .7).setDepth(-7).setBlendMode(Phaser.BlendModes.ADD);
      scene.tweens.add({
        targets: streak, x: startX + Phaser.Math.Between(-12, 12),
        y: startY + (kind === 'lava' ? 1 : -1) * Phaser.Math.Between(19, 51),
        alpha: { from: .82, to: 0 }, scaleX: { from: 1, to: .25 },
        duration: Phaser.Math.Between(560, 1100), delay: i * 95, repeat: -1,
      });
    }
  }
}
