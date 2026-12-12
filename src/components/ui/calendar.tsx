import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { DayPicker, type DayPickerProps } from "react-day-picker";
import { es } from "react-day-picker/locale";
import { cn } from "@/lib/utils";

export function Calendar({ className, classNames, components, locale = es, ...props }: DayPickerProps) {
  return (
    <DayPicker
      locale={locale}
      showOutsideDays={false}
      fixedWeeks
      className={cn("text-sm text-ink", className)}
      classNames={{
        months: "relative flex flex-wrap gap-5",
        month: "clienty-calendar-month w-fit",
        month_caption: "mb-2 flex h-8 items-center justify-center px-8 font-heading font-semibold capitalize",
        nav: "pointer-events-none absolute inset-x-0 top-0 flex h-8 justify-between",
        button_previous: "pointer-events-auto grid size-8 place-items-center rounded-md border border-line bg-surface text-muted hover:bg-surface-muted disabled:opacity-30 focus-visible:outline-primary",
        button_next: "pointer-events-auto grid size-8 place-items-center rounded-md border border-line bg-surface text-muted hover:bg-surface-muted disabled:opacity-30 focus-visible:outline-primary",
        dropdowns: "flex items-center gap-2",
        dropdown_root: "relative inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 text-sm text-ink",
        dropdown: "absolute inset-0 w-full cursor-pointer opacity-0",
        caption_label: "pointer-events-none inline-flex items-center gap-1",
        month_grid: "border-collapse",
        weekday: "h-7 text-center text-xs font-medium capitalize text-muted",
        day: "h-8 w-8 text-center",
        day_button: "mx-auto grid size-8 place-items-center rounded-md text-sm tabular-nums hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed",
        selected: "[&>button]:bg-primary [&>button]:text-white",
        range_start: "rounded-l-md bg-primary-soft [&>button]:bg-primary [&>button]:text-white",
        range_middle: "bg-primary-soft [&>button]:rounded-none [&>button]:!bg-transparent [&>button]:!text-primary",
        range_end: "rounded-r-md bg-primary-soft [&>button]:bg-primary [&>button]:text-white",
        today: "[&>button]:font-bold [&>button]:underline [&>button]:underline-offset-4",
        disabled: "opacity-35",
        outside: "text-muted opacity-50",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, className: iconClassName }) => {
          const Icon = orientation === "left" ? ChevronLeft : orientation === "right" ? ChevronRight : ChevronDown;
          return <Icon className={cn("size-4", iconClassName)} aria-hidden="true" />;
        },
        ...components,
      }}
      {...props}
    />
  );
}
