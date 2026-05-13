"use client";

import type { YourGarageTier } from "@/lib/types";
import { fmtCompact, fmtPct } from "@/lib/format";

const TIER_COLORS: Record<YourGarageTier["tier"], string> = {
  High: "#FF6200",
  Medium: "#E47911",
  Low: "#146EB4",
};

export function YourGarageIntentPanel({ data }: { data: YourGarageTier[] }) {
  const totalInMarket = data.reduce((s, t) => s + t.inMarketUsers, 0);
  const totalExposed = data.reduce((s, t) => s + t.exposedUsers, 0);
  const overallExposure = totalInMarket ? (totalExposed / totalInMarket) * 100 : 0;

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="text-sm font-semibold text-white">Your Garage Intent Coverage</h3>
          <div className="text-xs text-cobalt">
            On-Amazon in-market shoppers reached by intent tier
          </div>
        </div>
        <span className="text-[10px] uppercase tracking-wider text-cobalt px-2 py-1 border border-squid-600 rounded">
          Paid feature
        </span>
      </div>
      <div className="p-5 space-y-4">
        <div className="flex items-baseline gap-2">
          <div className="font-display text-3xl font-semibold text-white tabular-nums">
            {fmtPct(overallExposure, 1)}
          </div>
          <div className="text-xs text-cobalt">
            of <span className="text-offwhite">{fmtCompact(totalInMarket)}</span> in-market shoppers reached
          </div>
        </div>
        <div className="space-y-3">
          {data.map((tier) => (
            <div key={tier.tier}>
              <div className="flex justify-between items-center text-xs mb-1.5">
                <span className="flex items-center gap-2">
                  <span
                    className="w-2 h-2 rounded-sm"
                    style={{ background: TIER_COLORS[tier.tier] }}
                  />
                  <span className="text-offwhite font-medium">{tier.tier} intent</span>
                  <span className="text-cobalt tabular-nums">
                    · {fmtCompact(tier.inMarketUsers)} users
                  </span>
                </span>
                <span className="text-offwhite font-semibold tabular-nums">
                  {fmtPct(tier.exposureRate, 1)}
                </span>
              </div>
              <div className="h-2.5 bg-squid-900 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${tier.exposureRate}%`,
                    background: TIER_COLORS[tier.tier],
                  }}
                />
              </div>
            </div>
          ))}
        </div>
        <div className="text-[11px] text-cobalt-light border-t border-squid-600 pt-3">
          Source: <span className="text-offwhite">amazon_your_garage</span> · intent tier from peak
          shopper score over the reporting window.
        </div>
      </div>
    </div>
  );
}
