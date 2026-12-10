import Phaser from 'phaser';
type R = Phaser.GameObjects.Rectangle; type T = Phaser.GameObjects.Text;
export const ROLES = [{ n: 'Щит', c: 0x5b8def }, { n: 'Стрелок', c: 0xe5a23b }, { n: 'Разведчик', c: 0x59c9a5 }];
const NONE = 3;
const TASKS = [{ label: 'Тяжёлые ворота', role: 0, y: 380, w: 40, h: 100 },
  { label: 'Цель на высоте', role: 1, y: 290, w: 30, h: 30 }, { label: 'Тёмный рычаг', role: 2, y: 410, w: 20, h: 30 }];
const txt = (s: Phaser.Scene, x: number, y: number, t: string) =>
  s.add.text(x, y, t, { fontFamily: 'Georgia', fontSize: '14px', color: '#eadfc8' }).setOrigin(0.5);
// Командир: каждому бойцу назначается роль, задачу решает подходящая роль.
export class Squad {
  readonly members: { r: R; t: T; role: number; x0: number }[];
  private tasks: { r: R; x: number; role: number; label: string }[];
  private busy = false; readonly flagX: number;
  constructor(private s: Phaser.Scene, xs: number[], taskXs: number[], flagX: number,
    private say: (t: string) => void, private onDone: () => void) {
    this.flagX = flagX;
    this.members = xs.map((x) => ({ r: s.add.rectangle(x, 398, 30, 52, 0x8a8a92, 0), t: txt(s, x, 350, 'роль: —'), role: NONE, x0: x }));
    this.members.forEach(m => {
      const art = s.add.sprite(m.r.x, m.r.y + 26, 'hero-idle-rig').setOrigin(.5, 1).setScale(.48).setTint(0x9eb7d5);
      let lastX = m.r.x;
      m.r.on('echo-action', (action: string) => { if (action === 'attack') art.play('hero-attack-rig'); });
      const sync = () => {
        const moving = Math.abs(m.r.x - lastX) > .1;
        if (moving) art.setFlipX(m.r.x < lastX);
        lastX = m.r.x;
        art.setPosition(m.r.x, m.r.y + 26);
        if (art.anims.currentAnim?.key === 'hero-attack-rig' && art.anims.isPlaying) return;
        const mode = m.r.y < 395 ? 'jump' : moving ? 'walk' : 'idle';
        art.play(`hero-${mode}-rig`, true);
      };
      s.events.on('update', sync);
      s.events.once('shutdown', () => s.events.off('update', sync));
    });
    this.tasks = TASKS.map((k, i) => {
      txt(s, taskXs[i], 330 - (k.role === 1 ? 70 : 0), k.label);
      s.add.text(taskXs[i],k.y,['♜','◎','⚙'][i],{fontSize:'38px',color:'#e4c78d'}).setOrigin(.5);
      return { r: s.add.rectangle(taskXs[i], k.y, k.w, k.h, 0x6b6470, .15).setStrokeStyle(2,0xc5a56a), x: taskXs[i], role: k.role, label: k.label };
    });
    s.add.rectangle(flagX, 390, 4, 80, 0xe0b25c); s.add.triangle(flagX+20,365,0,0,38,12,0,28,0x9e343e).setStrokeStyle(1,0xe0b25c); txt(s, flagX, 335, 'Приказ (E)');
  }
  nearMember(x: number) {
    if (this.busy) return;
    return this.members.reduce<(typeof this.members)[number] | undefined>((nearest, member) => {
      const distance = Math.abs(member.r.x - x);
      return distance < (nearest ? Math.abs(nearest.r.x - x) : 45) ? member : nearest;
    }, undefined);
  }
  cycle(m: { r: R; t: T; role: number }) {
    m.role = (m.role + 1) % 4;
    m.r.setFillStyle(m.role === NONE ? 0x8a8a92 : ROLES[m.role].c);
    m.t.setText(m.role === NONE ? 'роль: —' : ROLES[m.role].n);
  }
  send() {
    if (this.busy) return;
    if (this.members.some((m) => m.role === NONE)) { this.say('Назначь роль каждому бойцу: подойди к нему и нажми E.'); return; }
    this.busy = true;
    this.members.forEach((m) => { const t = this.tasks[m.role]; this.s.tweens.add({ targets: [m.r, m.t], x: t.x - 35 + (m.x0 % 7), duration: 900 }); });
    this.s.time.delayedCall(1100, () => {
      const missing = this.tasks.filter((t) => !this.members.some((m) => m.role === t.role));
      if (!missing.length) { this.tasks.forEach((t) => t.r.setFillStyle(0x59c9a5)); this.say('Отряд справился.'); this.onDone(); return; }
      missing.forEach((t) => t.r.setFillStyle(0xb44a4a));
      this.say(`Не справились: ${missing.map((t) => t.label.toLowerCase()).join(', ')}. Подумай, кому какая роль подходит.`);
      this.s.time.delayedCall(1300, () => {
        this.members.forEach((m) => this.s.tweens.add({ targets: [m.r, m.t], x: m.x0, duration: 600 }));
        this.tasks.forEach((t) => t.r.setFillStyle(0x6b6470));
        this.s.time.delayedCall(600, () => { this.busy = false; });
      });
    });
  }
}
