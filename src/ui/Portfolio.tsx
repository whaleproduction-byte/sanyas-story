import { useEffect, useRef, useState } from 'react';
import { projects } from '../data/adventure';
import { campaign } from '../data/campaign';
import { talents } from '../data/talents';
import { resume as profile } from '../data/resume';
import type { NotesPage } from './ProjectNotes';

const branches = [
  { title: 'Лидерство', theme: 'leadership' },
  { title: 'Бизнес', theme: 'business' },
  { title: 'Аналитика', theme: 'analysis' },
  { title: 'Продукты', theme: 'creation' },
];
const pdfPath = '/assets/resume.pdf';
const pdfPages = [1, 2];
const talentArt = (id: string) => `/assets/talents/${id}.jpg`;

export function ProjectLinks({ detailed = false }: { detailed?: boolean }) {
  return <div className="portfolio">{projects.map(project => <a href={project.url} key={project.url} target="_blank" rel="noreferrer">
    <strong>{detailed ? project.resumeName : project.name} ↗</strong><span>{detailed ? project.resumeText : project.text}</span>
  </a>)}</div>;
}

function TalentTree({ earned }: { earned: string[] }) {
  const [selected, setSelected] = useState(earned[0] ?? '');
  const talent = talents.find(item => item.id === selected);
  return <section className="talent-tree" aria-labelledby="talent-tree-title">
    <h2 id="talent-tree-title">Древо талантов <span>{earned.length}/{talents.length}</span></h2>
    <div className="tree-root" aria-hidden="true"><img src="/assets/slasher/hero-3.png" alt="" /></div>
    <div className="talent-branches">{branches.map((branch, index) => {
      const { talent: first, reward: second } = campaign[index];
      return <div className={`talent-branch branch-${branch.theme}`} key={branch.title}>
        <h3>{branch.title}</h3>
        {[first, second].map(id => {
          const item = talents.find(talent => talent.id === id)!;
          return <button key={id} type="button" className="talent-node" disabled={!earned.includes(id)}
            aria-pressed={selected === id} onClick={() => setSelected(id)}>
            <img src={talentArt(id)} alt="" />{item.name}
          </button>;
        })}
      </div>;
    })}</div>
    {talent && <div className="talent-description" aria-live="polite">
      <img src={talentArt(talent.id)} alt="" /><div><b>{talent.name}</b><p>{talent.text}</p></div>
    </div>}
  </section>;
}

function PdfViewer({ onBack }: { onBack: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  function close() {
    dialog.current?.close();
    onBack();
  }
  return <dialog ref={dialog} className="pdf-viewer" aria-labelledby="pdf-viewer-title" onCancel={event => {
    event.preventDefault();
    close();
  }}>
    <div className="pdf-viewer-layout">
      <div className="pdf-toolbar">
        <button autoFocus onClick={close}>← Назад</button>
        <h2 id="pdf-viewer-title">Резюме · PDF</h2>
        <a href={pdfPath} download="Резюме Александра Чурина.pdf">Скачать PDF</a>
      </div>
      <div className="pdf-pages" tabIndex={0} aria-label="Страницы PDF резюме">
        {pdfPages.map(page => <figure key={page}>
          <img src={`/assets/resume-preview/page-${page}.jpg`} alt={`Резюме, страница ${page} из ${pdfPages.length}`} />
          <figcaption>{page} / {pdfPages.length}</figcaption>
        </figure>)}
      </div>
    </div>
  </dialog>;
}

function Resume({ back, openPdf }: { back: () => void; openPdf?: () => void }) {
  return <article className="adventure-panel resume-sheet">
    <button className="back-link" onClick={back}>← К итогам игры</button>
    <h1>{profile.name}</h1>
    <p className="summary">{profile.title}</p>
    <p>{profile.location}</p>
    {openPdf && <button className="resume-pdf" onClick={openPdf}>Открыть PDF</button>}
    <section><h2>О себе</h2><p>{profile.summary}</p></section>
    <section>
      <h2>Портфолио</h2>
      <ProjectLinks detailed />
      <p>Все проекты самостоятельно спроектированы и реализованы с использованием AI-инструментов.</p>
    </section>
    <section><h2>Ключевые навыки</h2><ul>{profile.skills.map(skill => <li key={skill}>{skill}</li>)}</ul></section>
    <section>
      <h2>Профессиональный опыт</h2>
      {profile.experience.map(job => <div className="resume-job" key={job.period}>
        <h3>{job.employer} — {job.role}</h3>
        <p className="job-period">{job.period}</p>
        {job.details.length === 1 ? <p>{job.details[0]}</p> :
          <ul>{job.details.map(detail => <li key={detail}>{detail}</li>)}</ul>}
      </div>)}
    </section>
    <section>
      <h2>Образование</h2><p>{profile.education}</p><p>{profile.courses}</p>
    </section>
    <section><h2>Языки</h2><p>{profile.languages}</p></section>
  </article>;
}

export function Portfolio({ earned, menu, openNotes }: { earned: string[]; menu: () => void; openNotes: (page: NotesPage) => void }) {
  const [resume, setResume] = useState(false);
  const [hasPdf, setHasPdf] = useState(false);
  const [viewingPdf, setViewingPdf] = useState(false);
  const openPdf = hasPdf ? () => setViewingPdf(true) : undefined;
  useEffect(() => {
    const request = new AbortController();
    void fetch(pdfPath, { method: 'HEAD', signal: request.signal })
      .then(response => setHasPdf(response.ok && Boolean(response.headers.get('Content-Type')?.includes('application/pdf'))))
      .catch(() => {});
    return () => request.abort();
  }, []);
  return <main className="adventure slasher-victory">
    {resume ? <Resume back={() => setResume(false)} openPdf={openPdf} /> : <div className="adventure-panel victory-panel">
      <h1>Путь пройден</h1>
      <div className="resume-actions"><button className="primary open-resume" onClick={() => setResume(true)}>Открыть резюме</button>
        {openPdf && <button className="resume-pdf" onClick={openPdf}>Открыть PDF</button>}</div>
      <TalentTree earned={earned} />
      <h2>Проекты</h2>
      <ProjectLinks />
      <div className="project-links" aria-label="О разработке">
        <button onClick={() => openNotes('workflow')}>AI Workflow</button>
        <button onClick={() => openNotes('stack')}>Стек</button>
      </div>
      <button onClick={menu}>Главное меню</button>
    </div>}
    {viewingPdf && <PdfViewer onBack={() => setViewingPdf(false)} />}
  </main>;
}
