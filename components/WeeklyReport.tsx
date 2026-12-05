"use client";

import { ArrowDownRight, ArrowUpRight, FileText } from "lucide-react";
import { CH, type ChannelId } from "@/lib/data";
import { Badge, ChannelMark } from "./ui";

// Пример отчёта. Цифры демонстрационные: так отчёт будет выглядеть после запуска.
const KPI = [
  { label: "Заявки", value: "54", delta: 0.18 },
  { label: "Цена заявки", value: "1 870 ₸", delta: -0.09, invert: true },
  { label: "Пришли на пробное", value: "23", delta: 0.21 },
  { label: "Оплатили", value: "7", delta: 0.4 },
];

const ROWS: { id: ChannelId; spend: string; leads: number; cpl: string; note: string }[] = [
  { id: "meta", spend: "62 000 ₸", leads: 33, cpl: "1 880 ₸", note: "Лучший креатив: «Своя игра за 8 занятий»" },
  { id: "google", spend: "28 000 ₸", leads: 11, cpl: "2 550 ₸", note: "Самая высокая доходимость до пробного" },
  { id: "tiktok", spend: "14 000 ₸", leads: 10, cpl: "1 400 ₸", note: "Дёшево, но пишут без родителей" },
];

export function WeeklyReport() {
  return (
    <div>
      <div className="flex items-center gap-3 border-b border-line px-4 py-3">
        <FileText className="size-4 text-brand" />
        <div className="min-w-0 flex-1">
          <div className="text-[13.5px] font-semibold">Еженедельный отчёт</div>
          <div className="text-[12px] text-muted">Приходит каждый понедельник в 9:00, в кабинет и WhatsApp</div>
        </div>
        <Badge tone="warn">Пример</Badge>
      </div>

      <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-4">
        {KPI.map((k) => {
          const good = k.invert ? k.delta < 0 : k.delta > 0;
          const Icon = k.delta >= 0 ? ArrowUpRight : ArrowDownRight;
          return (
            <div key={k.label} className="bg-white px-4 py-3">
              <div className="text-[12px] text-muted">{k.label}</div>
              <div className="mt-0.5 flex items-baseline gap-1.5">
                <span className="text-[18px] font-semibold tnum">{k.value}</span>
                <span className={`flex items-center text-[11.5px] font-medium ${good ? "text-good" : "text-bad"}`}>
                  <Icon className="size-3" />
                  {Math.abs(Math.round(k.delta * 100))}%
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <table className="w-full border-t border-line text-[13px]">
        <thead>
          <tr className="bg-canvas text-left text-[12px] text-muted">
            <th className="px-4 py-2 font-medium">Канал</th>
            <th className="px-2 py-2 text-right font-medium">Расход</th>
            <th className="px-2 py-2 text-right font-medium">Заявки</th>
            <th className="px-2 py-2 text-right font-medium">Цена</th>
            <th className="hidden px-4 py-2 font-medium md:table-cell">Комментарий</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r) => (
            <tr key={r.id} className="border-t border-line-2">
              <td className="px-4 py-2.5">
                <span className="flex items-center gap-2">
                  <ChannelMark id={r.id} size={18} />
                  {CH[r.id].short}
                </span>
              </td>
              <td className="px-2 py-2.5 text-right tnum">{r.spend}</td>
              <td className="px-2 py-2.5 text-right font-medium tnum">{r.leads}</td>
              <td className="px-2 py-2.5 text-right tnum">{r.cpl}</td>
              <td className="hidden px-4 py-2.5 text-muted md:table-cell">{r.note}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="grid gap-4 border-t border-line p-4 sm:grid-cols-2">
        <div>
          <div className="text-[12.5px] font-semibold">Что я сделал</div>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[12.5px] leading-snug text-ink-2 marker:text-faint">
            <li>Отключил 2 слабых креатива в TikTok</li>
            <li>Перенёс 15 000 ₸ из TikTok в Instagram</li>
            <li>Добавил 6 минус-слов в Google</li>
          </ul>
        </div>
        <div>
          <div className="text-[12.5px] font-semibold">План на неделю</div>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[12.5px] leading-snug text-ink-2 marker:text-faint">
            <li>Запустить 4 новых сторис под каникулы</li>
            <li>Проверить оффер «пробное + мини-игра»</li>
            <li>Нужно ваше решение: +30 000 ₸ на январь</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
