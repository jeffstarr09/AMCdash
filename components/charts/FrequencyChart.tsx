"use client";

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { FrequencyBucket } from "@/lib/types";
import { fmtCompact, fmtPct } from "@/lib/format";

export function FrequencyChart({ data }: { data: FrequencyBucket[] }) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="text-sm font-semibold text-white">Ad Frequency vs. Conversion</h3>
          <div className="text-xs text-cobalt">Distribution of exposed users by frequency, with conversion lift</div>
        </div>
      </div>
      <div className="p-3 h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 10, right: 20, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="#2C3745" vertical={false} />
            <XAxis dataKey="range" stroke="#A3AAB5" fontSize={11} tickLine={false} axisLine={false} />
            <YAxis
              yAxisId="left"
              stroke="#A3AAB5"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              tickFormatter={fmtCompact}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              stroke="#A3AAB5"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v: number) => `${v}%`}
            />
            <Tooltip
              contentStyle={{ background: "#1B232E", border: "1px solid #2C3745", borderRadius: 8 }}
              formatter={(v, name) => {
                const num = Number(v);
                if (name === "Conversion Rate") return [fmtPct(num, 2), String(name)];
                return [fmtCompact(num), String(name)];
              }}
            />
            <Bar yAxisId="left" dataKey="users" name="Users Reached" fill="#146EB4" radius={[4, 4, 0, 0]} />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="conversionRate"
              name="Conversion Rate"
              stroke="#FF6200"
              strokeWidth={2}
              dot={{ r: 3, fill: "#FF6200" }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
