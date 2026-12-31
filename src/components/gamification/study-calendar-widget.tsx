"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Radio,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface CalendarExamMarker {
  title: string;
  dateIso: string;
  examType: string;
  isLive: boolean;
  token?: string;
}

export interface StudyCalendarWidgetProps {
  activeStudyDates: string[];
  upcomingExams: CalendarExamMarker[];
  streakCount: number;
}

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

function toDateKey(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

function getLocalTodayKey(): string {
  const now = new Date();
  return toDateKey(now.getFullYear(), now.getMonth(), now.getDate());
}

function extractExamDateKey(dateIso: string): string | null {
  if (!dateIso) return null;
  const trimmed = dateIso.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return trimmed.slice(0, 10);
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10);
}

function formatExamTypeLabel(type: string): string {
  switch (type) {
    case "daily":
      return "Daily Practice";
    case "weekly":
      return "Weekly Test";
    case "unit":
      return "Unit-Wise Test";
    case "monthly":
      return "Monthly Exam";
    case "pyq":
      return "PYQ Practice";
    case "mock":
      return "Full-Length Mock";
    default:
      return type;
  }
}

function formatSelectedHeading(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return dateKey;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

function formatExamTime(dateIso: string): string {
  const parsed = new Date(dateIso);
  if (Number.isNaN(parsed.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
}

const emptySubscribe = () => () => {};
const getServerTodayKey = () => new Date().toISOString().slice(0, 10);

export function StudyCalendarWidget({
  activeStudyDates,
  upcomingExams,
  streakCount,
}: StudyCalendarWidgetProps) {
  const todayKey = useSyncExternalStore(
    emptySubscribe,
    getLocalTodayKey,
    getServerTodayKey
  );

  const defaultMonth = useMemo(() => {
    const [y, m] = todayKey.split("-").map(Number);
    if (y && m) {
      return { year: y, month: m - 1 };
    }
    const now = new Date();
    return { year: now.getUTCFullYear(), month: now.getUTCMonth() };
  }, [todayKey]);

  const [viewMonthOverride, setViewMonthOverride] = useState<{
    year: number;
    month: number;
  } | null>(null);
  const [selectedKeyOverride, setSelectedKeyOverride] = useState<string | null>(
    null
  );

  const viewMonth = viewMonthOverride ?? defaultMonth;
  const selectedKey = selectedKeyOverride ?? todayKey;

  const studyDateSet = useMemo(() => {
    const set = new Set<string>();
    for (const d of activeStudyDates) {
      if (typeof d === "string" && /^\d{4}-\d{2}-\d{2}/.test(d)) {
        set.add(d.slice(0, 10));
      }
    }
    return set;
  }, [activeStudyDates]);

  const examsByDate = useMemo(() => {
    const map = new Map<string, CalendarExamMarker[]>();
    for (const exam of upcomingExams) {
      const key = extractExamDateKey(exam.dateIso);
      if (!key) continue;
      const existing = map.get(key);
      if (existing) {
        existing.push(exam);
      } else {
        map.set(key, [exam]);
      }
    }
    return map;
  }, [upcomingExams]);

  const calendarCells = useMemo(() => {
    const { year, month } = viewMonth;
    const firstOfMonth = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6
    const startOffset = (firstOfMonth.getDay() + 6) % 7;

    const prevMonthDays = new Date(year, month, 0).getDate();
    const cells: Array<{
      key: string;
      day: number;
      inCurrentMonth: boolean;
      targetYear: number;
      targetMonth: number;
    }> = [];

    for (let i = startOffset - 1; i >= 0; i -= 1) {
      const day = prevMonthDays - i;
      const targetMonth = month === 0 ? 11 : month - 1;
      const targetYear = month === 0 ? year - 1 : year;
      cells.push({
        key: toDateKey(targetYear, targetMonth, day),
        day,
        inCurrentMonth: false,
        targetYear,
        targetMonth,
      });
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      cells.push({
        key: toDateKey(year, month, day),
        day,
        inCurrentMonth: true,
        targetYear: year,
        targetMonth: month,
      });
    }

    const trailingNeeded = (7 - (cells.length % 7)) % 7;
    for (let day = 1; day <= trailingNeeded; day += 1) {
      const targetMonth = month === 11 ? 0 : month + 1;
      const targetYear = month === 11 ? year + 1 : year;
      cells.push({
        key: toDateKey(targetYear, targetMonth, day),
        day,
        inCurrentMonth: false,
        targetYear,
        targetMonth,
      });
    }

    return cells;
  }, [viewMonth]);

  const handlePrevMonth = () => {
    const current = viewMonthOverride ?? defaultMonth;
    setViewMonthOverride(
      current.month === 0
        ? { year: current.year - 1, month: 11 }
        : { year: current.year, month: current.month - 1 }
    );
  };

  const handleNextMonth = () => {
    const current = viewMonthOverride ?? defaultMonth;
    setViewMonthOverride(
      current.month === 11
        ? { year: current.year + 1, month: 0 }
        : { year: current.year, month: current.month + 1 }
    );
  };

  const handleJumpToday = () => {
    setViewMonthOverride(null);
    setSelectedKeyOverride(null);
  };

  const selectedStudied = studyDateSet.has(selectedKey);
  const selectedExams = examsByDate.get(selectedKey) ?? [];
  const safeStreak = Math.max(0, Math.floor(streakCount));

  return (
    <section
      aria-label="Study activity and examination calendar"
      className="flex flex-col rounded-2xl border border-[#E6ECF5] bg-white p-5 shadow-[0_14px_34px_-20px_rgba(16,26,54,0.14)]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF3FF] text-[#2457D6]">
            <CalendarDays className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-[#101A36]">
              Study & Exam Calendar
            </h3>
            <p className="text-[11px] text-slate-500">
              {MONTH_NAMES[viewMonth.month]} {viewMonth.year}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-[#E6ECF5] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-semibold text-[#101A36]">
            <Flame
              className={cn(
                "h-3.5 w-3.5",
                safeStreak > 0 ? "text-amber-500" : "text-slate-400"
              )}
            />
            {safeStreak}d
          </span>
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Previous month"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#E6ECF5] bg-white text-slate-600 transition-colors hover:bg-[#F4F7FC] hover:text-[#101A36]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Next month"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#E6ECF5] bg-white text-slate-600 transition-colors hover:bg-[#F4F7FC] hover:text-[#101A36]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Mon-Sun Grid Header */}
      <div className="mt-4 grid grid-cols-7 gap-1 text-center">
        {WEEKDAY_LABELS.map((dayLabel) => (
          <div
            key={dayLabel}
            className="py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400"
          >
            {dayLabel}
          </div>
        ))}
      </div>

      {/* Day Grid */}
      <div className="mt-1 grid grid-cols-7 gap-1" role="grid">
        {calendarCells.map((cell) => {
          const isToday = cell.key === todayKey;
          const isSelected = cell.key === selectedKey;
          const hasStudy = studyDateSet.has(cell.key);
          const dayExams = examsByDate.get(cell.key) ?? [];
          const hasLiveExam = dayExams.some((e) => e.isLive);
          const hasExam = dayExams.length > 0;

          return (
            <button
              key={cell.key}
              type="button"
              onClick={() => {
                setSelectedKeyOverride(cell.key);
                if (!cell.inCurrentMonth) {
                  setViewMonthOverride({
                    year: cell.targetYear,
                    month: cell.targetMonth,
                  });
                }
              }}
              aria-label={`${formatSelectedHeading(cell.key)}${
                hasStudy ? ", studied" : ""
              }${hasExam ? `, ${dayExams.length} exam scheduled` : ""}`}
              aria-pressed={isSelected}
              className={cn(
                "relative flex h-10 flex-col items-center justify-center rounded-xl text-xs font-medium transition-all",
                cell.inCurrentMonth ? "text-[#101A36]" : "text-slate-300",
                !isSelected && "hover:bg-[#F2F6FA]",
                isToday &&
                  !isSelected &&
                  "bg-[#EEF3FF]/70 font-semibold text-[#2457D6] ring-2 ring-[#2457D6]/70 ring-inset",
                isSelected &&
                  "bg-[#101A36] font-semibold text-white shadow-sm"
              )}
            >
              <span>{cell.day}</span>
              {(hasStudy || hasExam) && (
                <span className="mt-0.5 flex items-center gap-0.5">
                  {hasStudy ? (
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        isSelected ? "bg-amber-400" : "bg-[#3B1DF7]"
                      )}
                    />
                  ) : null}
                  {hasExam ? (
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        hasLiveExam ? "bg-amber-500" : "bg-[#06D6E0]"
                      )}
                    />
                  ) : null}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF2F7] pt-3 text-[11px] text-slate-500">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#3B1DF7]" />
            Studied
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#06D6E0]" />
            Upcoming Exam
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            Live Exam
          </span>
        </div>
        <button
          type="button"
          onClick={handleJumpToday}
          className="font-semibold text-[#2457D6] hover:underline"
        >
          Today
        </button>
      </div>

      {/* Selected Day Summary */}
      <div className="mt-3 rounded-xl border border-[#E6ECF5] bg-[#F8FAFC] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[#101A36]">
            {formatSelectedHeading(selectedKey)}
          </p>
          {selectedStudied ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF3FF] px-2 py-0.5 text-[11px] font-semibold text-[#2457D6]">
              <CheckCircle2 className="h-3 w-3" />
              Active Study Day
            </span>
          ) : null}
        </div>

        {selectedExams.length === 0 && !selectedStudied ? (
          <p className="mt-1.5 text-xs text-slate-500">
            No study sessions or exams scheduled on this date.
          </p>
        ) : null}

        {selectedExams.length === 0 && selectedStudied ? (
          <p className="mt-1.5 text-xs text-slate-600">
            You logged completed learning activity on this date. No exams scheduled.
          </p>
        ) : null}

        {selectedExams.length > 0 ? (
          <ul className="mt-2 space-y-2">
            {selectedExams.map((exam, idx) => {
              const examTime = formatExamTime(exam.dateIso);
              return (
                <li
                  key={`${exam.token ?? exam.title}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#E6ECF5] bg-white px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {exam.isLive ? (
                        <Radio className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                      ) : (
                        <Clock className="h-3.5 w-3.5 shrink-0 text-[#06D6E0]" />
                      )}
                      <span className="truncate font-semibold text-[#101A36]">
                        {exam.title}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {formatExamTypeLabel(exam.examType)}
                      {examTime ? ` · ${examTime}` : ""}
                    </p>
                  </div>

                  {exam.token ? (
                    <Link
                      href={`/exams/${encodeURIComponent(exam.token)}`}
                      className="shrink-0 rounded-full bg-[#EEF3FF] px-2.5 py-1 text-[11px] font-semibold text-[#2457D6] hover:bg-[#DCE7FF]"
                    >
                      {exam.isLive ? "Enter" : "View"}
                    </Link>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
