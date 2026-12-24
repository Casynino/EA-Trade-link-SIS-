"use client"

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

/** Charts for the home pages. One fixed order of colours, so a service keeps its colour everywhere. */
export const SERIES = ["#d4af37", "#7f9bff", "#5fc9b0", "#c58bd8", "#9aa3bd"]
type Key = { key: string; label: string }

const tip = {
  contentStyle: { background: "#0b1126", border: "1px solid rgba(243,241,234,0.14)", borderRadius: 12, fontSize: 12, color: "#f3f1ea" },
  itemStyle: { color: "#f3f1ea" }, labelStyle: { color: "rgba(243,241,234,0.6)", marginBottom: 4 }, cursor: { stroke: "rgba(243,241,234,0.18)" },
}
const axis = { tick: { fill: "rgba(243,241,234,0.45)", fontSize: 11 }, axisLine: false, tickLine: false } as const
const compact = (n: number) => (n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${+(n / 1e3).toFixed(0)}k` : `${n}`)

function Legend({ keys }: { keys: Key[] }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] text-white/60">
      {keys.map((k, i) => <li key={k.key} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: SERIES[i % SERIES.length] }} />{k.label}</li>)}
    </ul>
  )
}
const Nothing = ({ children }: { children: React.ReactNode }) => <p className="flex h-[200px] items-center justify-center rounded-xl border border-dashed border-white/10 px-4 text-center text-[13px] text-white/45">{children}</p>

/** Day by day, one soft area for each service, stacked. */
export function TrendChart({ data, keys, empty }: { data: Record<string, string | number>[]; keys: Key[]; empty: string }) {
  if (!data.some((d) => keys.some((k) => Number(d[k.key]) > 0))) return <Nothing>{empty}</Nothing>
  return (
    <div>
      <div className="h-[220px] sm:h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 6, right: 4, left: -22, bottom: 0 }}>
            <defs>{keys.map((k, i) => <linearGradient key={k.key} id={`area-${k.key}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={SERIES[i]} stopOpacity={0.42} /><stop offset="100%" stopColor={SERIES[i]} stopOpacity={0.03} /></linearGradient>)}</defs>
            <CartesianGrid stroke="rgba(243,241,234,0.08)" strokeDasharray="3 4" />
            <XAxis dataKey="day" {...axis} interval="preserveStartEnd" minTickGap={28} />
            <YAxis {...axis} allowDecimals={false} width={48} />
            <Tooltip {...tip} />
            {keys.map((k, i) => <Area key={k.key} type="monotone" dataKey={k.key} name={k.label} stackId="a" stroke={SERIES[i]} strokeWidth={2} fill={`url(#area-${k.key})`} />)}
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <Legend keys={keys} />
    </div>
  )
}

/** Month by month, stacked bars. */
export function MonthBars({ data, keys, empty }: { data: Record<string, string | number>[]; keys: Key[]; empty: string }) {
  if (!data.some((d) => keys.some((k) => Number(d[k.key]) > 0))) return <Nothing>{empty}</Nothing>
  return (
    <div>
      <div className="h-[220px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 6, right: 4, left: -8, bottom: 0 }} barCategoryGap="28%">
            <CartesianGrid stroke="rgba(243,241,234,0.08)" strokeDasharray="3 4" />
            <XAxis dataKey="month" {...axis} />
            <YAxis {...axis} tickFormatter={compact} width={48} />
            <Tooltip {...tip} cursor={{ fill: "rgba(243,241,234,0.05)" }} formatter={(v: number) => "TZS " + Math.round(v).toLocaleString("en-US")} />
            {keys.map((k, i) => <Bar key={k.key} dataKey={k.key} name={k.label} stackId="a" fill={SERIES[i]} radius={i === keys.length - 1 ? [5, 5, 0, 0] : 0} />)}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <Legend keys={keys} />
    </div>
  )
}

/** How a total is shared: a ring with the total in the middle and the shares listed beside it. */
export function Donut({ data, label, empty }: { data: { name: string; value: number }[]; label: string; empty: string }) {
  const total = data.reduce((s, d) => s + d.value, 0)
  if (!total) return <Nothing>{empty}</Nothing>
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative h-[170px] w-[170px] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={56} outerRadius={80} paddingAngle={2} stroke="none">
              {data.map((d, i) => <Cell key={d.name} fill={SERIES[i % SERIES.length]} />)}
            </Pie>
            <Tooltip {...tip} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="dash-num text-[24px] leading-none text-white">{total.toLocaleString("en-US")}</span>
          <span className="mt-1 text-[11px] text-white/45">{label}</span>
        </div>
      </div>
      <ul className="w-full min-w-0 flex-1 space-y-2 text-[13px]">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center gap-2">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: SERIES[i % SERIES.length] }} />
            <span className="min-w-0 flex-1 truncate text-white/70">{d.name}</span>
            <span className="dash-num text-white">{d.value.toLocaleString("en-US")}</span>
            <span className="w-9 text-right text-[12px] text-white/40">{Math.round((d.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
