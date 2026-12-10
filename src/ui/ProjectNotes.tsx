import workflow from '../../AI_WORKFLOW.md?raw';

export type NotesPage = 'workflow' | 'stack';

const stack = [
  ['Интерфейс', 'React 18 и TypeScript', 'Меню, журнал, награды, древо талантов и резюме отделены от игрового цикла. TypeScript помогает проверять данные и интерфейсы между ними.'],
  ['Игровая сцена', 'Phaser 3.90, Canvas/WebGL и Web Audio', 'Phaser управляет игровым циклом, покадровыми спрайтами, эффектами и масштабированием. Короткие звуки синтезируются в браузере.'],
  ['Сохранения', 'Zustand и localStorage', 'Прогресс сохраняется в браузере. Для одиночной игры достаточно локального состояния без аккаунтов и базы данных.'],
  ['Сборка и хостинг', 'Vite, npm и статическая сборка для Netlify', 'Vite собирает HTML, JavaScript и графику в один каталог. Серверное приложение и API-ключи для запуска игры не требуются.'],
  ['AI и разработка', 'Claude, OpenAI Codex (GPT-6.2) и ImageGen', 'Claude использовался на ранних этапах. В приложении Codex я передавал контекст проекта и правки, а агент редактировал и собирал код. ImageGen создал листы спрайтов, фоны и иллюстрации.'],
  ['Инструменты проверки', 'Встроенное управление браузером Codex и инструменты работы с изображениями и PDF', 'Браузер использовался для проверки прохождения и интерфейса. PDF разобрали локально для сверки экрана резюме. В самой игре нет внешних коннекторов или MCP.'],
];

export function ProjectNotes({ page, onBack }: { page: NotesPage; onBack: () => void }) {
  const [title, ...content] = workflow.trim().split(/\r?\n/);
  return <main className="adventure slasher-victory">
    <article className="adventure-panel resume-sheet project-notes">
      <button className="back-link" onClick={onBack}>← Назад</button>
      <h1>{page === 'stack' ? 'Стек' : title.replace(/^# /, '')}</h1>
      {page === 'stack' ? <dl>{stack.map(([area, tools, reason]) => <div key={area}>
        <dt>{area}</dt><dd><strong>{tools}</strong><p>{reason}</p></dd>
      </div>)}</dl> : content.filter(Boolean).map((line, index) => line.startsWith('## ')
        ? <h2 key={index}>{line.slice(3)}</h2>
        : line.startsWith('> ') ? <blockquote key={index}>{line.slice(2)}</blockquote> : <p key={index}>{line}</p>)}
    </article>
  </main>;
}
