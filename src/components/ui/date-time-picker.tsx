import { useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, Clock3, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Panel, PanelHeader } from "@/components/ui/panel";
import "@/styles/date-time-picker.css";

export type DateTimeRange = {
  from: string;
  to: string;
  fromTime: string;
  toTime: string;
};

interface DateTimePickerProps {
  value: DateTimeRange;
  onChange: (value: DateTimeRange) => void;
  mode?: "single" | "range";
  label?: string;
  showTime?: boolean;
  allowOpenRange?: boolean;
  clearable?: boolean;
  startMonth?: Date;
  endMonth?: Date;
}

const emptyDateTimeRange: DateTimeRange = { from: "", to: "", fromTime: "", toTime: "" };

const hours = Array.from({ length: 37 }, (_, index) =>
  `${String(9 + Math.floor(index / 4)).padStart(2, "0")}:${String(index % 4 * 15).padStart(2, "0")}`,
);
const toDate = (day: string) => day ? new Date(`${day}T12:00:00`) : undefined;
const toDay = (date?: Date) => date
  ? [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-")
  : "";
const displayDate = new Intl.DateTimeFormat("es-PE", { dateStyle: "short" });
const displayEndpoint = (day: string, time: string) => {
  const date = toDate(day);
  return date ? [displayDate.format(date), time].filter(Boolean).join(" · ") : "";
};

export function DateTimePicker({
  value, onChange, mode = "range", label = "Seleccionar fechas", showTime = true, allowOpenRange = false, clearable = true, startMonth, endMonth,
}: DateTimePickerProps) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(value);
  const [timeTarget, setTimeTarget] = useState<"fromTime" | "toTime">("fromTime");
  const [open, setOpen] = useState(false);
  const [selectingEnd, setSelectingEnd] = useState(false);
  const from = toDate(draft.from);
  const to = toDate(draft.to);
  const isRange = mode === "range";
  const reversedTimes = isRange && draft.from === (draft.to || draft.from) && Boolean(draft.fromTime && draft.toTime && draft.fromTime > draft.toTime);
  const summary = isRange && !value.from && value.to ? `Hasta ${displayEndpoint(value.to, showTime ? value.toTime : "")}`
    : isRange && value.from && !value.to ? `Desde ${displayEndpoint(value.from, showTime ? value.fromTime : "")}`
    : [
    displayEndpoint(value.from, showTime ? value.fromTime : ""),
    isRange ? displayEndpoint(value.to, showTime ? value.toTime : "") : "",
  ].filter(Boolean).join(" – ");

  useLayoutEffect(() => {
    const panel = dialog.current;
    if (open && panel && !panel.open) panel.showModal();
  }, [open]);

  const showPicker = () => {
    setDraft(value);
    setSelectingEnd(false);
    setTimeTarget("fromTime");
    setOpen(true);
  };

  const apply = () => {
    if (!draft.from || reversedTimes) return;
    onChange({
      from: draft.from,
      to: isRange ? draft.to || draft.from : "",
      fromTime: showTime ? draft.fromTime : "",
      toTime: showTime && isRange ? draft.toTime : "",
    });
    dialog.current?.close();
  };

  return (
    <>
      <Button type="button" variant="outline" aria-haspopup="dialog" aria-expanded={open} aria-label={summary ? `${label}: ${summary}` : label} onClick={showPicker} className="h-9 max-w-full gap-2 border-line bg-surface px-3 text-muted">
        <CalendarDays className="size-4 shrink-0 text-primary" aria-hidden="true" />
        <span className="truncate">{summary || label}</span>
      </Button>
      {createPortal(
        <dialog ref={dialog} onClose={() => setOpen(false)} onKeyDown={(event) => { if (event.key === "Escape") event.stopPropagation(); }} aria-labelledby={titleId} className="clienty-date-time-dialog fixed inset-0 m-auto h-fit max-h-[calc(100dvh-2rem)] w-max max-w-[calc(100%-2rem)] overflow-y-auto rounded-xl bg-surface p-0 font-primary text-ink">
          {open && (
            <Panel>
              <PanelHeader className="justify-between">
                <h2 id={titleId} className="font-heading text-base font-semibold">{label}</h2>
                <Button type="button" variant="ghost" onClick={() => dialog.current?.close()} className="size-8 p-0" aria-label="Cerrar calendario"><X className="size-4" aria-hidden="true" /></Button>
              </PanelHeader>
              <div className="flex flex-col lg:flex-row">
                <div className="p-4">
                  {isRange ? (
                    <Calendar
                      mode="range"
                      selected={from || to ? { from: from ?? to, to } : undefined}
                      onSelect={(range, clicked) => {
                        if (selectingEnd) {
                          setDraft((current) => ({ ...current, from: toDay(range?.from), to: toDay(range?.to) }));
                        } else {
                          setDraft((current) => ({ ...current, from: toDay(clicked), to: "" }));
                        }
                        setSelectingEnd(!selectingEnd);
                      }}
                      defaultMonth={from ?? to}
                      startMonth={startMonth}
                      endMonth={endMonth}
                      numberOfMonths={2}
                      className="[&_.clienty-calendar-month~.clienty-calendar-month]:hidden sm:[&_.clienty-calendar-month~.clienty-calendar-month]:block"
                    />
                  ) : (
                    <Calendar captionLayout="dropdown" mode="single" selected={from} onSelect={(date) => setDraft((current) => ({ ...current, from: toDay(date) }))} defaultMonth={from} startMonth={startMonth} endMonth={endMonth} />
                  )}
                </div>
                {showTime && (
                  <div className="space-y-3 border-t border-line bg-canvas p-4 lg:w-48 lg:border-l lg:border-t-0">
                    <h3 className="flex items-center gap-2 text-sm font-semibold"><Clock3 className="size-4 text-primary" aria-hidden="true" />Hora opcional</h3>
                    {isRange && (
                      <div className="grid grid-cols-2 gap-1">
                        <Button type="button" variant="outline" aria-pressed={timeTarget === "fromTime"} onClick={() => setTimeTarget("fromTime")} className="h-8 border-line px-2 aria-pressed:bg-primary-soft">Desde</Button>
                        <Button type="button" variant="outline" aria-pressed={timeTarget === "toTime"} onClick={() => setTimeTarget("toTime")} className="h-8 border-line px-2 aria-pressed:bg-primary-soft">Hasta</Button>
                      </div>
                    )}
                    <Input type="time" aria-label={timeTarget === "fromTime" ? "Hora de inicio" : "Hora final"} value={draft[timeTarget]} onChange={(event) => setDraft((current) => ({ ...current, [timeTarget]: event.target.value }))} className="h-8 border-line" />
                    <div
                      role="group"
                      aria-label="Horas predefinidas"
                      className="grid max-h-28 grid-cols-3 gap-1.5 overflow-y-auto p-0.5 lg:max-h-36 lg:grid-cols-2"
                      onKeyDown={(event) => {
                        const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1
                          : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
                        if (!step) return;
                        const buttons = Array.from(event.currentTarget.querySelectorAll("button"));
                        const index = buttons.indexOf(event.target as HTMLButtonElement);
                        if (index < 0) return;
                        const next = (index + step + buttons.length) % buttons.length;
                        event.preventDefault();
                        setDraft((current) => ({ ...current, [timeTarget]: hours[next] }));
                        buttons[next]?.focus();
                      }}
                    >
                      {hours.map((hour) => (
                        <Button type="button" key={hour} variant="outline" aria-pressed={draft[timeTarget] === hour} tabIndex={(hours.includes(draft[timeTarget]) ? draft[timeTarget] : hours[0]) === hour ? 0 : -1} onClick={() => setDraft((current) => ({ ...current, [timeTarget]: hour }))} className="h-8 border-line px-2 font-numeric text-xs aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-primary">{hour}</Button>
                      ))}
                    </div>
                    <Button type="button" variant="ghost" onClick={() => setDraft((current) => ({ ...current, [timeTarget]: "" }))} className="h-8 px-2 text-xs text-muted">Quitar hora</Button>
                  </div>
                )}
              </div>
              <footer className="space-y-2 border-t border-line bg-surface-muted px-4 py-3">
                <p aria-live="polite" className="text-sm text-muted">
                  {reversedTimes ? "La hora final debe ser igual o posterior a la inicial." : [displayEndpoint(draft.from, draft.fromTime), isRange && displayEndpoint(draft.to, draft.toTime)].filter(Boolean).join(" – ") || (isRange ? "Selecciona las fechas de inicio y fin." : "Selecciona una fecha.")}
                </p>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  {clearable && <Button type="button" variant="ghost" onClick={() => { onChange(emptyDateTimeRange); dialog.current?.close(); }} className="mr-auto h-8 px-2 text-muted">Limpiar</Button>}
                  {isRange && allowOpenRange && (draft.from || draft.to) && <>
                    <Button type="button" variant="ghost" className="h-8 px-2 text-primary" onClick={() => {
                      onChange({ ...emptyDateTimeRange, from: draft.from || draft.to, fromTime: showTime ? draft.fromTime : "" });
                      dialog.current?.close();
                    }}>Solo desde</Button>
                    <Button type="button" variant="ghost" className="h-8 px-2 text-primary" onClick={() => {
                      onChange({ ...emptyDateTimeRange, to: draft.to || draft.from, toTime: showTime ? draft.toTime : "" });
                      dialog.current?.close();
                    }}>Solo hasta</Button>
                  </>}
                  <Button type="button" variant="outline" onClick={() => dialog.current?.close()} className="h-8 border-line">Cancelar</Button>
                  <Button type="button" onClick={apply} disabled={!draft.from || reversedTimes} className="h-8 bg-primary hover:bg-primary hover:brightness-90">Aplicar</Button>
                </div>
              </footer>
            </Panel>
          )}
        </dialog>,
        document.body,
      )}
    </>
  );
}

export function DatePicker({ value, onChange, label = "Seleccionar fecha", clearable = true }: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  clearable?: boolean;
}) {
  return (
    <DateTimePicker
      mode="single"
      showTime={false}
      clearable={clearable}
      label={label}
      value={{ ...emptyDateTimeRange, from: value }}
      onChange={({ from }) => onChange(from)}
    />
  );
}
