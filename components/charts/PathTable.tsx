"use client";

import type { PathToPurchase } from "@/lib/types";
import { fmtInt, fmtPct } from "@/lib/format";

export function PathTable({ data }: { data: PathToPurchase[] }) {
  const max = Math.max(...data.map((p) => p.users));
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="text-sm font-semibold text-white">Top Converting Paths</h3>
          <div className="text-xs text-cobalt">Touchpoint sequences before vehicle purchase</div>
        </div>
      </div>
      <div className="p-5 space-y-3">
        {data.slice(0, 6).map((p) => (
          <div key={p.path}>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-offwhite truncate pr-3">{p.path}</span>
              <span className="text-cobalt-light tabular-nums flex-shrink-0">
                {fmtInt(p.users)} users
                <span className="ml-2 text-smile font-semibold">{fmtPct(p.conversionRate, 2)}</span>
              </span>
            </div>
            <div className="h-2 bg-squid-900 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-ocean to-smile rounded-full"
                style={{ width: `${(p.users / max) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
