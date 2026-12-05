# Addwise — прототип

AI-директор по маркетингу. Демо-кейс: новый аккаунт TeenDev (школа программирования, Астана), реклама ещё не запускалась.

## Запуск

```bash
npm install
cp .env.example .env.local   # вписать ключ
npm run dev
```

## ИИ

Чат, стратегия в онбординге и генерация креативов идут через LLM по OpenAI-совместимому API.

| Переменная | Значение |
|---|---|
| `AI_API_KEY` | ключ провайдера |
| `AI_BASE_URL` | по умолчанию `https://openrouter.ai/api/v1` |
| `AI_MODEL` | по умолчанию `openai/gpt-4o-mini` |

Подходит OpenRouter (один ключ, любые модели), OpenAI и другие совместимые провайдеры.
Без ключа работает сценарный режим с заготовленными ответами.

Распределение бюджета считает модель в `lib/model.ts`, не LLM. Прогнозов заявок в интерфейсе нет: до запуска данных нет.

## Публикация

vercel.com → Add New → Project → этот репозиторий → в Environment Variables добавить `AI_API_KEY` (и при желании `AI_MODEL`) → Deploy.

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
