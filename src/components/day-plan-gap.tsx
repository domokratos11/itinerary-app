"use client";

import { Plus } from "lucide-react";

import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// A gap of the day's line, between two stops: the whole row is one button
// that opens the quick add sheet for exactly that gap, so there's no small
// target to aim at. A round + sits on the rail and is always fully shown; on
// hover or focus it fills in and, from md, says what it does. It stays in the
// layout (just hidden) while a stop is dragged, so nothing jumps.
export function GapRow({
  onAdd,
  hidden,
  rail,
}: {
  onAdd: () => void;
  hidden: boolean;
  // Whether the day's line runs through this gap (not on an empty day).
  rail: boolean;
}) {
  return (
    <li
      className={cn(
        "relative h-11 md:h-8",
        rail &&
          "before:absolute before:inset-y-0 before:left-[12.5px] before:w-[3px] before:bg-(--day-line)",
        hidden && "invisible",
      )}
    >
      <button
        type="button"
        aria-label={t("quickAdd.addHere")}
        onClick={onAdd}
        className="group/plus absolute inset-0 flex w-full cursor-pointer items-center gap-2 rounded-md text-left outline-none"
      >
        <span
          aria-hidden
          className="relative flex size-7 shrink-0 items-center justify-center rounded-full border border-primary/50 bg-background text-primary shadow-xs group-hover/plus:border-primary group-hover/plus:bg-primary group-hover/plus:text-primary-foreground group-focus-visible/plus:border-primary group-focus-visible/plus:bg-primary group-focus-visible/plus:text-primary-foreground group-focus-visible/plus:ring-2 group-focus-visible/plus:ring-ring md:ml-0.5 md:size-6"
        >
          <Plus className="size-4" />
        </span>
        <span
          aria-hidden
          className="hidden items-center gap-2 text-xs font-medium text-primary opacity-0 group-hover/plus:opacity-100 group-focus-visible/plus:opacity-100 md:flex md:flex-1"
        >
          {t("quickAdd.addHere")}
          <span className="h-px flex-1 border-t border-dashed border-primary/50" />
        </span>
      </button>
    </li>
  );
}
