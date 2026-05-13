"use client";

import { TrendingUp } from "lucide-react";
import type { ExperianMatchback as EM } from "@/lib/types";
import { fmtCompact, fmtPct } from "@/lib/format";

export function ExperianMatchbackPanel({ data }: { data: EM }) {
  const max = Math.max(data.exposedConversionRate, data.unexposedConversionRate);

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="text-sm font-semibold text-white">Experian Vehicle Purchase Lift</h3>
          <div className="text-xs text-cobalt">
            Verified registrations · exposed vs unexposed control
          </div>
        </div>
        <span className="text-[10px] uppercase tracking-wider text-cobalt px-2 py-1 border border-squid-600 rounded">
          Paid feature
        </span>
      </div>
      <div className="p-5 space-y-5">
        <div className="flex items-baseline gap-3">
          <div className="font-display text-4xl font-semibold text-smile tabular-nums">
            +{data.liftPct.toFixed(1)}%
          </div>
          <div className="flex items-center gap-1 text-xs text-emerald-400">
            <TrendingUp className="w-3.5 h-3.5" />
            conversion lift
          </div>
        </div>
        <div className="space-y-3">
          <Row
            label="Exposed to ads"
            buyers={data.exposedBuyers}
            rate={data.exposedConversionRate}
            max={max}
            color="#FF6200"
          />
          <Row
            label="Unexposed control"
            buyers={data.unexposedBuyers}
            rate={data.unexposedConversionRate}
            max={max}
            color="#A3AAB5"
          />
        </div>
        <div className="text-[11px] text-cobalt-light border-t border-squid-600 pt-3">
          Source: <span className="text-offwhite">experian_vehicle_purchase</span> · registrations
          attributed within a 30-day exposure window.
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  buyers,
  rate,
  max,
  color,
}: {
  label: string;
  buyers: number;
  rate: number;
  max: number;
  color: string;
}) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-1.5">
        <span className="text-offwhite">{label}</span>
        <span className="text-cobalt-light tabular-nums">
          {fmtCompact(buyers)} buyers
          <span className="ml-2 text-offwhite font-semibold">{fmtPct(rate, 2)}</span>
        </span>
      </div>
      <div className="h-2.5 bg-squid-900 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full"
          style={{ width: `${(rate / max) * 100}%`, background: color }}
        />
      </div>
    </div>
  );
}
