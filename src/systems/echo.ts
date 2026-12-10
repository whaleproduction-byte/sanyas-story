import Phaser from 'phaser';
export type Action = 'jump' | 'attack';
type R = Phaser.GameObjects.Rectangle;
const L = { jump: 'Прыжок', attack: 'Атака' };
// Игрок показывает связку действий, бойцы повторяют её по-настоящему.
export class EchoDrill {
  private rec: Action[] = []; private round = 0; private busy = false;
  constructor(private s: Phaser.Scene, private pupils: R[], private routines: Action[][],
    private say: (t: string) => void, private onStrike: (i: number) => void, private onDone: () => void,
    private onRound: (r: number) => void = () => {}) { this.prompt(); }
  private prompt(prefix = '') {
    const need = this.routines[this.round].map((a) => L[a]).join(' → ');
    this.say(`${prefix}Встань на площадку и покажи: ${need}. Записано: ${this.rec.map((a) => L[a]).join(' → ') || '—'}`);
  }
  record(a: Action) {
    if (this.busy || this.round >= this.routines.length) return;
    const need = this.routines[this.round];
    if (a !== need[this.rec.length]) { this.rec = []; this.prompt('Связка сброшена. '); return; }
    this.rec.push(a);
    if (this.rec.length < need.length) this.prompt(); else this.replay();
  }
  private replay() {
    this.busy = true; this.say('Бойцы повторяют за тобой…');
    const seq = [...this.rec];
    this.pupils.forEach((p, i) => seq.forEach((a, j) => this.s.time.delayedCall(j * 500 + i * 160, () => this.play(p, a, i))));
    this.s.time.delayedCall(seq.length * 500 + this.pupils.length * 160 + 300, () => {
      this.rec = []; this.busy = false; this.round++; this.onRound(this.round);
      if (this.round >= this.routines.length) this.onDone(); else this.prompt();
    });
  }
  private play(p: R, a: Action, i: number) {
    p.emit('echo-action', a);
    if (a === 'jump') { this.s.tweens.add({ targets: p, y: p.y - 70, duration: 200, yoyo: true }); return; }
    const f = this.s.add.arc(p.x + 18, p.y - 12, 24, 290, 65, false, 0xffd17a, .55).setStrokeStyle(2,0xffe6a3);
    this.s.tweens.add({targets:f,alpha:0,duration:180,onComplete:()=>f.destroy()});
    this.onStrike(i);
  }
}
