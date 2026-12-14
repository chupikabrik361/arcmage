# Архимаг

Бесконечная 2D-игра на выживание (жанр Vampire Survivors / Brotato) для **Telegram Mini App**.
Маг ходит по бесконечному полю под управлением плавающего джойстика, заклинания срабатывают сами.
В игре 7 школ магии, у каждой свой стиль, и 8 эволюций-гибридов. Есть элитки, три босса с телеграфами атак
и мета-прогрессия на эссенции.

Стек: **Vite + TypeScript + Phaser 3**. Внешних ассетов нет: все спрайты — пиксельные шаблоны в коде,
в рантайме они собираются в один атлас.

## Запуск локально

```bash
npm install
npm run dev        # http://localhost:5173 (и адрес в локальной сети — открывай с телефона)
```

На ПК управление такое: **WASD / стрелки**, джойстик мышью (зажать в нижней половине экрана), **Esc / P** — пауза.

Полезные параметры URL:

| Параметр | Что делает |
|---|---|
| `?debug=1` | Отладочная панель: FPS, счётчики объектов, «+уровень», «босс», «элита», «god», «+1 мин», «+1000 эссенции», выдача любого заклинания |
| `?autostart=pyro` | Сразу начать забег выбранной школой (`pyro`, `cryo`, `electro`, `necro`, `blood`, `chrono`, `runes`) |

## Сборка

```bash
npm run build      # проверка типов + сборка в dist/
npm run preview    # посмотреть собранную версию
```

`dist/` — полностью статический бандл с относительными путями (`base: './'`). Его можно залить на любой хостинг.

## Деплой

Mini App должна открываться по **HTTPS**.

- **GitHub Pages**: workflow уже лежит в `.github/workflows/deploy.yml`. Запушь в `main`
  и в настройках репозитория выбери *Settings → Pages → Source: GitHub Actions*.
  Адрес будет `https://<user>.github.io/<repo>/`.
- **Vercel / Netlify**: команда сборки `npm run build`, папка `dist`. Больше ничего настраивать не нужно.

## Проверка баланса

Нужен Playwright (`npm i -D playwright`). Запусти `npm run build && npm run preview -- --port 4173`, потом:

- `node scripts/balance.cjs` — урон в секунду каждого заклинания, пассивки школы и эволюции в одинаковых условиях;
- `node scripts/survival.cjs pyro,cryo 8` — честные автозабеги без читов, сколько бот прожил за каждую школу.

## Подключение к боту

1. В [@BotFather](https://t.me/BotFather) создай бота: `/newbot`.
2. Есть два способа подключить игру:
   - **Кнопка меню:** `/mybots` → бот → *Bot Settings* → *Menu Button* → *Configure menu button* → вставь HTTPS-адрес игры и задай текст кнопки (например, «Играть»).
   - **Отдельное Mini App со ссылкой** `t.me/<bot>/<name>`: команда `/newapp` → выбери бота → название, описание, картинка 640×360 → HTTPS-адрес → короткое имя.
3. Открой бота в Telegram и нажми кнопку. Игра сама вызовет `ready()`, `expand()` и `disableVerticalSwipes()`, учтёт вырезы экрана и цвета темы.

Для отладки внутри Telegram на Android включи *Settings → Advanced → Experimental → Enable WebView Inspection*
и подключись через `chrome://inspect`.

## Структура

```
src/
  main.ts                — конфиг Phaser, виртуальное разрешение, resize
  platform.ts            — обёртка Telegram.WebApp с фолбэками (браузер без Telegram)
  audio.ts               — заглушка звука (интерфейс готов под WebAudio)
  data/                  — ВЕСЬ баланс: заклинания, пассивки, враги, сложность, мета, эволюции, достижения
  gfx/                   — палитра (16 цветов) и пиксельные шаблоны спрайтов
  game/
    spells/<id>.ts       — логика каждого заклинания (класс-наследник Spell)
    spells/registry.ts   — id → класс
    EnemyAI.ts           — поведение 8 типов врагов и 3 боссов
    SpatialHash.ts       — пространственная сетка для коллизий и поиска целей
    Fx.ts                — пулы частиц, цифр урона, колец, молний
    LevelUp.ts           — генерация карточек
  save/                  — SaveRepository (интерфейс), Local-реализация (CloudStorage + localStorage), миграции
  scenes/                — Boot → Menu → Game + UI → GameOver
  ui/                    — DOM-помощники, отладочная панель
```

### Как добавить заклинание

1. Добавь запись в `src/data/spells.ts`: id, школа, теги, значения по уровням (`cd`, `dmg`, …).
2. Создай `src/game/spells/<id>.ts` с классом `extends Spell`. Обычно достаточно переопределить `cast(x, y, mult)`;
   для постоянных эффектов — `onTick(dt)`, для реакции на убийства — `onKill`, для отрисовки — `draw(g)`.
3. Зарегистрируй класс в `src/game/spells/registry.ts`.

Тег `echo` разрешает эхо-копии хрономанта повторять это заклинание.

### Как добавить сервер

Реализуй интерфейс `SaveRepository` из `src/save/SaveRepository.ts` (`load`, `save`, `submitRunResult`, `topRuns`)
в классе `ServerSaveRepository`. Отправляй на бэкенд `platform.initData()`, а Go-сервер пусть проверяет подпись
HMAC-SHA256 с токеном бота. Затем подставь новый класс в `src/save/profile.ts`. Игровая логика при этом не меняется.
