# Addwise — прототип

AI-директор по маркетингу. Демо-кейс: новый аккаунт TeenDev (школа программирования, Астана), реклама ещё не запускалась.

## Запуск

```bash
npm install
cp .env.example .env.local   # вписать ключ
npm run dev
```

## ИИ

Чат, стратегия и генерация креативов идут через LLM по OpenAI-совместимому API. По умолчанию **Google Gemini Flash**: бесплатный ключ в [Google AI Studio](https://aistudio.google.com), аккаунт должен принадлежать человеку 18+.

| Переменная | Значение |
|---|---|
| `AI_API_KEY` | ключ провайдера (обязательно) |
| `AI_BASE_URL` | по умолчанию Gemini: `https://generativelanguage.googleapis.com/v1beta/openai` |
| `AI_MODEL` | по умолчанию `gemini-flash-latest` |
| `AI_REASONING_EFFORT` | необязательно: `low`, чтобы модель отвечала быстрее |

Запасной бесплатный вариант: Groq (`https://api.groq.com/openai/v1`, модель `openai/gpt-oss-120b`). Без ключа работает сценарный режим.

AI-директор отвечает рабочими документами: медиаплан с кнопкой «Применить», превью объявлений в интерфейсе площадок, таблицы с выгрузкой в CSV, пример еженедельного отчёта, задачи на генерацию креативов.

## Кредиты

Чат бесплатный. Генерация креативов, видео и новой стратегии списывает кредиты (цены в `FORMATS` и `STRATEGY_COST` в `lib/data.ts`). Пока оплата не подключена, баланс 0 и задачи ждут пополнения в разделе «Креативы». Для проверки генерации можно выставить баланс в консоли браузера:

```js
const s = JSON.parse(localStorage["addwise-v2"]); s.credits = 100; localStorage["addwise-v2"] = JSON.stringify(s); location.reload();
```

## Публикация

vercel.com → Add New → Project → этот репозиторий → в Environment Variables добавить `AI_API_KEY` → Deploy. После смены переменных нужен Redeploy.

## Экраны

`/onboarding` → `/dashboard` (запуск) · `/director` (чат) · `/plan` · `/creatives` · `/budget` · `/decisions`

Начать заново: кнопка ↺ внизу сайдбара.

## Картинки креативов

Файлы в `public/creatives/`, пути в `CREATIVE_IMAGES` в `lib/data.ts`.

## Структура

- `lib/ai.ts` — клиент LLM (сервер)
- `lib/prompts.ts` — промпты, инструменты чата, проверка ответов
- `lib/fallback.ts` — сценарный режим без ключа
- `app/api/*` — эндпоинты: `chat` (стрим), `strategy`, `creatives`
- `lib/model.ts` — распределение бюджета по каналам
- `lib/store.tsx` — состояние (localStorage)
