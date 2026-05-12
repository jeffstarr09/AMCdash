"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { ChannelOverlap as CO } from "@/lib/types";
import { fmtCompact, fmtPct } from "@/lib/format";

export function ChannelOverlapChart({ data }: { data: CO }) {
  const total = data.dspOnly + data.sponsoredOnly + data.both;
  const slices = [
    { name: "DSP only", value: data.dspOnly, color: "#146EB4" },
    { name: "Both channels", value: data.both, color: "#FF6200" },
    { name: "Sponsored Ads only", value: data.sponsoredOnly, color: "#00A8E1" },
  ];

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="text-sm font-semibold text-white">DSP × Sponsored Ads Reach</h3>
          <div className="text-xs text-cobalt">Unique users reached by channel mix</div>
        </div>
      </div>
      <div className="p-3 h-[320px] grid grid-cols-2 items-center">
        <div className="h-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={slices}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={2}
                strokeWidth={0}
              >
                {slices.map((s) => (
                  <Cell key={s.name} fill={s.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ background: "#1B232E", border: "1px solid #2C3745", borderRadius: 8 }}
                formatter={(v) => fmtCompact(Number(v))}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="space-y-3 pr-4">
          {slices.map((s) => (
            <div key={s.name}>
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-offwhite">
                  <span className="w-2.5 h-2.5 rounded-sm" style={{ background: s.color }} />
                  {s.name}
                </span>
                <span className="text-cobalt-light tabular-nums">{fmtPct((s.value / total) * 100, 1)}</span>
              </div>
              <div className="text-[11px] text-cobalt tabular-nums mt-0.5">{fmtCompact(s.value)} users</div>
            </div>
          ))}
          <div className="pt-3 mt-3 border-t border-squid-600 text-[11px] text-cobalt-light">
            Cross-channel users convert at <span className="text-smile font-semibold">3.4×</span> the rate of
            single-channel users.
          </div>
        </div>
      </div>
    </div>
  );
}
