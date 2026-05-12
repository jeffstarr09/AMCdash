"use client";

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ModelPerformance as ModelPerf } from "@/lib/types";
import { fmtCompact, fmtUsdCompact } from "@/lib/format";

const SEGMENT_COLORS: Record<ModelPerf["segment"], string> = {
  Sedan: "#00A8E1",
  SUV: "#146EB4",
  Truck: "#E47911",
  EV: "#3FA34D",
};

export function ModelPerformanceChart({ data }: { data: ModelPerf[] }) {
  const sorted = [...data].sort((a, b) => b.sales - a.sales);
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="text-sm font-semibold text-white">Sales by Model</h3>
          <div className="text-xs text-cobalt">Attributed units & revenue by vehicle</div>
        </div>
        <div className="flex gap-3 text-[10px] text-cobalt">
          {Object.entries(SEGMENT_COLORS).map(([seg, color]) => (
            <span key={seg} className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-sm" style={{ background: color }} />
              {seg}
            </span>
          ))}
        </div>
      </div>
      <div className="p-3 h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={sorted} margin={{ top: 10, right: 20, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="#2C3745" vertical={false} />
            <XAxis dataKey="model" stroke="#A3AAB5" fontSize={11} tickLine={false} axisLine={false} />
            <YAxis stroke="#A3AAB5" fontSize={11} tickLine={false} axisLine={false} tickFormatter={fmtCompact} />
            <Tooltip
              contentStyle={{ background: "#1B232E", border: "1px solid #2C3745", borderRadius: 8 }}
              formatter={(v, name) => {
                const num = Number(v);
                if (name === "Revenue") return [fmtUsdCompact(num), String(name)];
                return [fmtCompact(num), String(name)];
              }}
            />
            <Bar dataKey="sales" name="Sales" radius={[4, 4, 0, 0]}>
              {sorted.map((d) => (
                <Cell key={d.model} fill={SEGMENT_COLORS[d.segment]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
