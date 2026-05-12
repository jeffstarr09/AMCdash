"use client";

import { fmtCompact, fmtPct } from "@/lib/format";

type Props = {
  impressions: number;
  vdps: number;
  leads: number;
  testDrives: number;
  sales: number;
};

export function Funnel({ impressions, vdps, leads, testDrives, sales }: Props) {
  const steps = [
    { label: "Ad Impressions", value: impressions, color: "#146EB4" },
    { label: "Vehicle Detail Pages", value: vdps, color: "#00A8E1" },
    { label: "Leads / Inquiries", value: leads, color: "#7A5195" },
    { label: "Test Drives Scheduled", value: testDrives, color: "#E47911" },
    { label: "Vehicles Sold", value: sales, color: "#FF6200" },
  ];
  const max = steps[0].value;

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="text-sm font-semibold text-white">Path-to-Purchase Funnel</h3>
          <div className="text-xs text-cobalt">AMC-attributed conversion from impression to vehicle sale</div>
        </div>
      </div>
      <div className="p-5 space-y-3">
        {steps.map((s, i) => {
          const width = max ? (s.value / max) * 100 : 0;
          const prev = i > 0 ? steps[i - 1].value : null;
          const stepRate = prev ? (s.value / prev) * 100 : null;
          return (
            <div key={s.label}>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-offwhite">{s.label}</span>
                <span className="text-cobalt-light tabular-nums">
                  {fmtCompact(s.value)}
                  {stepRate !== null && (
                    <span className="ml-2 text-cobalt">→ {fmtPct(stepRate, 1)}</span>
                  )}
                </span>
              </div>
              <div className="h-7 bg-squid-900 rounded overflow-hidden">
                <div
                  className="h-full rounded transition-all"
                  style={{ width: `${width}%`, background: s.color }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
