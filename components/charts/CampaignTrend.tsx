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
import { fmtCompact, fmtDate, fmtUsdCompact } from "@/lib/format";

type Datum = { date: string; impressions: number; spend: number; sales: number };

export function CampaignTrend({ data }: { data: Datum[] }) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="text-sm font-semibold text-white">Daily Performance</h3>
          <div className="text-xs text-cobalt">Spend, impressions, and AMC-attributed sales</div>
        </div>
      </div>
      <div className="p-3 h-[340px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 10, right: 20, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="#2C3745" vertical={false} />
            <XAxis dataKey="date" tickFormatter={fmtDate} stroke="#A3AAB5" fontSize={11} tickLine={false} axisLine={false} />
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
              formatter={(v, name) => {
                const n = Number(v);
                if (name === "Spend") return [fmtUsdCompact(n), String(name)];
                return [fmtCompact(n), String(name)];
              }}
              contentStyle={{ background: "#1B232E", border: "1px solid #2C3745", borderRadius: 8 }}
            />
            <Bar yAxisId="left" dataKey="impressions" name="Impressions" fill="#146EB4" radius={[3, 3, 0, 0]} />
            <Line yAxisId="right" type="monotone" dataKey="spend" name="Spend" stroke="#FF6200" strokeWidth={2} dot={false} />
            <Line yAxisId="left" type="monotone" dataKey="sales" name="Sales" stroke="#00A8E1" strokeWidth={2} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
