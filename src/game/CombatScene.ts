import Phaser from 'phaser';
import { campaign, enemyTypes, type EnemyKind } from '../data/campaign';
import { sound } from '../systems/audio';
import { input, reset } from '../systems/input';
import { useCampaign } from '../store/campaign';
import { drawThreat, playBossImpact } from './AttackEffects';
import { animateRoom } from './Atmosphere';

const FLOOR = 429;
const WIDTH = 960;
const HERO_SIZE = 174;
const REACH = 113;
const ATTACK_IMPACT = 112;
const ATTACK_DURATION = 320;
const GATE_X = 859;
const GATE_HEIGHT = 207;
const FRAME_SIZE = 256;
type Fighter = {
  kind: EnemyKind; hp: number; x: number; face: number; state: 'approach' | 'windup' | 'recover';
  until: number; target: number; stride: number; sprite: Phaser.GameObjects.Sprite; shadow: Phaser.GameObjects.Ellipse;
  title: Phaser.GameObjects.Text; bar: Phaser.GameObjects.Rectangle; track: Phaser.GameObjects.Rectangle;
};

export class CombatScene extends Phaser.Scene {
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private hero!: Phaser.GameObjects.Sprite;
  private heroShadow!: Phaser.GameObjects.Ellipse;
  private gate!: Phaser.GameObjects.Image;
  private prompt!: Phaser.GameObjects.Text;
  private warning!: Phaser.GameObjects.Graphics;
  private foe?: Fighter;
  private x = 122;
  private y = FLOOR;
  private vy = 0;
  private facing = 1;
  private clock = 0;
  private attackAt = -1000;
  private attackDirection = 1;
  private attackPending = false;
  private walkDistance = 0;
  private jumpAt = -1000;
  private landUntil = 0;
  private heroKey = '';
  private immuneUntil = 0;
  private spawnAt = 0;
  private visibleExit = false;
  private oldInput = { jump: false, attack: false, act: false };

  preload() {
    const index = useCampaign.getState().level;
    const level = campaign[index];
    this.heroKey = `motion-${index}`;
    this.load.image('backdrop', `/assets/slasher/${level.backdrop}-painted.jpg`);
    this.load.spritesheet(this.heroKey, `/assets/slasher/${this.heroKey}.png`, { frameWidth: FRAME_SIZE, frameHeight: FRAME_SIZE });
    for (const kind of new Set(level.enemies)) {
      if (kind === 'undead' || kind === 'mercenary') this.load.spritesheet(kind, `/assets/slasher/${kind}-motion.png`, { frameWidth: FRAME_SIZE, frameHeight: FRAME_SIZE });
      else this.load.image(kind, `/assets/slasher/${kind}.png`);
    }
    for (const kind of level.enemies.filter(kind => kind === 'python' || kind === 'golem')) {
      for (const pose of ['ready', 'hit']) this.load.image(`${kind}-${pose}`, `/assets/slasher/${kind}-${pose}.png`);
      this.load.spritesheet(`${kind}-walk`, `/assets/slasher/${kind}-walk.png`, { frameWidth: FRAME_SIZE, frameHeight: FRAME_SIZE });
    }
    this.load.image('gate-closed', '/assets/slasher/gate-closed.png');
    this.load.image('gate-open', '/assets/slasher/gate-open.png');
  }

  create() {
    const level = campaign[useCampaign.getState().level];
    this.add.image(480, 270, 'backdrop').setDisplaySize(960, 540).setDepth(-10);
    this.add.rectangle(0, 0, 960, 540, 0x101523, .12).setOrigin(0).setDepth(-9);
    animateRoom(this, useCampaign.getState().level);
    this.heroShadow = this.add.ellipse(this.x, FLOOR + 2, 87, 16, 0x070810, .6).setDepth(1);
    this.gate = this.add.image(GATE_X, FLOOR + 1, 'gate-closed').setOrigin(.5, 1).setDepth(-4);
    this.gate.setScale(GATE_HEIGHT / this.gate.height);
    this.hero = this.add.sprite(this.x, this.y, this.heroKey, 8).setOrigin(.5, 1).setDepth(5);
    this.hero.setDisplaySize(HERO_SIZE, HERO_SIZE);
    this.warning = this.add.graphics().setDepth(3);
    this.prompt = this.add.text(480, 476, 'Враги подходят по одному', {
      fontFamily: 'Georgia', fontSize: '18px', color: '#f6dfb1', backgroundColor: '#17121ee8', padding: { x: 14, y: 7 },
    }).setOrigin(.5).setDepth(7);
    this.keys = this.input.keyboard!.addKeys('A,D,W,LEFT,RIGHT,UP,SPACE,F,E') as typeof this.keys;
    if (useCampaign.getState().debrief) this.openExit(useCampaign.getState().level);
    else this.spawn(level.enemies[0]);
    const keyboard = this.input.keyboard!;
    const unsubscribe = useCampaign.subscribe((state, previous) => {
      if (state.journal === previous.journal && state.debrief === previous.debrief && state.paused === previous.paused) return;
      reset();
      keyboard.resetKeys();
      if (state.paused !== previous.paused) {
        if (state.paused) this.tweens.pauseAll();
        else this.tweens.resumeAll();
      }
    });
    const cleanup = () => {
      unsubscribe();
      this.events.off('shutdown', cleanup);
      this.events.off('destroy', cleanup);
    };
    this.events.once('shutdown', cleanup);
    this.events.once('destroy', cleanup);
  }

  private spawn(kind: EnemyKind) {
    const spec = enemyTypes[kind];
    const x = this.x > 640 ? 240 : 815;
    const boss = kind === 'python' || kind === 'golem';
    const shadow = this.add.ellipse(x, FLOOR + 2, spec.width * .79, 17, 0x070810, .65);
    const sprite = this.add.sprite(x, FLOOR, kind, boss ? undefined : 4).setOrigin(.5, 1).setDepth(4);
    const title = this.add.text(x, FLOOR - spec.height - 22, spec.name, {
      fontFamily: 'Georgia', fontSize: boss ? '21px' : '15px',
      color: boss ? '#ffe0a2' : '#f1ded6', stroke: '#120f19', strokeThickness: 5,
    }).setOrigin(.5);
    const width = boss ? 132 : 60;
    const track = this.add.rectangle(x - width / 2, title.y + 16, width, 6, 0x18131e).setOrigin(0, .5);
    const bar = this.add.rectangle(track.x, track.y, width, 4, boss ? 0xdf7d50 : 0xe15d69).setOrigin(0, .5);
    this.foe = { kind, hp: spec.health, x, face: x > this.x ? -1 : 1, state: 'approach', until: 0, target: x, stride: 0, sprite, shadow, title, bar, track };
    if (boss) this.prompt.setText(kind === 'python' ? 'Змей выпускает ядовитую волну. Перепрыгни её.' : 'Голем сотрясает пол. Отступи за кольцо и контратакуй.');
  }

  update(_time: number, delta: number) {
    const run = useCampaign.getState();
    if (!this.keys || run.paused || run.journal || run.debrief || run.hp === 0 || run.finished) return;
    const dt = Math.min(delta, 34);
    this.clock += dt;
    const keys = this.keys;
    const dir = Number(input.right || keys.D.isDown || keys.RIGHT.isDown) - Number(input.left || keys.A.isDown || keys.LEFT.isDown);
    const current = {
      attack: input.attack || keys.F.isDown,
      jump: input.jump || keys.SPACE.isDown || keys.W.isDown || keys.UP.isDown,
      act: input.act || keys.E.isDown,
    };
    const previous = this.oldInput;
    this.oldInput = current;
    if (current.attack && !previous.attack && this.clock - this.attackAt >= ATTACK_DURATION) {
      this.attackAt = this.clock;
      this.attackDirection = dir || this.facing;
      this.attackPending = true;
    }
    const attackTime = this.clock - this.attackAt;
    const attacking = attackTime < ATTACK_DURATION;
    if (dir && !attacking) this.facing = dir;
    const previousX = this.x;
    const velocity = attacking ? (attackTime >= ATTACK_IMPACT && attackTime < 170 ? this.attackDirection * 116 : 0) : dir * 272;
    this.x = Phaser.Math.Clamp(this.x + velocity * dt / 1000, 39, WIDTH - 39);
    if (this.y === FLOOR && current.jump && !previous.jump) {
      this.vy = -480;
      this.y -= 1;
      this.jumpAt = this.clock;
      sound('jump');
    }
    if (this.y < FLOOR) {
      this.vy += 1260 * dt / 1000;
      this.y = Math.min(FLOOR, this.y + this.vy * dt / 1000);
      if (this.y === FLOOR) {
        this.landUntil = this.clock + 95;
        this.footDust(this.x, 0xd7bca6);
      }
    }
    if (this.attackPending && attackTime >= ATTACK_IMPACT) {
      this.attackPending = false;
      this.strike(this.attackDirection);
    }
    if (this.foe) this.updateFoe(dt, this.foe);
    else if (this.clock >= this.spawnAt) {
      const currentLevel = campaign[run.level];
      if (run.defeated < currentLevel.enemies.length) this.spawn(currentLevel.enemies[run.defeated]);
      else if (!this.visibleExit) this.openExit(run.level);
    }
    if (this.visibleExit && Math.abs(this.x - GATE_X) < 70 && current.act && !previous.act) run.reachGate();

    const distance = Math.abs(this.x - previousX);
    const moving = distance > .05 && this.y === FLOOR && !attacking;
    this.walkDistance = moving ? (this.walkDistance + distance) % 112 : 0;
    let frame = 8;
    if (attacking) frame = attackTime < ATTACK_IMPACT ? 5 : attackTime < 186 ? 6 : 7;
    else if (this.y < FLOOR) frame = this.clock - this.jumpAt < 84 ? 9 : 4;
    else if (this.clock < this.landUntil) frame = 10;
    else if (moving) frame = Math.floor(this.walkDistance / 28);
    this.hero.setFrame(frame).setPosition(this.x, this.y).setFlipX((attacking ? this.attackDirection : this.facing) < 0);
    this.hero.setTint(this.clock < this.immuneUntil && Math.floor(this.clock / 72) % 2 ? 0xff9182 : 0xffffff);
    this.heroShadow.setPosition(this.x, FLOOR + 2).setAlpha(.65 - (FLOOR - this.y) / 200);
  }

  private updateFoe(dt: number, foe: Fighter) {
    const spec = enemyTypes[foe.kind];
    const recoveryDuration = foe.kind === 'golem' ? 1490 : foe.kind === 'python' ? 1040 : 670;
    this.warning.clear();
    const distance = this.x - foe.x;
    const previousX = foe.x;
    if (foe.state === 'approach') {
      foe.face = Math.sign(distance) || foe.face;
      if (Math.abs(distance) > spec.range - 7) foe.x += foe.face * spec.speed * dt / 1000;
      else {
        foe.state = 'windup';
        foe.until = this.clock + spec.warning;
        foe.target = foe.kind === 'golem' ? foe.x : foe.x + foe.face * (spec.range * .55);
      }
    } else if (foe.state === 'windup') {
      const width = foe.kind === 'golem' ? spec.range * 2 : spec.range * 1.15;
      if (this.clock < foe.until) {
        drawThreat(this.warning, foe.kind, foe.target, FLOOR, width, 1 - (foe.until - this.clock) / spec.warning);
      } else {
        const groundOnly = foe.kind !== 'golem' ? this.y > FLOOR - 44 : this.y > FLOOR - 73;
        if (Math.abs(this.x - foe.target) < width / 2 && groundOnly && this.clock >= this.immuneUntil) {
          useCampaign.getState().hurt();
          this.immuneUntil = this.clock + 850;
          sound('hit');
        }
        if (foe.kind === 'python' || foe.kind === 'golem') {
          playBossImpact(this, foe.kind, foe.target, FLOOR, width / 2, foe.face);
          if (foe.kind === 'golem') this.cameras.main.shake(170, .003);
        } else {
          this.flash(foe.target, FLOOR - 18, 0xff7050, width * .23);
        }
        if (foe.kind !== 'golem') foe.x = Phaser.Math.Clamp(foe.x + foe.face * spec.range * (foe.kind === 'python' ? .4 : .22), 38, 922);
        foe.state = 'recover';
        foe.until = this.clock + recoveryDuration;
      }
    } else if (this.clock >= foe.until) {
      foe.state = 'approach';
    }
    const approaching = foe.state === 'approach';
    const distanceMoved = Math.abs(foe.x - previousX);
    const moving = approaching && distanceMoved > .02;
    const impact = foe.state === 'recover' ? Math.max(0, 1 - (this.clock - (foe.until - recoveryDuration)) / 230) : 0;
    const winding = foe.state === 'windup';
    const lift = winding && foe.kind === 'golem' ? (1 - (foe.until - this.clock) / spec.warning) * 12 : 0;
    const boss = foe.kind === 'python' || foe.kind === 'golem';
    const pose = boss && winding ? 'ready' : boss && impact > .38 ? 'hit' : null;
    const poseHeight = pose === 'hit' ? spec.height * (foe.kind === 'python' ? .64 : .74) : spec.height;
    if (!boss) {
      if (moving) foe.stride = (foe.stride + distanceMoved) % 54;
      const frame = winding ? 5 : impact > .58 ? 6 : impact > 0 ? 7 :
        moving ? Math.floor(foe.stride / 13.5) : 4;
      const size = foe.kind === 'mercenary' ? 165 : 154;
      foe.sprite.setFrame(frame).setDisplaySize(size, size).setPosition(foe.x, FLOOR);
    } else if (moving) {
      const stepLength = foe.kind === 'golem' ? 15 : 12;
      const previousFrame = Math.floor(foe.stride / stepLength);
      foe.stride = (foe.stride + distanceMoved) % (stepLength * 4);
      const frame = Math.floor(foe.stride / stepLength);
      const size = foe.kind === 'golem' ? 221 : 203;
      foe.sprite.setTexture(`${foe.kind}-walk`, frame)
        .setDisplaySize(size, size).setPosition(foe.x, FLOOR).setRotation(0);
      if (foe.kind === 'golem' && previousFrame !== frame && frame % 2 === 0) {
        this.footDust(foe.x + foe.face * 24, 0xb69d8f);
      }
    } else {
      foe.sprite.setTexture(pose ? `${foe.kind}-${pose}` : foe.kind)
        .setDisplaySize(poseHeight * foe.sprite.width / foe.sprite.height * (1 + impact * .13), poseHeight + lift - impact * 9)
        .setPosition(foe.x, FLOOR).setRotation(winding ? -foe.face * .075 : foe.face * impact * .1);
    }
    foe.sprite.setFlipX(foe.face > 0)
      .setTint(winding ? (foe.kind === 'python' ? 0xaaffc0 : foe.kind === 'golem' ? 0xdcb5ff : 0xffbf9e) : 0xffffff);
    foe.shadow.x = foe.title.x = foe.x;
    foe.bar.x = foe.track.x = foe.x - foe.track.width / 2;
    foe.bar.displayWidth = foe.track.width * foe.hp / spec.health;
  }

  private strike(direction: number) {
    sound('attack');
    const blade = this.add.graphics().setDepth(8);
    const angle = direction > 0 ? 0 : Math.PI;
    [0, 1, 2].forEach(layer => {
      blade.lineStyle(9 - layer * 3, [0xbf5b20, 0xffb257, 0xffedb5][layer], [.45, .8, .96][layer]);
      blade.beginPath().arc(this.x + direction * 19, this.y - 66, 68 - layer * 2, angle - .9, angle + .85, false).strokePath();
    });
    this.tweens.add({ targets: blade, x: direction * 15, alpha: 0, duration: 145, onComplete: () => blade.destroy() });
    const foe = this.foe;
    if (!foe || Math.abs(foe.x - this.x) > REACH || (foe.x - this.x) * direction < -12 || this.y < FLOOR - 105) return;
    foe.hp -= 1;
    this.flash(foe.x, FLOOR - enemyTypes[foe.kind].height * .54, 0xffd692, 18);
    if (foe.hp > 0) {
      if (foe.state !== 'windup') foe.x = Phaser.Math.Clamp(foe.x + direction * 12, 38, 922);
      return;
    }
    foe.track.destroy(); foe.bar.destroy(); foe.title.destroy(); foe.shadow.destroy();
    this.foe = undefined;
    this.warning.clear();
    this.spawnAt = this.clock + 720;
    this.tweens.add({ targets: foe.sprite, alpha: 0, angle: -direction * 19, y: FLOOR + 12, duration: 370, onComplete: () => foe.sprite.destroy() });
    const xp = enemyTypes[foe.kind].xp;
    useCampaign.getState().defeat(xp);
    this.prompt.setText(`+${xp} опыта`);
    sound('rune');
  }

  private flash(x: number, y: number, color: number, size: number) {
    const flash = this.add.ellipse(x, y, size * 2, size, color, .64).setDepth(6);
    this.tweens.add({ targets: flash, alpha: 0, scale: 2, duration: 190, onComplete: () => flash.destroy() });
  }

  private footDust(x: number, color: number) {
    for (const direction of [-1, 1]) {
      const dust = this.add.ellipse(x + direction * 13, FLOOR - 2, 15, 5, color, .32).setDepth(3);
      this.tweens.add({
        targets: dust, x: dust.x + direction * 17, y: dust.y - 5, scale: 1.8, alpha: 0,
        duration: 240, onComplete: () => dust.destroy(),
      });
    }
  }

  private openExit(level: number) {
    this.visibleExit = true;
    sound('win');
    const open = this.add.image(GATE_X, FLOOR + 1, 'gate-open').setOrigin(.5, 1).setDepth(-3).setAlpha(0);
    open.setScale(GATE_HEIGHT / open.height);
    this.tweens.add({ targets: open, alpha: 1, duration: 550, onComplete: () => this.gate.setVisible(false) });
    const light = this.add.ellipse(GATE_X, FLOOR + 1, 94, 21, 0x79fbd2, .14).setDepth(-2);
    this.tweens.add({ targets: light, alpha: .34, duration: 780, repeat: -1, yoyo: true });
    this.prompt.setText(level === campaign.length - 1 ? 'У ворот нажми E, чтобы завершить игру' : 'Подойди к открытым воротам и нажми E');
  }
}
