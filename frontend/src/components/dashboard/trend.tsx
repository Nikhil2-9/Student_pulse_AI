"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Point = { date: string; score: number };

function Tip({ active, payload, label }: { active?: boolean; payload?: { value: number }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-popover px-2.5 py-1.5 text-xs shadow-lg">
      <div className="text-muted-foreground">{label}</div>
      <div className="font-semibold tabular-nums">{payload[0].value.toFixed(1)} / 100</div>
    </div>
  );
}

export function Trend({ data }: { data: Point[] }) {
  return (
    <div className="h-[170px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
          <defs>
            <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--sp-pink)" stopOpacity={0.35} />
              <stop offset="60%" stopColor="var(--sp-violet)" stopOpacity={0.12} />
              <stop offset="100%" stopColor="var(--sp-violet)" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="trendStroke" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="var(--sp-cyan)" />
              <stop offset="55%" stopColor="var(--sp-violet)" />
              <stop offset="100%" stopColor="var(--sp-pink)" />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.6} />
          <XAxis dataKey="date" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
          <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
          <Tooltip content={<Tip />} cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3" }} />
          <Area
            type="monotone" dataKey="score" stroke="url(#trendStroke)" strokeWidth={3} fill="url(#trendFill)"
            dot={{ r: 3.5, fill: "var(--sp-pink)", stroke: "var(--card)", strokeWidth: 2 }}
            activeDot={{ r: 5, stroke: "var(--card)", strokeWidth: 2 }} isAnimationActive
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
