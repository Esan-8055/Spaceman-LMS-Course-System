"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface TrendPoint {
  label: string;
  percentage: number;
}

interface UnitAccuracyPoint {
  unit: string;
  accuracy: number;
}

interface OutcomeCounts {
  correct: number;
  incorrect: number;
  unanswered: number;
}

const CLAY_TOOLTIP_STYLE = {
  backgroundColor: "rgba(255, 255, 255, 0.96)",
  border: "1px solid #DCE5F0",
  borderRadius: "16px",
  color: "#0F172A",
  boxShadow:
    "0 14px 30px -12px rgba(15, 23, 42, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.98)",
  fontSize: "12px",
} as const;

export function AnalyticsCharts({
  trend,
  unitAccuracy,
  outcomes,
}: {
  trend: TrendPoint[];
  unitAccuracy: UnitAccuracyPoint[];
  outcomes: OutcomeCounts;
}) {
  const pieData = [
    { name: "Correct", value: outcomes.correct, color: "#059669" },
    { name: "Incorrect", value: outcomes.incorrect, color: "#DC2626" },
    { name: "Unanswered", value: outcomes.unanswered, color: "#94A3B8" },
  ].filter((d) => d.value > 0);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <Card className="lg:col-span-7">
        <CardHeader>
          <CardTitle className="text-base">Progress Over Time (%)</CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          {trend.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-slate-500">
              Attempt exams to see your score trend.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E3EAF2" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748B" }} />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: "#64748B" }}
                  unit="%"
                />
                <Tooltip contentStyle={CLAY_TOOLTIP_STYLE} />
                <Line
                  type="monotone"
                  dataKey="percentage"
                  stroke="#2457D6"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#2457D6" }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card className="lg:col-span-5">
        <CardHeader>
          <CardTitle className="text-base">Overall Answer Distribution</CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          {pieData.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-slate-500">
              No answers recorded yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={CLAY_TOOLTIP_STYLE} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card className="lg:col-span-12">
        <CardHeader>
          <CardTitle className="text-base">Unit-Wise Accuracy (%)</CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          {unitAccuracy.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-slate-500">
              Unit-wise accuracy populates automatically after graded exams.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={unitAccuracy}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E3EAF2" />
                <XAxis dataKey="unit" tick={{ fontSize: 11, fill: "#64748B" }} />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: "#64748B" }}
                  unit="%"
                />
                <Tooltip contentStyle={CLAY_TOOLTIP_STYLE} />
                <Bar dataKey="accuracy" fill="#0F172A" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

