"use client";

import { useId, useMemo, useState, useSyncExternalStore } from "react";
import { Activity, BarChart3 } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";

export interface DailyActivityPoint {
  dateKey: string;
  label: string;
  studyMinutes: number;
  lessonsCompleted: number;
}

export interface WeeklyStatusPoint {
  label: string;
  minutes: number;
  isHighlight?: boolean;
}

const emptySubscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

function useIsClient(): boolean {
  return useSyncExternalStore(emptySubscribe, getClientSnapshot, getServerSnapshot);
}

function formatMinutesCompact(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  if (safe < 60) return `${safe}m`;
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

interface DailyTooltipPayloadItem {
  dataKey?: string;
  value?: number;
  payload?: DailyActivityPoint;
}

function DailyActivityTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: DailyTooltipPayloadItem[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="rounded-xl border border-[#E6ECF5] bg-white/95 px-3 py-2 text-xs shadow-[0_12px_28px_-12px_rgba(16,26,54,0.18)] backdrop-blur-xs">
      <p className="font-semibold text-[#101A36]">{point.label}</p>
      <div className="mt-1 space-y-0.5 text-slate-600">
        <p className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#3B1DF7]" />
            Study Time
          </span>
          <span className="font-semibold text-[#101A36]">
            {point.studyMinutes} min
          </span>
        </p>
        <p className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#06D6E0]" />
            Lessons
          </span>
          <span className="font-semibold text-[#101A36]">
            {point.lessonsCompleted}
          </span>
        </p>
      </div>
    </div>
  );
}

interface WeeklyTooltipPayloadItem {
  payload?: WeeklyStatusPoint;
}

function WeeklyStatusTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: WeeklyTooltipPayloadItem[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const bar = payload[0]?.payload;
  if (!bar) return null;

  return (
    <div className="rounded-xl border border-[#E6ECF5] bg-white/95 px-3 py-2 text-xs shadow-[0_12px_28px_-12px_rgba(16,26,54,0.18)] backdrop-blur-xs">
      <p className="font-semibold text-[#101A36]">{bar.label}</p>
      <p className="mt-0.5 text-slate-600">
        Studied:{" "}
        <span className="font-semibold text-[#2457D6]">
          {formatMinutesCompact(bar.minutes)}
        </span>
      </p>
    </div>
  );
}

/**
 * Minimal "Daily Learning Activity" dual-spline curve chart with 7D/14D toggle.
 */
export function DailyLearningActivityChart({
  points,
}: {
  points: DailyActivityPoint[];
}) {
  const uid = useId().replace(/:/g, "");
  const [range, setRange] = useState<"7D" | "14D">("7D");
  const mounted = useIsClient();

  const visiblePoints = useMemo(() => {
    const count = range === "7D" ? 7 : 14;
    return points.slice(-count);
  }, [points, range]);

  const hasActivity = useMemo(
    () =>
      visiblePoints.some(
        (p) => p.studyMinutes > 0 || p.lessonsCompleted > 0
      ),
    [visiblePoints]
  );

  const indigoGradId = `sa-daily-indigo-${uid}`;
  const cyanGradId = `sa-daily-cyan-${uid}`;

  return (
    <section
      aria-label="Daily learning activity chart"
      className="flex flex-col rounded-2xl border border-[#E6ECF5] bg-white p-5 shadow-[0_14px_34px_-20px_rgba(16,26,54,0.14)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[#101A36]">
            Daily Learning Activity
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Study minutes and lessons completed
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-3 text-[11px] font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#3B1DF7]" />
              Minutes
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#06D6E0]" />
              Lessons
            </span>
          </div>

          <div
            role="group"
            aria-label="Activity range"
            className="inline-flex rounded-full border border-[#E6ECF5] bg-[#F4F7FC] p-0.5 text-xs"
          >
            {(["7D", "14D"] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setRange(option)}
                aria-pressed={range === option}
                className={cn(
                  "rounded-full px-3 py-1 text-[11px] font-semibold transition-all",
                  range === option
                    ? "bg-white text-[#101A36] shadow-xs"
                    : "text-slate-500 hover:text-[#101A36]"
                )}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 h-60 w-full">
        {!hasActivity ? (
          <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-[#E6ECF5] bg-[#F8FAFC] px-4 text-center">
            <Activity className="h-6 w-6 text-slate-400" />
            <p className="mt-2 text-xs font-semibold text-[#101A36]">
              No activity recorded in the last {range === "7D" ? "7" : "14"} days
            </p>
            <p className="mt-0.5 max-w-xs text-[11px] text-slate-500">
              Complete a lesson or submit a test to plot your daily study curve.
            </p>
          </div>
        ) : !mounted ? (
          <div className="h-full w-full rounded-xl bg-[#F8FAFC]" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={visiblePoints}
              margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
            >
              <defs>
                <linearGradient id={indigoGradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3B1DF7" stopOpacity={0.18} />
                  <stop offset="95%" stopColor="#3B1DF7" stopOpacity={0} />
                </linearGradient>
                <linearGradient id={cyanGradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06D6E0" stopOpacity={0.16} />
                  <stop offset="95%" stopColor="#06D6E0" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={true}
                horizontal={false}
                stroke="#EEF2F7"
              />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "#64748B" }}
                dy={6}
              />
              <YAxis
                yAxisId="left"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "#64748B" }}
                allowDecimals={false}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                hide
                allowDecimals={false}
              />
              <Tooltip content={<DailyActivityTooltip />} />
              <Area
                yAxisId="left"
                type="monotone"
                dataKey="studyMinutes"
                stroke="#3B1DF7"
                strokeWidth={2.5}
                fill={`url(#${indigoGradId})`}
                activeDot={{ r: 4.5, fill: "#3B1DF7", stroke: "#FFFFFF", strokeWidth: 2 }}
              />
              <Area
                yAxisId="right"
                type="monotone"
                dataKey="lessonsCompleted"
                stroke="#06D6E0"
                strokeWidth={2.25}
                fill={`url(#${cyanGradId})`}
                activeDot={{ r: 4.5, fill: "#06D6E0", stroke: "#FFFFFF", strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}

/**
 * Minimal "Weekly Status" capsule bar chart with computed Min & Max footer.
 */
export function WeeklyStatusChart({ bars }: { bars: WeeklyStatusPoint[] }) {
  const mounted = useIsClient();

  const stats = useMemo(() => {
    if (bars.length === 0) {
      return { min: 0, max: 0, total: 0, hasData: false };
    }
    const values = bars.map((b) => Math.max(0, b.minutes));
    const total = values.reduce((acc, v) => acc + v, 0);
    return {
      min: Math.min(...values),
      max: Math.max(...values),
      total,
      hasData: total > 0,
    };
  }, [bars]);

  return (
    <section
      aria-label="Weekly study status chart"
      className="flex flex-col rounded-2xl border border-[#E6ECF5] bg-white p-5 shadow-[0_14px_34px_-20px_rgba(16,26,54,0.14)]"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[#101A36]">
            Weekly Status
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Daily study distribution
          </p>
        </div>
        <span className="rounded-full border border-[#E6ECF5] bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#101A36]">
          {formatMinutesCompact(stats.total)} total
        </span>
      </div>

      <div className="mt-4 h-48 w-full">
        {!stats.hasData ? (
          <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-[#E6ECF5] bg-[#F8FAFC] px-4 text-center">
            <BarChart3 className="h-6 w-6 text-slate-400" />
            <p className="mt-2 text-xs font-semibold text-[#101A36]">
              No weekly study minutes yet
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Your 7-day breakdown appears automatically as you learn.
            </p>
          </div>
        ) : !mounted ? (
          <div className="h-full w-full rounded-xl bg-[#F8FAFC]" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={bars}
              margin={{ top: 8, right: 4, left: 4, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#EEF2F7"
              />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "#64748B" }}
                dy={4}
              />
              <YAxis hide />
              <Tooltip
                cursor={{ fill: "#F4F7FC", radius: 8 }}
                content={<WeeklyStatusTooltip />}
              />
              <Bar dataKey="minutes" radius={[12, 12, 12, 12]} maxBarSize={22}>
                {bars.map((entry, idx) => (
                  <Cell
                    key={`${entry.label}-${idx}`}
                    fill={
                      entry.isHighlight
                        ? "#3B1DF7"
                        : idx % 2 === 0
                          ? "#06D6E0"
                          : "#2457D6"
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Min & Max Summary Footer */}
      <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#EEF2F7] pt-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#06D6E0]" />
          <span className="text-xs text-slate-500">Min</span>
          <span className="text-xs font-bold text-[#101A36]">
            {formatMinutesCompact(stats.min)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#3B1DF7]" />
          <span className="text-xs text-slate-500">Max</span>
          <span className="text-xs font-bold text-[#101A36]">
            {formatMinutesCompact(stats.max)}
          </span>
        </div>
      </div>
    </section>
  );
}
