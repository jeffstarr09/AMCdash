"use client";

import { Car } from "lucide-react";
import type { Agency } from "@/lib/types";

type Props = {
  agencies: Agency[];
  agencyId: string;
  advertiserId: string;
  rangeDays: number;
  onAgencyChange: (id: string) => void;
  onAdvertiserChange: (id: string) => void;
  onRangeChange: (days: number) => void;
};

export function Header({
  agencies,
  agencyId,
  advertiserId,
  rangeDays,
  onAgencyChange,
  onAdvertiserChange,
  onRangeChange,
}: Props) {
  const agency = agencies.find((a) => a.id === agencyId) ?? agencies[0];

  return (
    <header className="sticky top-0 z-20 bg-squid-900/85 backdrop-blur border-b border-squid-600">
      <div className="max-w-[1400px] mx-auto px-6 py-4 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-3 mr-4">
          <div className="w-9 h-9 rounded-lg bg-smile flex items-center justify-center">
            <Car className="w-5 h-5 text-squid" />
          </div>
          <div>
            <div className="font-display text-base font-semibold text-white leading-tight">AMC Dashboard</div>
            <div className="text-xs text-cobalt leading-tight">Automotive Intelligence</div>
          </div>
        </div>

        <Select
          label="Agency"
          value={agencyId}
          onChange={onAgencyChange}
          options={agencies.map((a) => ({ value: a.id, label: a.name }))}
        />
        <Select
          label="Advertiser"
          value={advertiserId}
          onChange={onAdvertiserChange}
          options={agency.advertisers.map((a) => ({ value: a.id, label: `${a.name} (${a.brand})` }))}
        />

        <div className="ml-auto flex gap-1 p-1 bg-squid-800 border border-squid-600 rounded-lg">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              onClick={() => onRangeChange(d)}
              className={`px-3 py-1.5 text-xs rounded-md transition ${
                rangeDays === d
                  ? "bg-smile text-squid font-semibold"
                  : "text-cobalt hover:text-offwhite"
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[10px] uppercase tracking-wider text-cobalt">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-squid-800 border border-squid-600 rounded-lg px-3 py-1.5 text-sm text-offwhite focus:outline-none focus:border-smile min-w-[230px]"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-squid-800">
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
