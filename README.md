# Help Desk — система управления IT-заявками

Клиент-серверное веб-приложение для учёта и обработки внутренних IT-заявок
компании. Сотрудники создают заявки, IT-специалисты берут их в работу и
ведут переписку в комментариях, администратор видит статистику и состав
пользователей. 

---

## 1. Назначение и возможности

### Роль «Сотрудник» (user)
- Вход по email и паролю;
- Дашборд «Мои заявки» — таблица с цветовой индикацией статусов и приоритетов;
- Создание заявки: категория, приоритет, тема, описание;
- Просмотр своей заявки с возможностьью отмены и чат с техподдержкой (комментарии).

### Роль «IT-специалист» (agent)
- Дашборд со **всеми** заявками офиса;
- Фильтрация списка по статусу («Только открытые» и т.д.);
- Кнопка «Взять в работу» (заявка назначается на агента, статус → in_progress);
- Смена статуса заявки; ответы в комментариях.

### Роль «Администратор» (admin)
- Всё, что умеет агент;
- Админ-панель: карточки статистики (всего / открытых / в работе / решено);
- Таблица всех пользователей системы (без паролей).

---

## 2. Технологический стек

| Слой            | Технология                          |
|-----------------|-------------------------------------|
| Frontend        | React 18, Vite, React Router v6     |
| Язык клиента    | JavaScript (без TypeScript)         |
| UI              | Bootstrap 5 + Bootstrap Icons (CDN) |
| Backend         | Node.js, Express 4                  |
| База данных     | SQLite (файл `server/database.sqlite`), драйвер `sqlite3` |
| Аутентификация  | JWT (`jsonwebtoken`), хеширование паролей `bcryptjs` |
| Формат API      | REST, JSON                          |

---

## 3. Архитектура

```
┌───────────────┐   HTTP/JSON (+JWT)   ┌────────────────┐    SQL    ┌──────────────────┐
│ React SPA     │ ◄──────────────────► │ Express API    │ ◄───────► │ database.sqlite  │
│ Vite, :3000   │                      │ :5000, /api/*  │           │ (4 таблицы)      │
└───────────────┘                      └────────────────┘           └──────────────────┘
```

- Клиент и сервер — отдельные процессы (монорепозиторий, папки `client` и `server`);
- В разработке Vite проксирует `/api/*` на `http://localhost:5000`;
- Сервер не хранит сессии: каждый запрос аутентифицируется JWT.

### Структура репозитория

```
help-desk/
├── README.md
├── client/                      # Frontend
│   ├── index.html               # Bootstrap через CDN, точка входа
│   ├── vite.config.js           # порт 3000 + прокси /api
│   └── src/
│       ├── main.jsx             # монтирование React
│       ├── App.jsx              # роутинг и раскладка
│       ├── constants.js         # словари статусов/приоритетов/ролей
│       ├── api/client.js        # fetch-обёртка с JWT
│       ├── context/AuthContext.jsx  # состояние авторизации
│       ├── utils/format.js      # форматирование дат
│       ├── components/          # Navbar, ProtectedRoute, бейджи
│       └── pages/               # Login, Dashboard, NewTicket,
│                                # TicketDetail, AdminPanel
└── server/                      # Backend
    ├── index.js                 # точка входа Express
    ├── config.js                # порт, JWT-секрет
    ├── db.js                    # подключение SQLite + Promise-обёртки
    ├── init-db.js               # создание таблиц + демо-данные
    ├── middleware/auth.js       # authenticate, requireRole
    └── routes/                  # auth, tickets, comments, categories, admin
```

---

## 4. База данных

### Схема

```
users 1───< tickets >───1 categories
        │       ▲
        │       │
        └───< comments
```

| Таблица    | Поля |
|------------|------|
| **users** | `id`, `name`, `email` (unique), `password` (bcrypt-хеш), `role` (`user`/`agent`/`admin`), `department` |
| **categories** | `id`, `name` (unique) |
| **tickets** | `id`, `title`, `description`, `status` (`open`/`in_progress`/`resolved`/`closed`), `priority` (`low`/`medium`/`high`), `category_id` → categories, `creator_id` → users, `assignee_id` → users (nullable), `created_at` |
| **comments** | `id`, `text`, `ticket_id` → tickets (ON DELETE CASCADE), `author_id` → users, `created_at` |

Целостность значений обеспечивается CHECK-ограничениями, связи — внешними ключами.

### Демо-данные (создаёт `npm run init-db`)

3 пользователя, 3 категории («Оборудование», «Доступы», «ПО»), 5 заявок в разных
статусах, 4 комментария. Пароль всех аккаунтов: **123456**.

| Email | Роль |
|---|---|
| user@company.ru | Сотрудник |
| agent@company.ru | IT-специалист |
| admin@company.ru | Администратор |

---

## 5. REST API

Общий формат ответа при ошибке: `{ "error": "текст" }`.
Коды: `200` ок, `201` создано, `400` ошибка валидации, `401` не авторизован,
`403` нет прав, `404` не найдено, `500` ошибка сервера.

Защищённые маршруты требуют заголовок `Authorization: Bearer <token>`.

### 5.1 Аутентификация

**POST /api/auth/login** — вход.

Запрос:
```json
{ "email": "user@company.ru", "password": "123456" }
```
Ответ `200`:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": { "id": 1, "name": "Иван Петров", "email": "user@company.ru", "role": "user" }
}
```

**GET /api/auth/me** — данные текущего пользователя по токену.

### 5.2 Заявки

**GET /api/tickets** — список заявок.
Доступ: все роли. `user` получает только свои заявки, `agent`/`admin` — все.
Ответ `200` (массив):
```json
[
  {
    "id": 1,
    "title": "Не работает принтер на 3 этаже",
    "description": "...",
    "status": "open",
    "priority": "high",
    "category_id": 1, "creator_id": 1, "assignee_id": null,
    "created_at": "2024-05-20 12:00:00",
    "category_name": "Оборудование",
    "creator_name": "Иван Петров",
    "assignee_name": null
  }
]
```

**GET /api/tickets/:id** — заявка + комментарии.
Доступ: автор заявки, agent, admin. Ответ — объект заявки + поле `comments`:
```json
{
  "...": "поля заявки",
  "comments": [
    { "id": 1, "text": "...", "ticket_id": 2, "author_id": 2,
      "author_name": "Мария Смирнова", "author_role": "agent",
      "created_at": "2024-05-19 10:00:00" }
  ]
}
```

**POST /api/tickets** — создание заявки.
Запрос: `{ "title", "description", "category_id", "priority" }`.
Ответ `201`: `{ "id": 6, "message": "Заявка создана" }`.

**PATCH /api/tickets/:id** — смена статуса и/или исполнителя.
Доступ: `agent`, `admin`. Агент может назначать заявку **только на себя**.
Запрос (поля опциональны): `{ "status": "in_progress", "assignee_id": 2 }`.
Ответ `200`: обновлённый объект заявки.

### 5.3 Комментарии

**POST /api/comments** — добавить комментарий.
Доступ: автор заявки, agent, admin.
Запрос: `{ "ticket_id": 2, "text": "Беру в работу" }`.
Ответ `201`: созданный комментарий с `author_name` и `author_role`.

### 5.4 Категории

**GET /api/categories** — справочник категорий для формы заявки.
Ответ `200`: `[ { "id": 1, "name": "Оборудование" }, ... ]`.

### 5.5 Администрирование (только admin)

**GET /api/admin/stats** — статистика:
```json
{ "total": 5, "open": 2, "in_progress": 1, "resolved": 1, "closed": 1 }
```

**GET /api/admin/users** — пользователи (без паролей):
```json
[ { "id": 1, "name": "Иван Петров", "email": "user@company.ru",
    "role": "user", "department": "Бухгалтерия" } ]
```

---

## 6. Установка и запуск

### Требования
- Node.js ≥ 18;
- (опционально, только если `sqlite3` собирается из исходников) Python 3 и C++ Build Tools.

### Backend
```bash
cd server
npm install          # установка зависимостей
npm run init-db      # ОДИН РАЗ: создание БД и демо-данных
npm start            # запуск: http://localhost:5000
```

### Frontend (в отдельном терминале)
```bash
cd client
npm install
npm run dev          # запуск: http://localhost:3000
```

Открыть `http://localhost:3000`, войти под любым демо-аккаунтом
(пароль `123456`).

### Продакшен-сборка клиента
```bash
cd client
npm run build        # статика в client/dist
npm run preview      # локальный просмотр сборки
```

### Сброс базы данных
Удалить файл `server/database.sqlite` и повторно выполнить `npm run init-db`.

---

## 7. Безопасность

- Пароли хранятся только как bcrypt-хеши (10 раундов);
- JWT подписывается серверным секретом, срок жизни — 12 часов;
- Проверка прав на **каждом** защищённом маршруте (middleware `authenticate`,
  `requireRole`) и в бизнес-логике контроллеров;
- Все SQL-запросы параметризованы — защита от SQL-инъекций;
- Ошибки входа не раскрывают, существует ли email («неверный email или пароль»);
- UI-ограничения (скрытые кнопки/ссылки) дублируют серверные проверки, но не
  заменяют их.

---

## 8. Ограничения и направления развития

Текущая версия — учебная. Возможные расширения:
- управление категориями и пользователями через UI (CRUD для admin);
- пагинация и серверная фильтрация/поиск списка заявок;
- email- или websocket-уведомления о смене статуса;
- вложения файлов к заявкам;
- перенос на PostgreSQL + ORM (Sequelize/Prisma) для боевого масштаба;
- refresh-токены вместо продления одного JWT.