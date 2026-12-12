import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import "@/styles/date-time-picker.css";

const periods = ["Hoy", "Ayer", "Últimos 7 días", "Últimos 30 días", "Este mes", "Rango personalizado"] as const;
type Period = typeof periods[number];
const limaDay = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima", year: "numeric", month: "2-digit", day: "2-digit" });
const shortDate = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium" });
const asDate = (value: string) => new Date(value + "T12:00:00");
const asDay = (date: Date) =>
  [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");

function periodDates(period: Exclude<Period, "Rango personalizado">) {
  const end = asDate(limaDay.format(new Date()));
  const start = new Date(end);
  if (period === "Este mes") {
    start.setDate(1);
    end.setMonth(end.getMonth() + 1, 0);
  } else {
    if (period === "Ayer") end.setDate(end.getDate() - 1);
    const offset = period === "Últimos 7 días" ? 6 : period === "Últimos 30 días" ? 29 : period === "Ayer" ? 1 : 0;
    start.setDate(start.getDate() - offset);
  }
  return { from: asDay(start), to: asDay(end) };
}

type DateRange = { from: string; to: string };

export function DateRangeFilter({ value, onChange }: {
  value: DateRange;
  onChange: (range: DateRange) => void;
}) {
  const id = useId();
  const popover = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLSpanElement>(null);
  const [draft, setDraft] = useState(value);
  const [period, setPeriod] = useState<Period>("Rango personalizado");
  const [month, setMonth] = useState(() => asDate(value.from || value.to || limaDay.format(new Date())));
  const [selectingEnd, setSelectingEnd] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const panel = popover.current;
    const button = trigger.current?.closest("button");
    if (!panel || !button) return;
    panel.setAttribute("popover", "auto");
    button.setAttribute("popovertarget", id);
    const position = () => {
      const open = panel.matches(":popover-open");
      if (!open) return;
      const anchor = button.getBoundingClientRect();
      const gutter = 8;
      panel.style.left = Math.max(gutter, Math.min(anchor.left, window.innerWidth - panel.offsetWidth - gutter)) + "px";
      panel.style.top = Math.max(gutter, Math.min(anchor.bottom + gutter, window.innerHeight - panel.offsetHeight - gutter)) + "px";
    };
    const close = (event: Event) => {
      if (panel.matches(":popover-open") && !(event.target instanceof Node && panel.contains(event.target))) panel.hidePopover();
    };
    const update = () => {
      setIsOpen(panel.matches(":popover-open"));
      position();
    };
    const observer = new ResizeObserver(position);
    observer.observe(panel);
    panel.addEventListener("toggle", update);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      observer.disconnect();
      panel.removeEventListener("toggle", update);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [id]);

  const prepare = () => {
    if (popover.current?.matches(":popover-open")) return;
    setDraft(value);
    setMonth(asDate(value.from || value.to || limaDay.format(new Date())));
    setSelectingEnd(false);
    setPeriod(periods.find((option) => {
      if (option === "Rango personalizado") return false;
      const range = periodDates(option);
      return range.from === value.from && range.to === value.to;
    }) ?? "Rango personalizado");
  };
  const invalidDates = Boolean(draft.from && draft.to && draft.from > draft.to);
  const apply = () => {
    if (invalidDates) return;
    onChange({ from: draft.from, to: draft.to });
    popover.current?.hidePopover();
  };

  const dates = [value.from, value.to].filter(Boolean);
  const dateText = dates.length === 2 && dates[0] === dates[1] ? shortDate.format(asDate(dates[0]))
    : dates.length === 1 ? (value.from ? "Desde " : "Hasta ") + shortDate.format(asDate(dates[0]))
    : dates.map((date) => shortDate.format(asDate(date))).join(" – ");

  return (
    <>
      <Button type="button" variant="outline" aria-haspopup="dialog" aria-controls={id} aria-expanded={isOpen} onClick={prepare} className="h-9 max-w-full gap-2 border-line px-3 text-muted">
        <CalendarDays className="size-4 shrink-0 text-primary" aria-hidden="true" />
        <span ref={trigger} className="truncate">{dateText || "Fechas"}</span>
        <ChevronDown className={isOpen ? "size-4 shrink-0 rotate-180" : "size-4 shrink-0"} aria-hidden="true" />
      </Button>
      {createPortal(
        <div ref={popover} id={id} role="dialog" aria-label="Filtrar por fechas" className="clienty-date-range-popover fixed inset-auto m-0 hidden max-h-[calc(100dvh-1rem)] w-[296px] max-w-[calc(100vw-1rem)] overflow-y-auto rounded-lg border border-line bg-surface p-0 font-primary text-xs text-ink shadow-xl [&:popover-open]:block">
          <div className="min-w-0 space-y-1.5 p-2">
            <label className="flex items-center justify-between gap-2 text-xs text-muted">
              <span>Período</span>
              <span className="relative w-44 min-w-0">
                <Select value={period} className="h-[26px] border-line py-0 pl-2 pr-6 text-xs" onChange={(event) => {
                  const option = event.target.value as Period;
                  setPeriod(option);
                  setSelectingEnd(false);
                  if (option === "Rango personalizado") return;
                  const range = periodDates(option);
                  setDraft((current) => ({ ...current, ...range }));
                  setMonth(asDate(range.from));
                }}>
                  {periods.map((option) => <option key={option} value={option}>{option}</option>)}
                </Select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3 -translate-y-1/2" aria-hidden="true" />
              </span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(["from", "to"] as const).map((field) => (
                <label key={field} className="min-w-0 space-y-1 text-xs text-muted">
                  <span>{field === "from" ? "Desde" : "Hasta"}</span>
                  <Input type="date" value={draft[field]} onChange={(event) => {
                    const date = event.target.value;
                    setPeriod("Rango personalizado");
                    setSelectingEnd(false);
                    setDraft((current) => ({ ...current, [field]: date }));
                    if (date) setMonth(asDate(date));
                  }} className="h-7 min-w-0 border-line px-2 font-numeric text-xs" />
                </label>
              ))}
            </div>
            <div className="rounded-md border border-line p-1.5">
              <Calendar mode="range" fixedWeeks={false} month={month} onMonthChange={setMonth} today={asDate(limaDay.format(new Date()))}
                selected={draft.from || draft.to ? { from: asDate(draft.from || draft.to), to: draft.to ? asDate(draft.to) : undefined } : undefined}
                onSelect={(range, clicked) => {
                  setPeriod("Rango personalizado");
                  setDraft((current) => selectingEnd && range?.from && range.to
                    ? { ...current, from: asDay(range.from), to: asDay(range.to) }
                    : { ...current, from: asDay(clicked), to: "" });
                  setSelectingEnd(!selectingEnd);
                }}
                classNames={{
                  months: "relative w-full",
                  month: "w-full",
                  month_caption: "mb-1 flex h-[26px] items-center justify-center px-7 font-heading text-xs font-semibold capitalize",
                  nav: "pointer-events-none absolute inset-x-0 top-0 flex h-[26px] justify-between",
                  month_grid: "w-full table-fixed border-collapse",
                  weekday: "h-5 text-center text-xs font-medium text-muted",
                  day: "h-[26px] text-center",
                }}
                className="[&_button]:size-[26px] [&_button]:text-xs"
              />
            </div>
            {(invalidDates) && <p role="alert" className="text-xs text-danger">Hasta debe ser igual o posterior a Desde.</p>}
          </div>
          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-canvas px-2 py-1.5">
            <Button type="button" variant="ghost" className="h-[26px] px-2 text-xs text-muted" onClick={() => {
              onChange(periodDates("Hoy"));
              popover.current?.hidePopover();
            }}>Restablecer</Button>
            <div className="flex gap-2">
              <Button type="button" variant="outline" className="h-[26px] border-line px-2 text-xs" onClick={() => popover.current?.hidePopover()}>Cancelar</Button>
              <Button type="button" className="h-[26px] bg-primary px-2 text-xs hover:bg-primary-deep" disabled={invalidDates} onClick={apply}>Aplicar filtro</Button>
            </div>
          </footer>
        </div>,
        document.body,
      )}
    </>
  );
}
