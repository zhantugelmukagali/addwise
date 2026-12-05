"use client";

import { AlertTriangle, Check, ChevronRight, CircleCheck, ExternalLink, Info, Lock, LoaderCircle, Plus, ShieldCheck, Unplug } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Badge, Button, ChannelMark, Modal } from "@/components/ui";
import { META_PERMISSIONS, type MetaConnection } from "@/lib/data";
import { cn } from "@/lib/format";
import { useStore } from "@/lib/store";

export default function TargetingPage() {
  const s = useStore();
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight">Таргет</h1>
          <p className="mt-1 text-[13.5px] text-muted">Реклама в Instagram и Facebook через рекламный кабинет Meta</p>
        </div>
        <Badge tone={s.meta ? "good" : "neutral"} dot>
          {s.meta ? "Meta подключена" : "Meta не подключена"}
        </Badge>
      </div>
      {s.meta ? <Connected m={s.meta} /> : <Connect />}
    </>
  );
}

// ---------------- Подключение ----------------

const STEPS = ["Вход через Facebook", "Бизнес-портфолио", "Рекламный аккаунт", "Страница и Instagram", "Пиксель", "Доступы"];

function Connect() {
  const s = useStore();
  const [step, setStep] = useState(-1); // -1 — экран «до подключения»
  const [authing, setAuthing] = useState(false);
  const name = s.profile.name;
  const handle = name.toLowerCase().replace(/\s+/g, "");

  // Что «нашлось» в Meta после входа. В рабочей версии — ответ Graph API.
  const businesses = [{ id: "bm-3817", name, note: "Вы администратор" }];
  const accounts = [
    { id: "act_…4821", name: `${name} — реклама`, currency: "KZT", timezone: "GMT+5, Астана", ok: true },
    { id: "act_…0193", name: "Личный рекламный аккаунт", currency: "USD", timezone: "GMT+0", ok: false },
  ];
  const pages = [{ id: "pg-5521", name, ig: { id: "ig-7740", username: `${handle}.kz` } }];
  const pixels = [{ id: "px-2290", name: `Пиксель ${name}`, note: "Событий за 7 дней: нет" }];

  const [pick, setPick] = useState({ business: businesses[0].id, account: accounts[0].id, page: pages[0].id, pixel: pixels[0].id as string | "new" | "skip" });
  const acc = accounts.find((a) => a.id === pick.account)!;

  const login = () => {
    setAuthing(true);
    setTimeout(() => {
      setAuthing(false);
      setStep(1);
    }, 1800);
  };

  const finish = () => {
    const b = businesses.find((x) => x.id === pick.business)!;
    const pg = pages.find((x) => x.id === pick.page)!;
    const px = pick.pixel === "skip" ? null : pick.pixel === "new" ? { id: "px-new", name: `Пиксель ${name}` } : pixels.find((x) => x.id === pick.pixel)!;
    const m: MetaConnection = {
      user: "Владелец",
      business: { id: b.id, name: b.name },
      adAccount: { id: acc.id, name: acc.name, currency: acc.currency, timezone: acc.timezone },
      page: { id: pg.id, name: pg.name },
      instagram: pg.ig,
      pixel: px,
      connectedAt: Date.now(),
    };
    s.set({ meta: m, profile: { ...s.profile, connected: Array.from(new Set([...s.profile.connected, "meta" as const])) } });
    s.toast({ tone: "success", title: "Meta подключена", body: `${acc.name} · ${acc.currency}` });
  };

  if (step === -1)
    return (
      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="card p-7">
          <ChannelMark id="meta" size={44} />
          <h2 className="mt-5 text-[22px] font-semibold tracking-tight">Подключите рекламный кабинет Meta</h2>
          <p className="mt-2 max-w-[560px] text-[14.5px] leading-relaxed text-ink-2">
            Через него AI-директор будет запускать рекламу в Instagram и Facebook, собирать заявки из лид-форм и перераспределять бюджет. Подключение займёт пару минут.
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {[
              ["Ваш аккаунт остаётся вашим", "Рекламный кабинет и история принадлежат вам"],
              ["Деньги не проходят через нас", "Meta списывает оплату с вашей карты напрямую"],
              ["Отключить можно в любой момент", "Здесь или в настройках Meta"],
            ].map(([t, b]) => (
              <div key={t} className="rounded-xl bg-canvas p-4">
                <ShieldCheck className="size-4 text-good" />
                <div className="mt-2 text-[13.5px] font-semibold">{t}</div>
                <div className="mt-0.5 text-[12.5px] leading-snug text-muted">{b}</div>
              </div>
            ))}
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              onClick={() => setStep(0)}
              className="flex h-11 items-center gap-2.5 rounded-xl bg-[#1877F2] px-5 text-[14.5px] font-semibold text-white shadow-sm transition hover:bg-[#166fe0] cursor-pointer"
            >
              <span className="grid size-5 place-items-center rounded-full bg-white text-[13px] font-bold text-[#1877F2]">f</span>
              Продолжить с Facebook
            </button>
            <span className="text-[12.5px] text-muted">Вход происходит на сайте Facebook, мы не видим ваш пароль</span>
          </div>
        </div>

        <div className="card p-6">
          <div className="text-[15px] font-semibold">Что понадобится</div>
          <ul className="mt-4 space-y-3.5">
            {[
              ["Аккаунт Facebook", "С правами администратора бизнеса"],
              ["Бизнес-портфолио", "Если нет — создадим при подключении"],
              ["Рекламный аккаунт в тенге", "Валюту потом поменять нельзя"],
              ["Страница Facebook и Instagram", "Instagram должен быть связан со страницей"],
            ].map(([t, b]) => (
              <li key={t} className="flex gap-3">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
                  <Check className="size-3" strokeWidth={3} />
                </span>
                <div>
                  <div className="text-[13.5px] font-medium">{t}</div>
                  <div className="text-[12.5px] text-muted">{b}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );

  return (
    <div className="card overflow-hidden">
      {/* шаги */}
      <div className="flex gap-1 overflow-x-auto border-b border-line bg-canvas/60 px-5 py-3">
        {STEPS.map((t, i) => (
          <div key={t} className={cn("flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px]", i === step ? "bg-white font-medium text-ink shadow-sm" : i < step ? "text-ink-2" : "text-faint")}>
            <span className={cn("grid size-5 place-items-center rounded-full text-[11px] font-semibold", i < step ? "bg-good text-white" : i === step ? "bg-ink text-white" : "bg-line text-muted")}>
              {i < step ? <Check className="size-3" strokeWidth={3} /> : i + 1}
            </span>
            {t}
            {i < STEPS.length - 1 && <ChevronRight className="ml-1 size-3.5 text-faint" />}
          </div>
        ))}
      </div>

      <div className="mx-auto max-w-[640px] px-6 py-8">
        {step === 0 && (
          <div className="text-center">
            <ChannelMark id="meta" size={48} className="mx-auto" />
            <h3 className="mt-4 text-[19px] font-semibold">Вход через Facebook</h3>
            <p className="mx-auto mt-1.5 max-w-[440px] text-[13.5px] text-muted">
              Откроется окно Facebook. Войдите и разрешите Addwise доступ к рекламе. Пароль вводится только на сайте Facebook.
            </p>
            <button
              onClick={login}
              disabled={authing}
              className="mx-auto mt-6 flex h-11 items-center gap-2.5 rounded-xl bg-[#1877F2] px-5 text-[14.5px] font-semibold text-white shadow-sm transition hover:bg-[#166fe0] disabled:opacity-70 cursor-pointer"
            >
              {authing ? <LoaderCircle className="size-4 animate-spin" /> : <span className="grid size-5 place-items-center rounded-full bg-white text-[13px] font-bold text-[#1877F2]">f</span>}
              {authing ? "Ждём подтверждения в Facebook…" : "Открыть Facebook"}
            </button>
          </div>
        )}

        {step === 1 && (
          <Pane title="Выберите бизнес-портфолио" sub="Портфолио объединяет рекламные аккаунты, страницы и пиксели компании">
            {businesses.map((b) => (
              <Choice key={b.id} on={pick.business === b.id} onClick={() => setPick({ ...pick, business: b.id })} title={b.name} meta={b.note} />
            ))}
            <AddNew text="Создать новое портфолио" />
          </Pane>
        )}

        {step === 2 && (
          <Pane title="Выберите рекламный аккаунт" sub="С этого аккаунта будет идти реклама и списываться оплата">
            {accounts.map((a) => (
              <Choice
                key={a.id}
                on={pick.account === a.id}
                onClick={() => setPick({ ...pick, account: a.id })}
                title={a.name}
                meta={`${a.id} · ${a.currency} · ${a.timezone}`}
                aside={!a.ok && <Badge tone="warn">USD</Badge>}
              />
            ))}
            {!acc.ok ? (
              <Note tone="warn">
                Аккаунт в долларах: каждый платёж будет с конвертацией из тенге, а отчёты — в долларах. Валюту аккаунта поменять нельзя, лучше выбрать аккаунт в KZT или создать новый.
              </Note>
            ) : (
              <Note tone="good">Валюта KZT и часовой пояс Астаны — то, что нужно для отчётов в тенге.</Note>
            )}
            <AddNew text="Создать рекламный аккаунт в KZT" />
          </Pane>
        )}

        {step === 3 && (
          <Pane title="Страница и Instagram" sub="Реклама будет показываться от имени этих аккаунтов">
            {pages.map((p) => (
              <Choice
                key={p.id}
                on={pick.page === p.id}
                onClick={() => setPick({ ...pick, page: p.id })}
                title={p.name}
                meta="Страница Facebook"
                aside={
                  p.ig && (
                    <span className="flex items-center gap-1.5 rounded-full bg-good-soft px-2.5 py-1 text-[12px] font-medium text-good">
                      <CircleCheck className="size-3.5" /> @{p.ig.username}
                    </span>
                  )
                }
              />
            ))}
            <Note tone="info">Instagram связан со страницей — объявления пойдут от имени @{pages[0].ig.username}, заявки из лид-форм будут приходить сюда.</Note>
          </Pane>
        )}

        {step === 4 && (
          <Pane title="Пиксель" sub="Пиксель на сайте показывает AI, кто из кликнувших записался и оплатил. Без него оптимизация идёт только по заявкам">
            {pixels.map((p) => (
              <Choice key={p.id} on={pick.pixel === p.id} onClick={() => setPick({ ...pick, pixel: p.id })} title={p.name} meta={p.note} aside={<Badge tone="warn">Нет событий</Badge>} />
            ))}
            <Choice on={pick.pixel === "new"} onClick={() => setPick({ ...pick, pixel: "new" })} title="Создать новый пиксель" meta="Пришлём код для сайта и инструкцию" />
            <Choice on={pick.pixel === "skip"} onClick={() => setPick({ ...pick, pixel: "skip" })} title="Пропустить" meta="Можно подключить позже. Лид-формы работают и без пикселя" />
          </Pane>
        )}

        {step === 5 && (
          <Pane title="Что сможет Addwise" sub="Эти разрешения вы только что выдали в Facebook. Их можно отозвать в настройках Meta">
            <div className="divide-y divide-line-2 overflow-hidden rounded-xl border border-line">
              {META_PERMISSIONS.map((p) => (
                <div key={p.scope} className="flex gap-3 px-4 py-3">
                  <Check className="mt-0.5 size-4 shrink-0 text-good" />
                  <div>
                    <div className="text-[13.5px] font-medium">{p.title}</div>
                    <div className="text-[12.5px] text-muted">{p.body}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="rounded-xl bg-canvas p-4">
              <div className="flex items-center gap-2 text-[13px] font-semibold">
                <Lock className="size-4 text-muted" /> Чего Addwise не делает
              </div>
              <ul className="mt-2 space-y-1 text-[12.5px] text-ink-2">
                <li>Не меняет способ оплаты и не видит данные карты</li>
                <li>Не публикует обычные посты в ваш Instagram</li>
                <li>Не превышает бюджет, который вы задали</li>
              </ul>
            </div>
          </Pane>
        )}

        {step >= 1 && (
          <div className="mt-8 flex items-center justify-between border-t border-line pt-5">
            <Button variant="ghost" onClick={() => setStep(step - 1)}>
              Назад
            </Button>
            {step < 5 ? (
              <Button variant="primary" onClick={() => setStep(step + 1)}>
                Продолжить
              </Button>
            ) : (
              <Button variant="ai" icon={<Check className="size-4" />} onClick={finish}>
                Подключить
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------- После подключения ----------------

function Connected({ m }: { m: MetaConnection }) {
  const s = useStore();
  const [confirm, setConfirm] = useState(false);
  const checks: { ok: boolean | "warn"; title: string; body: string; link?: string }[] = [
    { ok: true, title: "Доступ к рекламному аккаунту", body: `${m.adAccount.name}, валюта ${m.adAccount.currency}` },
    { ok: true, title: "Заявки из лид-форм", body: "Будут приходить в Addwise и вам в WhatsApp" },
    { ok: !!m.instagram, title: "Instagram связан", body: m.instagram ? `@${m.instagram.username}` : "Свяжите Instagram со страницей в настройках Meta" },
    { ok: "warn", title: "Пиксель на сайте", body: m.pixel ? "Событий пока нет: установите код на сайт" : "Не подключён: оптимизация будет только по заявкам" },
    { ok: "warn", title: "Способ оплаты в Meta", body: "Проверьте, что карта привязана к рекламному аккаунту", link: "https://business.facebook.com/" },
    { ok: m.adAccount.currency === "KZT" ? true : "warn", title: "Валюта аккаунта", body: m.adAccount.currency === "KZT" ? "Тенге — отчёты без конвертации" : "Не тенге: возможны потери на конвертации" },
  ];
  const ready = checks.filter((c) => c.ok === true).length;

  return (
    <div className="space-y-5">
      <div className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <ChannelMark id="meta" size={44} />
            <div>
              <div className="text-[18px] font-semibold">{m.adAccount.name}</div>
              <div className="text-[13px] text-muted">
                Подключено {new Date(m.connectedAt).toLocaleDateString("ru-RU", { day: "numeric", month: "long" })}
              </div>
            </div>
          </div>
          <Button variant="secondary" icon={<Unplug className="size-4" />} onClick={() => setConfirm(true)}>
            Отключить
          </Button>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field k="Бизнес-портфолио" v={m.business.name} />
          <Field k="Рекламный аккаунт" v={`${m.adAccount.id} · ${m.adAccount.currency}`} />
          <Field k="Страница и Instagram" v={`${m.page.name}${m.instagram ? ` · @${m.instagram.username}` : ""}`} />
          <Field k="Пиксель" v={m.pixel ? m.pixel.name : "Не подключён"} />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <div className="text-[15px] font-semibold">Готовность к запуску</div>
            <span className="text-[12.5px] text-muted tnum">
              {ready} из {checks.length}
            </span>
          </div>
          {checks.map((c) => (
            <div key={c.title} className="flex items-start gap-3 border-b border-line-2 px-5 py-3.5 last:border-0">
              {c.ok === true ? <CircleCheck className="mt-0.5 size-5 shrink-0 text-good" /> : <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warn" />}
              <div className="flex-1">
                <div className="text-[13.5px] font-medium">{c.title}</div>
                <div className="text-[12.5px] text-muted">{c.body}</div>
              </div>
              {c.link && (
                <a href={c.link} target="_blank" rel="noreferrer" className="flex shrink-0 items-center gap-1 text-[12.5px] font-medium text-brand hover:underline">
                  Открыть Meta <ExternalLink className="size-3" />
                </a>
              )}
            </div>
          ))}
        </div>

        <div className="card p-6">
          <div className="text-[15px] font-semibold">Что дальше</div>
          <ol className="mt-4 space-y-4">
            {[
              ["Проверьте оплату в Meta", "Без карты Meta не начнёт показы"],
              ["Установите пиксель", "Необязательно, но AI будет видеть оплаты, а не только заявки"],
              ["Запустите рекламу", "AI создаст кампанию, группы объявлений и лид-форму в вашем кабинете"],
            ].map(([t, b], i) => (
              <li key={t} className="flex gap-3">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-soft text-[12px] font-semibold text-brand">{i + 1}</span>
                <div>
                  <div className="text-[13.5px] font-medium">{t}</div>
                  <div className="text-[12.5px] text-muted">{b}</div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <Modal open={confirm} onClose={() => setConfirm(false)} width={440}>
        <div className="p-6">
          <div className="text-[17px] font-semibold">Отключить Meta?</div>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted">AI перестанет управлять рекламой в этом аккаунте. Кампании в кабинете Meta не удалятся — их можно будет остановить вручную.</p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Отмена
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                s.set({ meta: null, profile: { ...s.profile, connected: s.profile.connected.filter((x) => x !== "meta") } });
                setConfirm(false);
                s.toast({ tone: "info", title: "Meta отключена" });
              }}
            >
              Отключить
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ---------------- мелочи ----------------

function Pane({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="text-[19px] font-semibold">{title}</h3>
      <p className="mt-1 text-[13.5px] text-muted">{sub}</p>
      <div className="mt-5 space-y-2.5">{children}</div>
    </div>
  );
}

function Choice({ on, onClick, title, meta, aside }: { on: boolean; onClick: () => void; title: string; meta?: string; aside?: ReactNode }) {
  return (
    <button onClick={onClick} className={cn("flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition cursor-pointer", on ? "border-brand bg-brand-50 ring-4 ring-brand/10" : "border-line hover:bg-canvas")}>
      <span className={cn("grid size-5 shrink-0 place-items-center rounded-full border-2", on ? "border-brand bg-brand" : "border-line")}>{on && <Check className="size-3 text-white" strokeWidth={3} />}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-medium">{title}</span>
        {meta && <span className="block truncate text-[12.5px] text-muted">{meta}</span>}
      </span>
      {aside}
    </button>
  );
}

function AddNew({ text }: { text: string }) {
  const s = useStore();
  return (
    <button
      onClick={() => s.toast({ tone: "info", title: "Создание откроется в Meta", body: "В рабочей версии откроем нужный раздел Meta Business" })}
      className="flex w-full items-center gap-3 rounded-xl border border-dashed border-line px-4 py-3 text-left text-[13.5px] text-muted hover:bg-canvas hover:text-ink cursor-pointer"
    >
      <Plus className="size-4" />
      {text}
    </button>
  );
}

function Note({ tone, children }: { tone: "warn" | "good" | "info"; children: ReactNode }) {
  const t = { warn: "bg-warn-soft text-warn", good: "bg-good-soft text-good", info: "bg-brand-50 text-brand" }[tone];
  const Icon = tone === "warn" ? AlertTriangle : tone === "good" ? CircleCheck : Info;
  return (
    <div className={cn("flex gap-2.5 rounded-xl px-4 py-3 text-[13px] leading-snug", t)}>
      <Icon className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

function Field({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-xl bg-canvas px-4 py-3">
      <div className="text-[12px] text-muted">{k}</div>
      <div className="mt-0.5 truncate text-[13.5px] font-medium">{v}</div>
    </div>
  );
}
