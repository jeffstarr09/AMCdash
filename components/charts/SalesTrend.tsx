"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DailyMetrics } from "@/lib/types";
import { fmtCompact, fmtDate, fmtUsdCompact } from "@/lib/format";

export function SalesTrend({ data }: { data: DailyMetrics[] }) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="text-sm font-semibold text-white">Attributed Sales & Revenue</h3>
          <div className="text-xs text-cobalt">Daily AMC-attributed vehicle sales vs. revenue</div>
        </div>
      </div>
      <div className="p-3 h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 20, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FF6200" stopOpacity={0.45} />
                <stop offset="100%" stopColor="#FF6200" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#2C3745" vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={fmtDate}
              stroke="#A3AAB5"
              fontSize={11}
              tickLine={false}
              axisLine={false}
            />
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
              tickFormatter={fmtUsdCompact}
            />
            <Tooltip
              labelFormatter={(label) => fmtDate(String(label))}
              formatter={(value, name) => {
                const v = Number(value);
                if (name === "Revenue") return [fmtUsdCompact(v), String(name)];
                return [fmtCompact(v), String(name)];
              }}
              contentStyle={{ background: "#1B232E", border: "1px solid #2C3745", borderRadius: 8 }}
            />
            <Legend wrapperStyle={{ fontSize: 12, color: "#F5F3EF" }} />
            <Area
              yAxisId="right"
              type="monotone"
              dataKey="revenue"
              name="Revenue"
              stroke="#FF6200"
              strokeWidth={2}
              fill="url(#revFill)"
            />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="sales"
              name="Sales (units)"
              stroke="#00A8E1"
              strokeWidth={2}
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
