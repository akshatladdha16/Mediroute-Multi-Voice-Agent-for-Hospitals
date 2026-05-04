"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Cell,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const DEPT_COLORS: Record<string, string> = {
  RECEPTION: "#6366f1",
  CARDIOLOGY: "#ef4444",
  NEPHROLOGY: "#3b82f6",
  "GENERAL PHYSICIAN": "#22c55e",
  HEPATOLOGY: "#f59e0b",
  FINANCE: "#8b5cf6",
};

interface Props {
  callsPerDept: { department: string; count: number }[];
  hourlyDistribution: { hour: string; calls: number }[];
  weeklyTrend: { day: string; calls: number }[];
}

export function AnalyticsCharts({ callsPerDept, hourlyDistribution, weeklyTrend }: Props) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* Calls per department */}
      <Card>
        <CardHeader>
          <CardTitle>Calls by Department</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={callsPerDept} margin={{ left: -10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis
                dataKey="department"
                tick={{ fontSize: 11, fill: "#6b7280" }}
                tickLine={false}
              />
              <YAxis tick={{ fontSize: 11, fill: "#6b7280" }} tickLine={false} />
              <Tooltip
                contentStyle={{
                  borderRadius: 8,
                  border: "1px solid #e5e7eb",
                  fontSize: 12,
                }}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {callsPerDept.map((entry, i) => (
                  <Cell
                    key={i}
                    fill={DEPT_COLORS[entry.department.toUpperCase()] ?? "#6366f1"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Weekly trend */}
      <Card>
        <CardHeader>
          <CardTitle>Weekly Call Volume</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={weeklyTrend} margin={{ left: -10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis
                dataKey="day"
                tick={{ fontSize: 11, fill: "#6b7280" }}
                tickLine={false}
              />
              <YAxis tick={{ fontSize: 11, fill: "#6b7280" }} tickLine={false} />
              <Tooltip
                contentStyle={{
                  borderRadius: 8,
                  border: "1px solid #e5e7eb",
                  fontSize: 12,
                }}
              />
              <Line
                type="monotone"
                dataKey="calls"
                stroke="#6366f1"
                strokeWidth={2.5}
                dot={{ fill: "#6366f1", r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Hourly distribution heatmap */}
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Peak Call Hours (24h Distribution)</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={hourlyDistribution} margin={{ left: -10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis
                dataKey="hour"
                tick={{ fontSize: 10, fill: "#6b7280" }}
                tickLine={false}
                interval={1}
              />
              <YAxis tick={{ fontSize: 11, fill: "#6b7280" }} tickLine={false} />
              <Tooltip
                contentStyle={{
                  borderRadius: 8,
                  border: "1px solid #e5e7eb",
                  fontSize: 12,
                }}
              />
              <Bar dataKey="calls" fill="#6366f1" radius={[3, 3, 0, 0]} opacity={0.85} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
