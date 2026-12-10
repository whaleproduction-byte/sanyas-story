import Phaser from 'phaser';
import { sound } from '../systems/audio';
import { zones } from '../data/zones';
import { useGame } from '../store/game';
import { input, reset } from '../systems/input';
import { EchoDrill, type Action } from '../systems/echo';
import { Squad } from '../systems/squad';
type R = Phaser.GameObjects.Rectangle & { body: Phaser.Physics.Arcade.Body };
const PAD_X = 330;

export class ZoneScene extends Phaser.Scene {
  private hero!: R; private heroArt!: Phaser.GameObjects.Sprite; private foe?: R; private foeArt?: Phaser.GameObjects.Sprite; private guardArt?: Phaser.GameObjects.Sprite; private door!: Phaser.GameObjects.Rectangle; private doorOpen = false;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private face = 1; private foeHp = 2; private foeLeftLimit = 0; private safeUntil = 0;
  private heroActionUntil = 0; private elapsed = 0; private foeState: 'approach' | 'windup' | 'recover' = 'approach'; private foeStateUntil = 0; private foeFace = -1;
  private prev = { attack: false, act: false, jump: false };
  private challenge?: {nodes: {x:number; art: Phaser.GameObjects.Rectangle; value:number}[]; order:number[]; progress:number; id:string; hint:string; mode:'act'|'attack'};
  private bossPhase=0; private bossHits=0; private bossNext=0; private bossWarning=false; private bossMark?: Phaser.GameObjects.Rectangle; private bossTarget=0; private bossTargetWidth=0;
  private echo?: EchoDrill; private squad?: Squad;
  private guard?: Phaser.GameObjects.Rectangle; private shield?: Phaser.GameObjects.GameObject; private guardHp = 6;
  constructor() { super('zone'); }

  preload() {
    for(const name of ['market','library','forge','boss']) this.load.svg(name, `/assets/zones/${name}.svg`, {width:960,height:540});
    this.load.image('hall-bg', '/assets/hall-of-forgotten-warriors.png');
    for (const who of ['hero','skeleton']) for (const mode of ['idle','walk','attack','jump','death']) this.load.spritesheet(`${who}-${mode}-rig`, `/assets/characters/${who}-${mode}-rig.png`, {frameWidth:192,frameHeight:192});
  }

  create() {
    const g = useGame.getState(); const say = g.say;
    const stage = !g.talents.includes('mentor') ? 'mentor' : !g.talents.includes('commander') ? 'commander'
      : !g.cleared.includes(0) ? 'finale' : 'exit';
    this.foe = undefined; this.foeArt = undefined; this.guardArt = undefined; this.shield = undefined; this.guardHp = 6; this.heroActionUntil = 0; this.prev = { attack: false, act: false, jump: false };
    this.doorOpen = false; this.echo = undefined; this.squad = undefined; this.guard = undefined; this.safeUntil = 0;
    this.challenge=undefined; this.bossPhase=0; this.bossHits=0; this.bossNext=0; this.bossWarning=false; this.bossMark=undefined;
    this.elapsed = 0;
    this.face = 1;
    this.cameras.main.setBackgroundColor(zones[g.zone]?.bg ?? 0x221426);
    // Hand-painted scene plate: kept behind gameplay objects so all mechanics remain independent.
    const backdrop = this.add.image(480, 270, (['hall-bg','market','library','forge','boss'][g.zone] ?? 'hall-bg')).setDisplaySize(960, 540).setDepth(-20);
    backdrop.setScrollFactor(1);
    
    // Subtle atmospheric motes add depth without requiring a WebGL-only post effect.
    for (let i = 0; i < 26; i++) {
      const mote = this.add.circle(Phaser.Math.Between(30, 930), Phaser.Math.Between(90, 430), Phaser.Math.Between(1, 2), 0xb9c9ed, Phaser.Math.FloatBetween(0.12, 0.35)).setDepth(-5);
      this.tweens.add({ targets: mote, y: mote.y - Phaser.Math.Between(18, 55), x: mote.x + Phaser.Math.Between(-18, 18), alpha: 0, duration: Phaser.Math.Between(2400, 5200), repeat: -1, yoyo: true, delay: Phaser.Math.Between(0, 1800) });
    }
    const box = (x: number, y: number, w: number, h: number, c: number, fixed = false) => {
      const r = this.add.rectangle(x, y, w, h, c) as R; this.physics.add.existing(r, fixed); return r;
    };
    const floor = box(480, 450, 960, 40, 0x4a4652, true).setAlpha(0);
    this.door = this.add.rectangle(920, 375, 50, 110, 0x777777, 0).setStrokeStyle(0);
    this.hero = box(60, 380, 30, 58, 0xe0b25c).setAlpha(0);
    this.hero.body.setSize(30, 54).setOffset(3, 5); this.hero.body.setCollideWorldBounds(true); this.physics.add.collider(this.hero, floor);
    for (const who of ['hero','skeleton']) for (const mode of ['idle','walk','attack','jump','death']) { const key=`${who}-${mode}-rig`; if(!this.anims.exists(key)) this.anims.create({key,frames:this.anims.generateFrameNumbers(key,{start:0,end:7}),frameRate:mode==='attack'?30:12,repeat:mode==='attack'||mode==='death'?0:-1}); }
    this.heroArt = this.add.sprite(this.hero.x, this.hero.y + 27, 'hero-idle-rig').setOrigin(0.5, 1).setScale(0.82).setDepth(4);
    if (g.zone===0 && stage !== 'finale' && stage !== 'exit') this.spawnFoe(floor, 700, 515);
    const spark = (x: number, y: number) => {
      for (let i = 0; i < 7; i++) {
        const a = Phaser.Math.FloatBetween(0, Math.PI * 2), d = Phaser.Math.Between(10, 28);
        const bit = this.add.circle(x, y, Phaser.Math.Between(2, 4), i % 2 ? 0xffd17a : 0xbfeaff, 1).setDepth(12);
        this.tweens.add({ targets: bit, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, alpha: 0, scale: 0.1, duration: 260, onComplete: () => bit.destroy() });
      }
      const flash = this.add.circle(x, y, 9, 0xffe6a3, 0.85).setDepth(11);
      this.tweens.add({ targets: flash, scale: 2.8, alpha: 0, duration: 180, onComplete: () => flash.destroy() });
    };
    const pad = () => this.add.ellipse(PAD_X, 428, 110, 18, 0xb28b42, .35).setStrokeStyle(2,0xf5d58b);
    const keyboard = this.input.keyboard!;
    const blocked = (state: ReturnType<typeof useGame.getState>) => Boolean(state.dead || state.journal || state.toast);
    const unsubscribe = useGame.subscribe((state, previous) => {
      if (blocked(state) === blocked(previous)) return;
      reset();
      keyboard.resetKeys();
      keyboard.enabled = !blocked(state);
      if (blocked(state)) {
        this.scene.pause();
      } else {
        this.scene.resume();
        if (previous.dead) this.scene.restart();
      }
    });
    const cleanup = () => {
      unsubscribe();
      this.events.off('shutdown', cleanup);
      this.events.off('destroy', cleanup);
    };
    this.events.once('shutdown', cleanup);
    this.events.once('destroy', cleanup);

    if(g.zone>0) { this.createLater(g.zone, floor); } else if (stage === 'mentor') {
      pad();
      const pupils = [520, 575, 630].map((x) => this.add.rectangle(x, 400, 30, 50, 0x7d8aa5,0));
      const wall = this.add.rectangle(770, 360, 40, 150, 0x8f6bd6,.22).setStrokeStyle(3,0xd7b5ff); const rune=this.add.text(770,360,'ᛟ',{fontSize:'42px',color:'#e4caff'}).setOrigin(.5); wall.once('destroy',()=>rune.destroy());
      pupils.forEach(p => {
        const art = this.add.sprite(p.x, p.y + 25, 'hero-idle-rig').setOrigin(.5, 1).setScale(.48).setTint(0x9eb7d5);
        p.on('echo-action', (action: Action) => { if (action === 'attack') art.play('hero-attack-rig'); });
        const sync = () => {
          art.setPosition(p.x, p.y + 25);
          if (art.anims.currentAnim?.key === 'hero-attack-rig' && art.anims.isPlaying) return;
          art.play(p.y < 395 ? 'hero-jump-rig' : 'hero-idle-rig', true);
        };
        this.events.on('update', sync);
        this.events.once('shutdown', () => this.events.off('update', sync));
      });
      say('Наставник: встань на площадку и покажи связку. Бойцы повторят её сами.');
      this.echo = new EchoDrill(this, pupils, [['attack', 'jump', 'attack'], ['jump', 'attack', 'jump']], say,
        () => spark(wall.x, wall.y - Phaser.Math.Between(-40, 40)),
        () => { wall.destroy(); this.doorOpen = false; useGame.getState().unlock('mentor'); say('Барьер разбит. Талант получен.'); this.time.delayedCall(2500, () => this.scene.restart()); },
        (r) => wall.setAlpha(1 - r * 0.5));
    } else if (stage === 'commander' || stage === 'finale') {
      const fin = stage === 'finale';
      say('Командир: подойди к бойцу и жми E, чтобы сменить роль. У знамени E отдаёт приказ.');
      this.squad = new Squad(this, [140, 200, 260], [560, 650, 740], 420, say, () => {
        if (!fin) { useGame.getState().unlock('commander'); this.time.delayedCall(2500, () => this.scene.restart()); return; }
        this.shield?.destroy(); pad();
        say('Щит пал! Теперь Mentor: покажи связку Атака → Прыжок → Атака, отряд ударит по Стражу.');
        this.echo = new EchoDrill(this, this.squad!.members.map((m) => m.r), [['attack', 'jump', 'attack']], say,
          () => this.hitGuard(spark), () => {});
      });
      if (fin) {
        this.guard = this.add.rectangle(860, 380, 52, 74, 0x6a2f3a).setAlpha(0);
        this.guardArt = this.add.sprite(860, 407, 'skeleton-idle-rig').play('skeleton-idle-rig').setOrigin(0.5, 1).setDisplaySize(142, 166).setTint(0xb7c9e8).setDepth(4);
        this.shield = this.add.circle(860, 372, 62, 0x5b8def, 0.13).setStrokeStyle(3, 0x7fb8ff, 0.85).setDepth(3);
        say('Страж Зала защищён щитом. Командуй: Щит, Стрелок и Разведчик нужны одновременно.');
      }
    } else { this.openDoor(); say('Выход открыт. Подойди к двери и нажми «Действие» (E).'); }
    this.keys = this.input.keyboard!.addKeys('A,D,W,LEFT,RIGHT,UP,SPACE,J,E') as typeof this.keys;
  }

  private createLater(zone:number, floor: Phaser.GameObjects.Rectangle) {
    const g=useGame.getState();
    if(zone===4){
      this.guardArt=this.add.sprite(800,425,'skeleton-idle-rig').play('skeleton-idle-rig').setOrigin(.5,1).setDisplaySize(190,230).setTint(0xd0a0ff).setDepth(4);
      this.add.text(800,165,'СТРАЖ ПУТИ',{fontSize:'22px',color:'#f4dba4'}).setOrigin(.5);
      this.bossNext=1800; g.say('Фаза 1/3: атакуй Стража мечом, уходи из красной зоны.'); return;
    }
    const config = [
      [{id:'pipeline', labels:['Предложение','Контакт','Потребность'],order:[1,2,0],hint:'Караван: активируй рычаги E в порядке развития сделки: контакт → потребность → предложение.',mode:'act'}, {id:'negotiator',labels:['Скидка','Потребность','Ценность'],order:[1,2],hint:'Торговец: сначала выясни потребность, затем покажи ценность. E у нужных рун.',mode:'act'}],
      [{id:'sql',labels:['JOIN','SELECT','GROUP BY'],order:[1,0,2],hint:'Архив: собери запрос в порядке SELECT → JOIN → GROUP BY. E у плит.',mode:'act'}, {id:'risk',labels:['Данные','Гипотеза','Проверка'],order:[0,1,2],hint:'Страж Python: разбей руны мечом в порядке данные → гипотеза → проверка.',mode:'attack'}],
      [{id:'automation',labels:['Telegram','Форма','Интеграция'],order:[1,2,0],hint:'Кузница: соедини форму → интеграцию → Telegram. E у рун.',mode:'act'}, {id:'creator',labels:['Тест','Прототип','Идея'],order:[2,1,0],hint:'Создатель: идея → прототип → тест. E у порталов.',mode:'act'}]
    ][zone-1];
    const task=config.find(t=>!g.talents.includes(t.id));
    if(!task){g.clear(zone);this.openDoor();g.say('Зона пройдена. Подойди к выходу и нажми E.');return;}
    this.spawnFoe(floor,820);
    const npc=this.add.sprite(115,425,'hero-idle-rig').setOrigin(.5,1).setScale(.62).setTint([0xe5b477,0x77c5c0,0xe18b72][zone-1]).play('hero-idle-rig');
    this.add.text(npc.x,310,['Торговец','Архивариус','Кузнец'][zone-1],{fontSize:'14px',color:'#f4dba4',backgroundColor:'#17131f'}).setOrigin(.5);
    const nodes=task.labels.map((label,i)=>{
      const x=230+i*220;
      const art=this.add.rectangle(x,392,55,62,0x51436c,.55).setStrokeStyle(2,0xe0b25c);
      this.add.text(x,392,['ᚠ','ᛉ','ᛟ'][i],{fontSize:'38px',color:'#f5d58b'}).setOrigin(.5);
      this.add.text(x,337,label,{fontSize:'17px',color:'#ffe4a1',backgroundColor:'#17131f',padding:{x:7,y:4}}).setOrigin(.5);
      return {x,art,value:i};
    });
    this.challenge={nodes,order:task.order,progress:0,id:task.id,hint:task.hint,mode:task.mode as 'act'|'attack'};g.say(task.hint);
  }
  private touchNode(x:number){const c=this.challenge;if(!c)return false;const n=c.nodes.find(n=>Math.abs(n.x-x)<65);if(!n)return false;const g=useGame.getState();if(n.value!==c.order[c.progress]){c.progress=0;c.nodes.forEach(n=>n.art.setFillStyle(0x51436c));g.say('Порядок сброшен. '+c.hint);return true;}sound('rune');n.art.setFillStyle(0x59c9a5);c.progress++;if(c.progress===c.order.length){this.challenge=undefined;g.unlock(c.id);this.time.delayedCall(500,()=>this.scene.restart());}else g.say(c.hint+' '+c.progress+'/'+c.order.length);return true;}
  private updateBoss(time: number) {
    const guard = this.guardArt;
    if (!guard?.active) return;
    guard.setFlipX(this.hero.x < guard.x);
    if (time < this.bossNext) return;
    if (!this.bossWarning) {
      this.bossWarning = true;
      this.bossTarget = this.hero.x;
      this.bossTargetWidth = 150 + this.bossPhase * 44;
      this.bossMark = this.add.rectangle(this.bossTarget, 409, this.bossTargetWidth, 42, 0xff4444, .45)
        .setStrokeStyle(2, 0xffa39a).setDepth(2);
      this.bossNext = time + 850 - this.bossPhase * 120;
      return;
    }

    this.bossWarning = false;
    guard.play('skeleton-attack-rig');
    guard.once('animationcomplete', () => guard.play('skeleton-idle-rig'));
    const mark = this.bossMark!;
    mark.setFillStyle(0xff654f, .8);
    this.tweens.add({ targets: mark, alpha: 0, duration: 230, onComplete: () => mark.destroy() });
    if (Math.abs(this.hero.x - this.bossTarget) < this.bossTargetWidth / 2 && this.hero.body.bottom > 388) this.hurt(time);
    this.bossNext = time + 1200;
  }

  private hitBoss(x: number) {
    const guard = this.guardArt;
    if (!guard?.active || this.bossPhase >= 3 || Math.abs(x - guard.x) > 95 || this.hero.y < 320) return;
    const g = useGame.getState();
    this.bossHits++;
    guard.setAlpha(.55);
    this.time.delayedCall(100, () => guard.setAlpha(1));
    if (this.bossHits < 3 + this.bossPhase) {
      g.say(`Фаза ${this.bossPhase + 1}/3 · удары ${this.bossHits}/${3 + this.bossPhase}`);
      return;
    }
    this.bossHits = 0;
    this.bossPhase++;
    if (this.bossPhase === 3) {
      sound('win');
      this.bossMark?.destroy();
      this.tweens.add({ targets: guard, alpha: 0, angle: -14, duration: 500, onComplete: () => g.clear(4) });
      return;
    }
    guard.setTint(this.bossPhase === 1 ? 0xffbd70 : 0xff7070);
    g.say(`Фаза ${this.bossPhase + 1}/3: атаки Стража ускорились!`);
  }
  private spawnFoe(floor: Phaser.GameObjects.Rectangle, x: number, leftLimit = 160) {
    this.foeLeftLimit = leftLimit;
    this.foeHp = 2; const f = this.add.rectangle(x, 400, 30, 54, 0x8f3b4a).setAlpha(0) as R;
    this.physics.add.existing(f); f.body.setSize(28, 52); f.body.setCollideWorldBounds(true); this.physics.add.collider(f, floor); this.foe = f;
    this.foeArt = this.add.sprite(x, 427, 'skeleton-idle-rig').setOrigin(0.5, 1).setScale(0.85).setDepth(4); this.foeState = 'approach'; this.foeStateUntil = 0;
  }
  private openDoor() { this.doorOpen = true; this.door.setFillStyle(0x59c9a5,.15).setStrokeStyle(2,0x9ef5dc); this.add.text(920,375,'ᛟ',{fontSize:'48px',color:'#9ef5dc'}).setOrigin(.5); this.add.text(920,310,'ВЫХОД · E',{fontSize:'12px',color:'#f4dba4'}).setOrigin(.5); }
  private hitGuard(spark: (x: number, y: number) => void) {
    if (!this.guard?.active) return;
    spark(this.guard.x, this.guard.y);
    if (--this.guardHp <= 0) {
      this.guard.destroy(); this.guardArt?.destroy(); this.shield?.destroy(); this.guard = undefined; useGame.getState().clear(0); this.openDoor();
      useGame.getState().say('Страж повержен. Выход открыт: подойди к двери и нажми E.');
    }
  }
  private hurt(time: number) {
    if (time < this.safeUntil) return;
    sound('hit'); this.safeUntil = time + 1000; useGame.getState().hurt();
    this.heroArt.setTint(0xff9a80); this.time.delayedCall(120, () => this.heroArt.clearTint());
  }
  private perform(a: Action) { if (this.echo && Math.abs(this.hero.x - PAD_X) < 60) this.echo.record(a); }

  update(_time: number, delta: number) {
    const k = this.keys, h = this.hero, g = useGame.getState();
    if (g.journal || g.dead || g.toast) return;
    const time = this.elapsed += delta;
    const dir = (input.right || k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (input.left || k.A.isDown || k.LEFT.isDown ? 1 : 0);
    if (dir) this.face = dir;
    h.body.setVelocityX(dir * 260);
    const jump = input.jump || k.SPACE.isDown || k.W.isDown || k.UP.isDown;
    const attack = input.attack || k.J.isDown, act = input.act || k.E.isDown;
    const p = this.prev; this.prev = { attack, act, jump };
    if (jump && !p.jump && h.body.blocked.down) { sound('jump'); h.body.setVelocityY(-560); this.perform('jump'); }
    if (attack && !p.attack) this.strike();
    if (act && !p.act) this.use();
    if(g.zone===4 && this.bossPhase < 3) this.updateBoss(time);
    const f = this.foe;
    if (f?.active && this.foeHp > 0) {
      const distance = Math.abs(h.x - f.x), toward = Math.sign(h.x - f.x) || 1;
      this.foeFace = toward < 0 ? -1 : 1;
      if (this.foeState === 'approach') {
        if (distance > 66) f.body.setVelocityX(toward < 0 && f.x <= this.foeLeftLimit ? 0 : toward * 54);
        else { f.body.setVelocityX(0); this.foeState = 'windup'; this.foeStateUntil = time + 520; }
      } else if (this.foeState === 'windup') {
        f.body.setVelocityX(0);
        if (this.foeArt?.active) this.foeArt.setTint(0xffc28a);
        if (time >= this.foeStateUntil) {
          if (distance < 92 && Math.abs(h.y - f.y) < 70) this.hurt(time);
          this.foeState = 'recover'; this.foeStateUntil = time + 720;
          if (this.foeArt?.active) {
            this.foeArt.clearTint();
            this.foeArt.play('skeleton-attack-rig');
          }
        }
      } else {
        f.body.setVelocityX(0);
        if (time >= this.foeStateUntil) this.foeState = 'approach';
      }
      if (this.foeArt?.active) {
        this.foeArt.setPosition(f.x, f.body.bottom).setFlipX(this.foeFace < 0);
        const mode = this.foeState === 'recover' && this.foeArt.anims.isPlaying && this.foeArt.anims.currentAnim?.key === 'skeleton-attack-rig'
          ? 'attack' : this.foeState === 'approach' && Math.abs(f.body.velocity.x)>1 ? 'walk' : 'idle';
        const key = `skeleton-${mode}-rig`;
        if(this.foeArt.anims.currentAnim?.key!==key) this.foeArt.play(key);
        this.foeArt.setAngle(0);

      }
      if (this.physics.overlap(h, f) && distance < 38) this.hurt(time);
    }
    const grounded = h.body.blocked.down;
    const moving = Math.abs(h.body.velocity.x) > 20;
    const attacking = time < this.heroActionUntil;
    const mode = attacking ? 'attack' : !grounded ? 'jump' : moving ? 'walk' : 'idle';
    const key = `hero-${mode}-rig`;
    if(this.heroArt.anims.currentAnim?.key !== key || (!this.heroArt.anims.isPlaying && !attacking)) this.heroArt.play(key);
    this.heroArt.setPosition(h.x,h.body.bottom).setFlipX(this.face<0);
    if (this.guard?.active && this.guardArt?.active) this.guardArt.setPosition(this.guard.x, this.guard.y + 27).setFlipX(h.x < this.guard.x);
    if (this.guard?.active && Math.abs(h.x - this.guard.x) < 60) this.hurt(time);
    if (this.guard?.active && this.shield?.active && h.x > this.guard.x - 70) h.x = this.guard.x - 70;
  }

  private use() {
    const h = this.hero, g = useGame.getState();
    if(this.challenge && this.challenge.mode==='act' && this.touchNode(h.x)) return;
    const m = this.squad?.nearMember(h.x);
    if (m) { this.squad!.cycle(m); return; }
    if (this.squad && Math.abs(h.x - this.squad.flagX) < 50) { this.squad.send(); return; }
    if (this.doorOpen && Math.abs(h.x - this.door.x) < 70) g.advance();
  }
  private strike() {
    if (this.elapsed < this.heroActionUntil) return;
    const h = this.hero, x = h.x + this.face * 54, y = h.y - 20;
    sound('attack'); this.heroActionUntil = this.elapsed + 270;

    this.heroArt.play('hero-attack-rig');
    this.perform('attack');
    if(this.challenge?.mode==='attack') this.touchNode(x);
    if(useGame.getState().zone===4) this.hitBoss(x);
    const f = this.foe;
    if (f?.active && this.foeHp > 0 && Math.abs(x - f.x) < 68 && Math.abs(h.y - f.y) < 72) {
      f.x += this.face * 34;
      this.foeArt?.setTint(0xff9a80);
      this.time.delayedCall(100, () => this.foeArt?.active && this.foeArt.clearTint());
      const impact = this.add.circle(f.x, f.y - 18, 12, 0xffd17a, 0.8).setDepth(16);
      this.tweens.add({ targets: impact, scale: 2.4, alpha: 0, duration: 180, onComplete: () => impact.destroy() });
      if (--this.foeHp <= 0) {
        f.body.enable = false; this.foeArt?.play('skeleton-death-rig');
        this.tweens.add({ targets: this.foeArt, alpha: 0, y: this.foeArt!.y - 18, angle: this.face * 35, duration: 700, onComplete: () => { f.destroy(); this.foeArt?.destroy(); } });
      }
    }
  }
}
