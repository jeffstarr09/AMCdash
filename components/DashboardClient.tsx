"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { KpiCard } from "@/components/KpiCard";
import { SalesTrend } from "@/components/charts/SalesTrend";
import { Funnel } from "@/components/charts/Funnel";
import { ModelPerformanceChart } from "@/components/charts/ModelPerformance";
import { RegionTable } from "@/components/charts/RegionTable";
import { FrequencyChart } from "@/components/charts/FrequencyChart";
import { ChannelOverlapChart } from "@/components/charts/ChannelOverlap";
import { PathTable } from "@/components/charts/PathTable";
import { ExperianMatchbackPanel } from "@/components/charts/ExperianMatchback";
import { YourGarageIntentPanel } from "@/components/charts/YourGarageIntent";
import type { Agency, AmcSnapshot } from "@/lib/types";
import { fmtCompact, fmtPct, fmtUsd, fmtUsdCompact } from "@/lib/format";

type Props = {
  session: { name: string; agencyId: string; role: "agency" | "admin" };
  agencies: Agency[];
  initialAgencyId: string;
  initialAdvertiserId: string;
};

export function DashboardClient({ session, agencies, initialAgencyId, initialAdvertiserId }: Props) {
  const [agencyId, setAgencyId] = useState(initialAgencyId);
  const [advertiserId, setAdvertiserId] = useState(initialAdvertiserId);
  const [rangeDays, setRangeDays] = useState(30);
  const [snapshot, setSnapshot] = useState<AmcSnapshot | null>(null);
  const [refreshedAt, setRefreshedAt] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fetchSnapshot = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/snapshot?agency=${agencyId}&advertiser=${advertiserId}&days=${rangeDays}`,
      );
      if (!res.ok) throw new Error(`Snapshot fetch failed (${res.status})`);
      const data = (await res.json()) as { snapshot: AmcSnapshot; refreshedAt: number };
      setSnapshot(data.snapshot);
      setRefreshedAt(data.refreshedAt);
    } finally {
      setLoading(false);
    }
  }, [agencyId, advertiserId, rangeDays]);

  useEffect(() => {
    fetchSnapshot();
  }, [fetchSnapshot]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agencyId, advertiserId, rangeDays }),
      });
      if (!res.ok) throw new Error(`Refresh failed (${res.status})`);
      const data = (await res.json()) as { snapshot: AmcSnapshot; refreshedAt: number };
      setSnapshot(data.snapshot);
      setRefreshedAt(data.refreshedAt);
    } finally {
      setRefreshing(false);
    }
  };

  const handleAgencyChange = (id: string) => {
    setAgencyId(id);
    const a = agencies.find((x) => x.id === id)!;
    setAdvertiserId(a.advertisers[0].id);
  };

  const refreshedLabel = useMemo(() => {
    if (!refreshedAt) return "—";
    const sec = Math.floor((Date.now() - refreshedAt) / 1000);
    if (sec < 60) return `${sec}s ago`;
    if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
    return `${Math.floor(sec / 3600)}h ago`;
  }, [refreshedAt]);

  const totals = snapshot?.totals;

  return (
    <>
      <Header
        agencies={agencies}
        agencyId={agencyId}
        advertiserId={advertiserId}
        rangeDays={rangeDays}
        session={session}
        onAgencyChange={handleAgencyChange}
        onAdvertiserChange={setAdvertiserId}
        onRangeChange={setRangeDays}
      />

      <main className="max-w-[1400px] mx-auto px-6 py-6 space-y-6">
        <section>
          <div className="flex items-end justify-between mb-4">
            <div>
              <h1 className="font-display text-2xl font-semibold text-white">
                {snapshot?.advertiser.name ?? <span className="opacity-50">Loading…</span>}
              </h1>
              <p className="text-sm text-cobalt mt-1">
                {snapshot
                  ? `${snapshot.advertiser.brand} · ${snapshot.agency.name} · Last ${rangeDays} days`
                  : "Fetching latest AMC snapshot…"}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-[10px] uppercase tracking-wider text-cobalt">Last refresh</div>
                <div className="text-xs text-offwhite tabular-nums">{refreshedLabel}</div>
              </div>
              <button
                onClick={handleRefresh}
                disabled={refreshing || loading}
                className="inline-flex items-center gap-2 bg-squid-800 border border-squid-600 hover:border-smile rounded-lg px-3 py-1.5 text-xs text-offwhite transition disabled:opacity-50"
              >
                {refreshing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                {refreshing ? "Running AMC…" : "Refresh"}
              </button>
            </div>
          </div>

          {snapshot && totals && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              <KpiCard
                label="Vehicles Sold"
                value={fmtCompact(totals.sales)}
                sublabel={`${fmtCompact(totals.testDrives)} test drives`}
              />
              <KpiCard
                label="Attributed Revenue"
                value={fmtUsdCompact(totals.revenue)}
                sublabel={fmtUsd(totals.revenue)}
              />
              <KpiCard
                label="ROAS"
                value={`${totals.roas.toFixed(2)}×`}
                sublabel={`${fmtUsdCompact(totals.spend)} spend`}
              />
              <KpiCard
                label="New-to-Brand"
                value={fmtPct(totals.ntbPct, 1)}
                sublabel={`${fmtCompact(totals.ntbSales)} NTB sales`}
              />
              <KpiCard
                label="Cost / Lead"
                value={fmtUsd(totals.cpl)}
                sublabel={`${fmtCompact(totals.leads)} leads`}
                goodDirection="down"
              />
              <KpiCard
                label="VDP → Sale"
                value={fmtPct(totals.vdpToSale, 2)}
                sublabel={`${fmtCompact(totals.vdps)} VDPs`}
              />
            </div>
          )}
        </section>

        {!snapshot && (
          <div className="card p-12 flex items-center justify-center text-cobalt">
            <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading snapshot…
          </div>
        )}

        {snapshot && (
          <>
            <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2">
                <SalesTrend data={snapshot.daily} />
              </div>
              <Funnel
                impressions={snapshot.totals.impressions}
                vdps={snapshot.totals.vdps}
                leads={snapshot.totals.leads}
                testDrives={snapshot.totals.testDrives}
                sales={snapshot.totals.sales}
              />
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2">
                <ExperianMatchbackPanel data={snapshot.experian} />
              </div>
              <YourGarageIntentPanel data={snapshot.yourGarage} />
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <ModelPerformanceChart data={snapshot.models} />
              <ChannelOverlapChart data={snapshot.overlap} />
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <FrequencyChart data={snapshot.frequency} />
              <PathTable data={snapshot.paths} />
            </section>

            <section>
              <RegionTable data={snapshot.regions} />
            </section>
          </>
        )}
      </main>

      <Footer />
    </>
  );
}
