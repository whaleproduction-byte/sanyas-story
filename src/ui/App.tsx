import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { CombatScene } from '../game/CombatScene';
import { campaign, MAX_HP } from '../data/campaign';
import { talents } from '../data/talents';
import { useCampaign } from '../store/campaign';
import { isMuted, toggleSound } from '../systems/audio';
import { input, reset, type Key } from '../systems/input';
import { Portfolio } from './Portfolio';
import { ProjectNotes, type NotesPage } from './ProjectNotes';
import { FullscreenButton } from './FullscreenButton';
import './slasher.css';

const controls = { left: 'Влево', right: 'Вправо', act: 'Действие', jump: 'Прыжок', attack: 'Удар' };

function Pad({ id, children }: { id: Key; children: string }) {
  const release = () => { input[id] = false; };
  return <button className={`pad pad-${id}`} aria-label={controls[id]}
    onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); input[id] = true; }}
    onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>{children}</button>;
}

export function App() {
  const run = useCampaign();
  const level = campaign[run.level];
  const [muted, setMuted] = useState(isMuted);
  const [intro, setIntro] = useState(false);
  const [notes, setNotes] = useState<NotesPage | null>(null);
  const host = useRef<HTMLDivElement>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const dead = run.hp === 0;
  const overlay = dead ? 'death' : run.debrief ? 'debrief' : run.journal ? 'journal' : run.paused ? 'pause' : null;
  useEffect(() => {
    if (!run.started || run.finished || !host.current) return;
    const stage = document.createElement('div');
    stage.className = 'arena-canvas';
    host.current.append(stage);
    const game = new Phaser.Game({
      type: Phaser.AUTO, parent: stage, width: 960, height: 540,
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, scene: CombatScene,
    });
    const resetInput = () => reset();
    window.addEventListener('blur', resetInput);
    document.addEventListener('visibilitychange', resetInput);
    return () => {
      window.removeEventListener('blur', resetInput);
      document.removeEventListener('visibilitychange', resetInput);
      reset();
      game.destroy(true);
      stage.remove();
    };
  }, [run.started, run.finished, run.attempt]);
  useEffect(() => {
    if (overlay) modal.current?.showModal();
  }, [overlay]);
  useEffect(() => {
    if (!run.started || run.finished) return;
    const pauseOnKey = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.altKey || event.metaKey ||
          (event.code !== 'KeyP' && event.code !== 'Escape')) return;
      const current = useCampaign.getState();
      if (current.journal || current.debrief || current.hp === 0 || (event.code === 'Escape' && document.fullscreenElement)) return;
      event.preventDefault();
      current.setPaused(!current.paused);
    };
    window.addEventListener('keydown', pauseOnKey);
    return () => window.removeEventListener('keydown', pauseOnKey);
  }, [run.started, run.finished]);

  if (notes) return <ProjectNotes page={notes} onBack={() => setNotes(null)} />;

  if (!run.started && intro) return <main className="slasher-menu campaign-menu campaign-intro">
    <div className="intro-shell">
      <img className="intro-hero" src="/assets/slasher/hero-0.png" alt="" />
      <section className="intro-copy" aria-labelledby="intro-title">
        <h1 id="intro-title">Добро пожаловать в Sanya’s Story</h1>
        <p>В игре четыре уровня. Каждый поможет вам познакомиться со мной как с кандидатом на вакансию: от работы с командой и клиентами до аналитики и создания продуктов.</p>
        <p>В финале вы сможете открыть моё полное резюме, посмотреть древо талантов и познакомиться с моими проектами.</p>
        <p className="intro-signoff">Приятной игры!</p>
        <div className="menu-actions">
          <button autoFocus className="primary" onClick={() => { setIntro(false); run.start(true); }}>Начать игру</button>
          <button onClick={() => setIntro(false)}>Назад</button>
        </div>
      </section>
    </div>
  </main>;

  if (!run.started) return <main className="slasher-menu campaign-menu">
    <div className="menu-shell">
      <div className="menu-copy">
        <h1>Sanya’s Story</h1>
        <p>От управления людьми к созданию продуктов</p>
        <div className="menu-actions">
          {run.saved && <button className="primary" onClick={() => run.start(false)}>{run.finished ? 'Открыть портфолио' : 'Продолжить'}</button>}
          <button className={run.saved ? '' : 'primary'} onClick={() => setIntro(true)}>Новая игра</button>
        </div>
        <div className="menu-controls desktop-keys"><span><kbd>A</kbd> <kbd>D</kbd> Движение</span>
          <span><kbd>Space</kbd> Прыжок</span><span><kbd>F</kbd> Удар</span><span><kbd>E</kbd> Ворота</span></div>
        <div className="project-links" aria-label="О разработке">
          <button onClick={() => setNotes('workflow')}>AI Workflow</button>
          <button onClick={() => setNotes('stack')}>Стек</button>
        </div>
      </div>
      <img className="menu-hero" src="/assets/slasher/hero-3.png" alt="" />
    </div>
  </main>;

  if (run.finished) return <Portfolio earned={run.talents} menu={run.menu} openNotes={setNotes} />;

  const cleared = run.defeated === level.enemies.length;
  const xpEarned = run.xp >= level.threshold;
  return <main className="play slasher" onContextMenu={event => event.preventDefault()}>
    <div className="stage" ref={host} />
    <div className="combat-hud">
      <div className="combat-status">
        <div className="combat-heading"><strong>{level.name}</strong><span aria-label={`Уровень ${run.level + 1} из ${campaign.length}`}><i>Уровень </i>{run.level + 1}/{campaign.length}</span></div>
        <div className="combat-meters">
          <div className="life" aria-label={`Здоровье: ${run.hp} из ${MAX_HP}`}>{'♥'.repeat(run.hp)}<i>{'♡'.repeat(MAX_HP - run.hp)}</i></div>
          <div className="experience">
            <label htmlFor="xp">{xpEarned ? 'Талант открыт' : `Опыт ${run.xp} / ${level.threshold}`}</label>
            <progress id="xp" max={level.threshold} value={Math.min(run.xp, level.threshold)} />
          </div>
          <div className="remaining">{cleared ? '✓ Зачищено' : `Враги ${level.enemies.length - run.defeated}`}</div>
        </div>
      </div>
      <div className="combat-actions">
        <button className="hud-icon" aria-label="Пауза" title="Пауза (P)" onClick={() => run.setPaused(true)}>
          <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>
        </button>
        <FullscreenButton />
        <button className="hud-icon" aria-pressed={muted} aria-label="Без звука" title="Звук" onClick={() => setMuted(toggleSound())}>{muted ? '♪ ×' : '♪'}</button>
        <button aria-label={`Таланты ${run.talents.length}/${talents.length}`} onClick={() => run.setJournal(true)}><span className="talent-label">Таланты </span><span className="talent-icon" aria-hidden="true">✦ </span>{run.talents.length}/{talents.length}</button>
      </div>
    </div>
    {run.notices.length > 0 && <div className="combat-reward" role="status" key={run.notices.join()}>
      {run.notices.map(id => <div key={id}><b>{talents.find(talent => talent.id === id)?.name}</b>
        {' · '}{id === level.reward ? level.armor : 'Талант открыт'}</div>)}
    </div>}
    <div className="combat-footer desktop-keys">A / D — движение <span>Space — прыжок</span> <b>F — удар</b> {cleared && <span>E — выход</span>}</div>
    <nav aria-label="Управление">
      <div><Pad id="left">◀</Pad><Pad id="right">▶</Pad></div>
      <div>{cleared && <Pad id="act">E</Pad>}<Pad id="jump">↥</Pad><Pad id="attack">⚔</Pad></div>
    </nav>
    {overlay && <dialog key={overlay} ref={modal} className={`card ${overlay === 'debrief' ? 'debrief-card' : ''}`} aria-labelledby="modal-title"
      onCancel={event => {
        event.preventDefault();
        if (overlay === 'journal') run.setJournal(false);
        if (overlay === 'pause') run.setPaused(false);
      }}>
      {dead ? <><h2 id="modal-title">Герой пал</h2><p>Открытые таланты сохранены. Попробуй перепрыгивать красные зоны и бей после атаки врага.</p>
        <button className="primary" onClick={run.retry}>Повторить уровень</button></> :
        run.debrief ? <>
          <h2 id="modal-title">{level.name} · пройдено</h2>
          <ul className="reward-list">{[level.talent, level.reward].map((id, index) => {
            const talent = talents.find(item => item.id === id)!;
            return <li key={id}><span>{index ? 'За зачистку' : 'За опыт'}</span><b>{talent.name}</b><p>{talent.text}</p></li>;
          })}</ul>
          <figure className="armor-reward">
            <img src={`/assets/slasher/hero-${run.level + 1}.png`} alt={`Герой с наградой «${level.armor}»`} />
            <figcaption><span>Награда за уровень</span><strong>{level.armor}</strong></figcaption>
          </figure>
          <button className="primary" onClick={run.next}>Продолжить</button>
        </> :
        run.paused ? <><h2 id="modal-title">Пауза</h2>
          <button autoFocus className="primary" onClick={() => run.setPaused(false)}>Продолжить игру</button></> :
        <><h2 id="modal-title">Таланты {run.talents.length}/{talents.length}</h2>
          {talents.filter(talent => run.talents.includes(talent.id)).map(talent => <p key={talent.id}><b>{talent.name}</b> · {talent.text}</p>)}
          {run.talents.length === 0 && <p>Побеждай врагов, чтобы заработать опыт и открыть первый талант.</p>}
          <button onClick={() => run.setJournal(false)}>Вернуться в бой</button></>}
    </dialog>}
    <aside>Поверни телефон горизонтально</aside>
  </main>;
}
