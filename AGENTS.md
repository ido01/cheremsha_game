# Cheremsha Games: рабочие заметки

## Стек

- Create React App 5 (`react-scripts`) и TypeScript 4.
- React 19, React Router 7, Material UI 6 + Emotion.
- Redux Toolkit, Redux Saga и `redux-injectors` для состояния приложения.
- Axios через `src/utils/request.ts` для API; токен берётся из `localStorage` (`corp_token`).
- `yarn` — основной менеджер зависимостей; зависимости уже находятся в `node_modules`.
- В проекте используются русская локаль Day.js и шрифты CoFo из `public/fonts`.

## Структура

- `src/app/pages` — маршруты верхнего уровня. Игровые страницы находятся под `/game/*`.
- `src/app/modules/Game/templates` — самостоятельные игровые режимы.
- `src/app/modules/Layout/templates/Game.tsx` — общий защищённый контейнер игры.
- `src/app/components` — переиспользуемые UI-компоненты.
- `src/types` — общие TypeScript-типы. Для результатов игр используется `types/IGame.ts`.
- `public/assets` — изображения и игровые ассеты, сгруппированные по игре.

## Как добавлять игру

1. Создать папку или компонент в `src/app/modules/Game/templates/<GameName>` и экспортировать React-компонент.
2. Добавить `Route` в `src/app/pages/GamePages.tsx`. Маршрут должен поддерживать URL с префиксом `/game`.
3. Добавить плитку в массив `links` компонента `GameList` с путём `/game/<slug>`.
4. Для рекорда использовать `request('games/<slug>')`; отправку результата делать `POST` с `{ points }`, если это поддерживает API.
5. Для общего состояния игры использовать `EGameState` (`INIT`, `GAME`, `RESULT`), а адаптивность строить через MUI `useMediaQuery`.
6. Крупные игровые области размещать внутри `Game` layout и учитывать мобильную ширину/высоту viewport.

## Стили и код

- Использовать MUI `sx`, тему из `src/styles/theme`, существующие компоненты и иконки.
- Импорты из `src` разрешены через `baseUrl: ./src` (`app/...`, `types/...`, `utils/...`).
- Соблюдать строгий TypeScript: не добавлять `any` без причины, типизировать props и ответы API.
- Форматирование — Prettier; после каждого сохранения изменённого файла сразу запускать `yarn lint:file <path>` (ESLint с `--fix`), не откладывая до конца задачи.
- Перед завершением задачи запускать полный `yarn lint` и `yarn build`.
- Не менять `public/index.html`, базовую тему и общие layout-компоненты ради одной игры без необходимости.

## Команды

- `yarn start` — локальная разработка на CRA.
- `yarn lint` — `tsc --noEmit` и ESLint с автоисправлением.
- `yarn lint:file <path>` — ESLint с автоисправлением для одного файла.
- `yarn build` — production-сборка в `build/`.
- `yarn test` — тесты CRA.
- `yarn format` — форматирование файлов `src/**/*.ts` и `src/**/*.tsx`.

## API и окружение

- `REACT_APP_API_HOST` задаёт базовый API-хост; в локальном `.env` сейчас используется `/`.
- `REACT_APP_NAME` используется в заголовке приложения.
- `request` автоматически выставляет `Authorization`, `Accept` и `Content-Type`; не дублировать их в игровых компонентах.
- Не коммитить секреты из `.env`; файл `.env.example` служит только шаблоном.

## Контекст Moon

Перед продолжением разработки Moon использовать `src/app/modules/Game/templates/Moon/CONTEXT.md`: там зафиксированы механики, решения API и незавершённый переход к серверному балансу монет.

## Контекст Emoji

Перед продолжением разработки Emoji использовать `src/app/modules/Game/templates/Emoji/CONTEXT.md`: там зафиксированы текущая структура, поведение экранов, API и список нереализованных частей.
