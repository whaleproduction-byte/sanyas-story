import { useState } from 'react';
import { useGame } from '../store/game';
import { zones } from '../data/zones';
import { trials, projects } from '../data/adventure';
import { talents } from '../data/talents';
export function Adventure(){
 const s=useGame(); const [feedback,setFeedback]=useState(''); const [phase,setPhase]=useState(0);
 const [journal,setJournal]=useState(false);
 const pair=trials.slice((s.zone-1)*2,s.zone*2); const trial=pair.find(t=>!s.talents.includes(t.id));
 const final=s.zone===4; const finished=s.cleared.includes(4);
 const boss=[{q:'Команда не справляется с задачей. Как помочь?',a:['Распределить роли и показать пример','Уволить всех'],correct:0},{q:'Клиент и данные противоречат гипотезе. Что делать?',a:['Игнорировать','Проверить данные и уточнить потребности'],correct:1},{q:'Как превратить идею в продукт?',a:['Собрать прототип, проверить и улучшить','Остановиться на идее'],correct:0}];
 const answer=(i:number)=>{if(!trial)return;if(i!==trial.answer){setFeedback('Попробуй ещё раз.');return;}setFeedback('');s.unlock(trial.id);};
 return <main className={'adventure zone-'+s.zone}><div className="adventure-panel"><div className="adventure-top"><small>SANYA’S STORY · {final?'ФИНАЛ':`ЗОНА ${s.zone+1}`}</small><button onClick={()=>setJournal(!journal)}>Журнал {s.talents.length}/8</button></div>
 <h1>{final?'Последнее испытание':zones[s.zone].name}</h1>
 {journal?<><h2>Таланты</h2>{talents.map(t=><p key={t.id}>{s.talents.includes(t.id)?'◆ '+t.name+' — '+t.text:'◇ '+t.name}</p>)}<button onClick={()=>setJournal(false)}>Назад</button></>:s.toast?<><h2>Получен талант: {talents.find(t=>t.id===s.toast)?.name}</h2><p>{talents.find(t=>t.id===s.toast)?.text}</p><button onClick={s.closeToast}>Продолжить</button></>:final?finished?<><h2>Победа!</h2><p>От управления людьми к созданию продуктов.</p>{projects.map(p=><p key={p.url}><a href={p.url} target="_blank" rel="noreferrer">{p.name}</a> — {p.text}</p>)}<button onClick={()=>s.start(true)}>Новая игра</button></>:<><h2>Страж · фаза {phase+1}/3</h2><p>{boss[phase].q}</p>{boss[phase].a.map((a,i)=><button key={a} onClick={()=>{if(i!==boss[phase].correct){setFeedback('Страж отражает удар. Попробуй снова.');return;}setFeedback('');if(phase===2)s.clear(4);else setPhase(phase+1);}}>{a}</button>)}</>:trial?<><h2>{trial.title}</h2><p>{trial.question}</p>{trial.options.map((a,i)=><button key={a} onClick={()=>answer(i)}>{a}</button>)}</>:<><h2>Зона пройдена</h2>{s.zone===3&&projects.map(p=><p key={p.url}><a href={p.url} target="_blank" rel="noreferrer">{p.name}</a> — {p.text}</p>)}<button onClick={()=>{s.clear(s.zone);s.advance();}}>Следующая зона →</button></>}
 <p role="status">{feedback}</p></div></main>;
}
