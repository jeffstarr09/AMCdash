"use client";

import type { RegionPerformance } from "@/lib/types";
import { fmtInt } from "@/lib/format";

export function RegionTable({ data }: { data: RegionPerformance[] }) {
  const max = Math.max(...data.map((d) => d.sales));
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="text-sm font-semibold text-white">Top Markets</h3>
          <div className="text-xs text-cobalt">Dealer locator clicks & attributed sales by state</div>
        </div>
      </div>
      <div className="overflow-y-auto max-h-[320px]">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-squid-800 text-cobalt text-[10px] uppercase tracking-wider">
            <tr>
              <th className="text-left px-5 py-2 font-medium">State</th>
              <th className="text-right px-5 py-2 font-medium">Dealer Clicks</th>
              <th className="text-right px-5 py-2 font-medium">Sales</th>
              <th className="text-left px-5 py-2 font-medium w-1/4">Share</th>
            </tr>
          </thead>
          <tbody>
            {data.map((r) => (
              <tr key={r.state} className="border-t border-squid-700 hover:bg-squid-700/40">
                <td className="px-5 py-2 text-offwhite font-medium">{r.state}</td>
                <td className="px-5 py-2 text-right text-cobalt-light tabular-nums">{fmtInt(r.dealerClicks)}</td>
                <td className="px-5 py-2 text-right text-offwhite tabular-nums">{fmtInt(r.sales)}</td>
                <td className="px-5 py-2">
                  <div className="h-1.5 bg-squid-900 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-smile rounded-full"
                      style={{ width: `${(r.sales / max) * 100}%` }}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
