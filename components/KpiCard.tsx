"use client";

import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import clsx from "clsx";

type Props = {
  label: string;
  value: string;
  sublabel?: string;
  delta?: number;
  goodDirection?: "up" | "down";
};

export function KpiCard({ label, value, sublabel, delta, goodDirection = "up" }: Props) {
  const hasDelta = typeof delta === "number" && Number.isFinite(delta);
  const isUp = (delta ?? 0) >= 0;
  const isGood = goodDirection === "up" ? isUp : !isUp;

  return (
    <div className="card p-5">
      <div className="text-[11px] uppercase tracking-wider text-cobalt">{label}</div>
      <div className="mt-2 flex items-baseline gap-2">
        <div className="font-display text-2xl font-semibold text-white tabular-nums">{value}</div>
        {hasDelta && (
          <div
            className={clsx(
              "flex items-center text-xs font-medium",
              // Emerald/rose at these shades hit >4.5:1 on Squid Ink
              isGood ? "text-emerald-400" : "text-rose-400",
            )}
          >
            {isUp ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
            {Math.abs(delta!).toFixed(1)}%
          </div>
        )}
      </div>
      {sublabel && <div className="mt-1 text-xs text-cobalt-light">{sublabel}</div>}
    </div>
  );
}
