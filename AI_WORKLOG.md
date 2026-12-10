# AI_WORKLOG

## Сводка для MOX

| Этап | Когда | Роль автора | Роль AI |
|---|---|---|---|
| Концепция и каркас | 8 декабря 2026 | Сюжет, аудитория, ограничения и согласование плана | Claude предложил план и реализовал каркас |
| Первый уровень и Visual Pass | 9 декабря 2026, по журналу | Разбор механик и визуальные замечания | Реализация сцены, журнала, эффектов и промежуточных версий |
| Интеграция и переход на слешер | 10 декабря 2026 | Запуск локального сервера, требования к бою, четыре зоны, боссы, выбор управления | Codex адаптировал проект, добавил сохранения, боевой цикл и сценарий браузерной проверки |
| Арт, финал и материалы сдачи | 10 декабря 2026 | Скриншоты, правки по читаемости, резюме и требования MOX | ImageGen и Codex подготовили ассеты, анимации, портфолио, PDF и документацию |

Даты отражают историю проекта. Чистые часы по этапам, общее рабочее время и суммарный расход токенов не фиксировались. Запись об установке зависимостей относится к ранней попытке. Позднее зависимости установились из пользовательского PowerShell.

### Ключевые запросы и решения

- «Помни, что в это будет играть рекрутер. Я думаю, что надо сделать просто слешер». Автор упростил цикл до боя, опыта, награды и выхода. Codex заменил игровые головоломки.
- «Чтобы герой не скользил по полу, а меч реально двигался». После проверки ранней графики автор потребовал смену поз. Агент добавил листы кадров, связал шаг с пройденным расстоянием и синхронизировал урон с кадром попадания.
- «Показывай во всплывающем окне, какие таланты я приобрёл». Автор определил момент показа и кнопку продолжения. Агент добавил окно у ворот, сохранение этого состояния и финальное древо.
- Для иллюстраций талантов задали восемь конкретных символов и единый готический стиль. Для анимаций задали сетку кадров, направление взгляда, позы и общую линию опоры.

### Проверки и дальнейшая работа

Сборка проверяет TypeScript. Сценарий Chromium проходит заставку, четыре уровня, бои с Python и SQL, награды, восемь талантов, портфолио и скачивание актуального PDF. Чтобы ускорить тест, сценарий местами переставляет героя к противнику. Это проверка ключевых переходов, а длительность обычного прохождения отдельно не замерялась.

При дальнейшем развитии я бы проверил баланс с несколькими новыми игроками на телефонах, вынес браузерный сценарий в повторяемую проверку перед публикацией и оптимизировал вес Phaser и графики. Текущая сборка готовится для статического хостинга. Историю промежуточных решений сохранили ниже.

## 2026-12-08, этап 1 (каркас)
Инструмент: Claude (чат с выполнением кода).
Запросы человека: анализ ТЗ и план; срок и лимит 15 минут; план в файл; 8 уточнений и старт реализации.
Человек: ТЗ, ограничения, уточнения, согласование плана.
AI: план, код каркаса, сборка.
Ошибка: оболочка не раскрыла {a,b} в mkdir, 6 файлов не записались, сборка упала. Исправление: папки созданы циклом, файлы записаны заново.
Не проверено: реальный телефон и компьютер, Netlify.
Затраченное время: не замерялось (заполнить фактическое).

## 2026-12-09, этап 2 (зона I)
Запрос человека: правки этапа 1, затем законченная зона I (Mentor, Commander, финальное испытание, журнал); остальные зоны не трогать.
Сделано AI: прыжок срабатывает по нажатию, не по удержанию; поражение и окно рестарта вместо сброса HP; сохранение talents/cleared и «Продолжить»; сброс ввода при blur, resize, orientationchange, pagehide, visibilitychange; механики echo (Mentor) и squad (Commander); финал со Стражем; журнал и окно нового таланта.
Проверка AI (headless Chromium, мобильный viewport, клавиатура): сборка проходит; Mentor до таланта; удержание прыжка Space 2,5 с даёт 1 прыжок; провал и успех Commander; финал до открытия выхода; продолжение из сохранения; поражение и рестарт без ошибок в консоли. В тестах героя ставили на позицию через код, скелета иногда удаляли.
Не проверено: реальный телефон (касания, смена ориентации руками), баланс сложности, скорость в headless была ниже реальной.
Затраченное время: не замерялось (заполнить фактическое).

## Visual pass 1 — Hall environment
- Added a generated 16:9 painted environment plate at `public/assets/hall-of-forgotten-warriors.png`.
- `ZoneScene.preload()` loads the plate and `create()` places it behind gameplay objects.
- Replaced the opaque grey floor rectangle with an invisible Arcade Physics collider so the painted floor remains visible while platform collision stays intact.
- Added low-intensity drifting ambient motes using Phaser tweens (no WebGL post-processing dependency).
- Existing Mentor / Commander / Guardian logic was intentionally left unchanged.
- Build validation is pending: `npm ci` timed out in the current environment before dependencies were installed.

## Visual Pass 4 — combat feedback and mobile controls

- Added procedural idle/run bobbing and airborne pose tilt for the hero.
- Added a short sword-arc slash effect, impact flash/particles, hit flash and defeat fade instead of the white attack rectangle.
- Added a simple enemy combat loop: approach, telegraphed wind-up, attack window, recovery, then approach again.
- Increased hero and skeleton display sizes for better readability.
- Reworked mobile controls into compact icon buttons with safe-area spacing and landscape sizing.
- Preserved the existing Mentor/Commander progression and combat damage rules.
- Validation: `npm ci --no-audit --no-fund` timed out in this environment; therefore a production build could not be run here. Please run `npm ci` and `npm run build` locally before deploying.

## Visual pass 6
- Diagnosed three empty frames in previous 4000x1400 sheet. Replaced with eight nonempty procedural deformation frames, common canvas and scale for idle/walk; this is a temporary animation, not independent drawn poses.
- Added procedural sword swing, removed competing hero position tween, reset scene state on restart and disabled defeated enemy body.
- Build not verified: npm dependencies unavailable in offline cache and online install timed out.

## Pass 7 — playable progression prototype
Added persistent transitions through zones II–IV, six data-driven talent challenges, project links and a three-question final encounter. These later zones are UI prototypes, not yet full Phaser rooms. Added attack cooldown and guarded completed EchoDrill input. Browser build not verified.

## Integrated test candidate
Replaced the quiz-only route with Phaser rooms for zones II–IV, ordered world interactions and a three-phase combat boss. Added ending with portfolio links. Reused the hall background with zone tints; unique painted environments and character art remain outstanding. Browser/build verification not completed in this environment.

## Visual 8
Replaced static raster hero/enemy locomotion with articulated SVG-derived sprite frames; weapon is part of the arm artwork. Updated touch controls, mentor pupils, barrier and HUD. Tradeoff: stylized vector characters instead of painted characters. Browser playtest and full dependency-based build not verified.

## Pass 9
Replaced squad placeholders with animated sprites and task symbols; animated guards; added exit rune, combat feedback and mobile control labels. Syntax transpilation checked; npm dependencies unavailable offline, browser playtest pending.

## Visual 10
- Added four original procedural SVG environment plates (market, library, forge, final chamber); not hand-painted art.
- Added named, tinted guide sprites; they share the hero rig, not individual character models.
- Added synthesized action sounds and mute control; no soundtrack.
- Offline npm ci failed (zustand package not cached); browser validation remains pending.

## Релиз на основе Visual Pass 10

- Исправлены пауза сцены, снятие подписок при переходе и повтор после поражения. Враг в Зале больше не преследует героя до учебной площадки.
- Удары отряда используют анимацию спрайтов. Страж предупреждает об атаке областью на полу, затем проигрывает удар. Границы предупреждения совпадают с областью урона.
- Исправлено масштабирование игровой сцены, улучшена читаемость рун, добавлены модальные окна с клавиатурным фокусом.
- Сценарий в Chromium прошёл четыре зоны и три фазы финала. Проверены восемь талантов, журнал, повтор, сохранение победы и наличие трёх ссылок проектов. Сценарий сокращал перемещения между объектами.

## Слешер для портфолио

- Основной игровой режим состоит из четырёх боевых уровней. Порог опыта открывает первый талант, зачистка даёт вторую награду и открывает выход. На третьем уровне два босса с собственными зонами атаки.
- Добавлены рисованные спрайты героя с четырьмя комплектами брони, двух обычных врагов и обоих боссов. Клавиша удара на компьютере — F.
- Сценарий в Chromium проверил 17 врагов, все восемь наград, закрытый и открытый выходы, уклонение от обоих боссов, прыжок, журнал, повтор после поражения и финальное портфолио. Для ускорения сценарий ставил героя рядом с противниками.

## Покадровые анимации и новые декорации

- Все четыре комплекта брони получили четыре фазы шага, отталкивание, позу в воздухе, приземление и три фазы удара. Кадр шага зависит от пройденного расстояния, а урон наносится на кадре попадания.
- Добавлены рисованные фоны четырёх комнат и закрытое и открытое состояния готических ворот. У Змея Python ядовитая волна, у голема SQL удар по полу с расходящимися кольцами и осколками. Оба босса меняют позу при подготовке и атаке.
- Браузерный сценарий дошёл до портфолио, подтвердил все кадры шага и прыжка, смену поз при ударах, открытие ворот и уклонение от обоих боссов.

## Награды и финальное резюме

- Добавлены покадровая ходьба и атака скелетов, главное меню с героем в финальной броне и окно наград после взаимодействия с воротами.
- Финал показывает восемь талантов в четырёх ветках и открывает отдельный экран резюме. Браузерный сценарий проверил четыре окна наград и переходы по кнопке. Выбор таланта, открытие резюме и возврат проверены вручную.

## Иллюстрированные награды и окружение

- Добавлены портреты в наградах, восемь рисованных иконок талантов, покадровая анимация наёмника и свет, искры и лава на уровнях. У боссов повышена яркость опасных зон и увеличены паузы между атаками.
- Браузерный сценарий проверил четыре портрета наград, динамическое освещение в каждой комнате, анимацию наёмника, паузы боссов и загрузку всех восьми иллюстраций.

## Вступление для рекрутера и PDF

- Новая игра сначала показывает вступление о четырёх уровнях, талантах и проектах. Кнопка «Назад» возвращает в меню, а сохранение сбрасывается только после «Начать игру».
- Финальный экран и экран резюме открывают присланный двухстраничный PDF в отдельной вкладке. Файл в сборке совпадает с оригиналом.

## Движение боссов и обновлённый PDF

- Добавлены отдельные четырёхкадровые циклы ползания Змея Python и ходьбы голема SQL. Кадры привязаны к пройденному расстоянию. У голема при постановке ноги поднимается пыль.
- PDF заменён новым вложением. Браузерный сценарий прошёл все четыре уровня, проверив кадры движения обоих боссов, переход к атакам и загрузку нового PDF в финале.

## Пауза и мобильный экран

- По скриншоту мобильного Safari уменьшили HUD и визуальный вес сенсорных кнопок. На широком горизонтальном экране арена заполняет ширину с привязкой к полу.
- Добавлены кнопка и клавиатурное управление паузой, кнопка полноэкранного режима и запуск с экрана «Домой» для Safari. Локальная проверка состояния подтвердила, что пауза блокирует урон и опыт, а после продолжения расчёты восстанавливаются.

## Возврат из PDF на телефоне

- По обратной связи после проверки на телефоне просмотр PDF перенесён внутрь игры. Обе страницы доступны в прокручиваемом окне, «Назад» закреплена над ними, оригинал можно скачать.
- В браузере проверены загрузка обеих страниц, видимость кнопки после прокрутки до конца и возврат на экран, из которого открыли PDF.
