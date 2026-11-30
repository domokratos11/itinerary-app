"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Archive,
  ArrowDown,
  ArrowUp,
  CalendarArrowUp,
  Check,
  Clock,
  GripVertical,
  Hourglass,
  Info,
  Lightbulb,
  MoreHorizontal,
  Undo2,
} from "lucide-react";

import { CategoryBadge, PriorityBadge } from "@/components/tag-badges";
import { Tip } from "@/components/tip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { stopColor } from "@/domain/map-pins";
import { isDraft } from "@/domain/place-edit";
import { holidayWarnings, stopWarnings } from "@/domain/plan";
import type { PlanItem, Place } from "@/domain/schemas";
import { t } from "@/lib/i18n";
import { useTrip } from "@/lib/trip-store";
import { cn } from "@/lib/utils";

// One stop of the day plan: a station on the day's line. A compact card with
// what helps on the day (the place's hours, how long it takes, a tip for the
// next stop), a check to mark it visited, and a menu for the rest.

// A row of the line: the rail runs down the left in the city's colour
// (--day-line, set on the list) and the stop's number sits on it.
export const LINE_ITEM =
  "relative flex flex-col gap-2 pb-3 pl-9 before:absolute before:inset-y-0 before:left-[12.5px] before:w-[3px] before:bg-(--day-line) first:before:top-3 first:before:rounded-t-full last:before:rounded-b-full";

export type StopOutcome = "done" | "skipped";

type StopProps = {
  // Its place in the day, the same number as its pin on the map.
  number: number;
  item: PlanItem;
  place: Place | undefined;
  // Days this stop could move to; used by the phone menu (wide screens drag
  // it onto the Other days column instead).
  dayOptions: { date: string; label: string }[];
  currentDate: string;
  // Off the day: the place goes back to the ones waiting.
  onRemove: () => void;
  // Off the day and the place archived: it leaves the waiting list too.
  onRemoveAndArchive: () => void;
  onMark: (status: StopOutcome) => void;
  onMoveDay: (date: string) => void;
  onOpenPlace: () => void;
  // The first stop still planned: it is marked "Next" and shows a tip.
  isNext: boolean;
  // On a read-only link: the stop and its details, nothing to change.
  readOnly: boolean;
};

// Wide screens: drag the grip to reorder, or focus it and use Space and the
// arrow keys.
export function SortableStop({
  id,
  leg,
  ...props
}: StopProps & { id: string; leg: ReactNode }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });
  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };
  return (
    <li ref={setNodeRef} style={style} className={LINE_ITEM}>
      {leg}
      <StopCard
        {...props}
        handle={
          props.readOnly ? undefined : (
            <Tip label={t("day.dragToReorder")}>
              <button
                type="button"
                aria-label={t("day.dragToReorder")}
                className="mt-0.5 cursor-grab touch-none rounded-sm text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:cursor-grabbing"
                {...attributes}
                {...listeners}
              >
                <GripVertical />
              </button>
            </Tip>
          )
        }
      />
    </li>
  );
}

// Phones use Move up and Move down in the menu instead of dragging.
export function StopCard({
  number,
  item,
  place,
  dayOptions,
  currentDate,
  onRemove,
  onRemoveAndArchive,
  onMark,
  onMoveDay,
  onOpenPlace,
  isNext,
  readOnly,
  handle,
  buttons,
}: StopProps & {
  handle?: ReactNode;
  buttons?: {
    canUp: boolean;
    canDown: boolean;
    onUp: () => void;
    onDown: () => void;
  };
}) {
  const { holidays } = useTrip();
  const [choosingDay, setChoosingDay] = useState(false);
  const name = place?.name ?? item.placeId;
  const done = item.status === "done";
  const finished = done || item.status === "skipped";
  const warnings = place
    ? [
        ...stopWarnings(place, item.date, t),
        ...holidayWarnings(place, item.date, holidays, t),
      ]
    : [];
  const tip = isNext && !finished ? place?.tips[0] : undefined;
  const canMoveDay = buttons !== undefined && dayOptions.length > 1;

  return (
    <div className="relative">
      <span
        aria-hidden
        className="absolute top-2.5 -left-9 flex size-7 items-center justify-center rounded-full font-heading text-sm font-semibold text-white tabular-nums ring-2 ring-background"
        style={{ backgroundColor: stopColor(item.status) }}
      >
        {number}
      </span>
      <div
        className={cn(
          "flex items-start gap-2 rounded-xl bg-card p-3 shadow-sm ring-1 ring-border",
          isNext && !finished && "ring-2 ring-now/60",
          finished && "opacity-70",
        )}
      >
        {handle}
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div
            className={cn(
              "text-base leading-snug font-semibold",
              done && "line-through",
            )}
          >
            {place ? (
              <button
                type="button"
                aria-label={t("day.openDetails", { name })}
                onClick={onOpenPlace}
                className="rounded-sm text-left underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {name}
                <Info
                  aria-hidden
                  className="ml-1.5 inline size-4 align-[-0.125em] text-muted-foreground"
                />
              </button>
            ) : (
              name
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {isNext && (
              <Badge className="bg-now text-now-foreground">
                {t("home.nextStop")}
              </Badge>
            )}
            {place && (
              <>
                <CategoryBadge category={place.category} />
                <PriorityBadge priority={place.priority} />
              </>
            )}
            {finished && (
              <Badge
                variant="secondary"
                className={cn(done && "bg-success/15 text-success")}
              >
                {done ? t("common.done") : t("common.skipped")}
              </Badge>
            )}
            {place && isDraft(place) && (
              <Badge variant="outline" className="border-dashed">
                {t("common.notResearched")}
              </Badge>
            )}
            {!finished &&
              warnings.map((warning) => (
                <Badge key={warning} variant="destructive">
                  {warning}
                </Badge>
              ))}
          </div>
          {place && (place.openingHours || place.durationMin !== null) && (
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              {place.openingHours && (
                <span
                  className="flex min-w-0 items-center gap-1.5"
                  title={place.openingHours}
                >
                  <Clock className="size-3.5 shrink-0" aria-hidden />
                  <span className="sr-only">{t("common.openingHours")}: </span>
                  <span className="truncate">{place.openingHours}</span>
                </span>
              )}
              {place.durationMin !== null && (
                <span className="flex shrink-0 items-center gap-1.5">
                  <Hourglass className="size-3.5 shrink-0" aria-hidden />
                  <span className="sr-only">{t("common.timeNeeded")}: </span>
                  {t("common.minutes", { minutes: place.durationMin })}
                </span>
              )}
            </div>
          )}
          {tip && (
            <p className="flex gap-1.5 text-sm text-muted-foreground">
              <Lightbulb
                className="mt-0.5 size-3.5 shrink-0 text-now"
                aria-hidden
              />
              <span className="line-clamp-2">{tip}</span>
            </p>
          )}
        </div>
        {!readOnly && (
          <div className="-my-1 -mr-1 flex shrink-0 items-center gap-1">
            <Tip label={t("day.wentName", { name })}>
              <Button
                variant="outline"
                size="icon"
                aria-pressed={done}
                aria-label={t("day.wentName", { name })}
                className={cn(
                  "size-11 rounded-full md:size-9",
                  done &&
                    "border-success bg-success text-white hover:bg-success/90 hover:text-white dark:border-success dark:bg-success dark:hover:bg-success/90",
                )}
                onClick={() => onMark("done")}
              >
                <Check />
              </Button>
            </Tip>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t("day.stopMenu", { name })}
                  className="size-11 text-muted-foreground md:size-9"
                >
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                {buttons && (
                  <>
                    <DropdownMenuItem
                      disabled={!buttons.canUp}
                      onSelect={buttons.onUp}
                    >
                      <ArrowUp />
                      {t("day.moveUp")}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      disabled={!buttons.canDown}
                      onSelect={buttons.onDown}
                    >
                      <ArrowDown />
                      {t("day.moveDown")}
                    </DropdownMenuItem>
                  </>
                )}
                {canMoveDay && (
                  <DropdownMenuItem onSelect={() => setChoosingDay(true)}>
                    <CalendarArrowUp />
                    {t("day.moveToDay")}
                  </DropdownMenuItem>
                )}
                {(buttons || canMoveDay) && <DropdownMenuSeparator />}
                <DropdownMenuItem onSelect={onRemove} className="items-start">
                  <Undo2 className="mt-0.5" />
                  <span className="flex flex-col">
                    {t("day.removeFromDay")}
                    <span className="text-xs font-normal text-muted-foreground">
                      {t("day.removeFromDayHint")}
                    </span>
                  </span>
                </DropdownMenuItem>
                {place && (
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={onRemoveAndArchive}
                    className="items-start"
                  >
                    <Archive className="mt-0.5" />
                    <span className="flex flex-col">
                      {t("day.removeArchive")}
                      <span className="text-xs font-normal text-muted-foreground">
                        {t("day.removeArchiveHint")}
                      </span>
                    </span>
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>
      {canMoveDay && (
        <Drawer open={choosingDay} onOpenChange={setChoosingDay}>
          <DrawerContent className="max-h-[70dvh]">
            <DrawerHeader className="text-left">
              <DrawerTitle>{t("day.moveToDay")}</DrawerTitle>
              <DrawerDescription>
                {t("misc.chooseDayFor", { name })}
              </DrawerDescription>
            </DrawerHeader>
            <ul className="flex flex-col gap-1 overflow-y-auto px-4 pb-6">
              {dayOptions.map((d) => (
                <li key={d.date}>
                  <Button
                    variant={d.date === currentDate ? "secondary" : "ghost"}
                    className="h-11 w-full justify-start"
                    disabled={d.date === currentDate}
                    onClick={() => {
                      setChoosingDay(false);
                      onMoveDay(d.date);
                    }}
                  >
                    {d.label}
                  </Button>
                </li>
              ))}
            </ul>
          </DrawerContent>
        </Drawer>
      )}
    </div>
  );
}
