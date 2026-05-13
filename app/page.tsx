"use client";

import { useMemo, useState } from "react";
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
import { AGENCIES, getSnapshot } from "@/lib/mockData";
import { fmtCompact, fmtPct, fmtUsd, fmtUsdCompact } from "@/lib/format";

export default function DashboardPage() {
  const [agencyId, setAgencyId] = useState(AGENCIES[0].id);
  const [advertiserId, setAdvertiserId] = useState(AGENCIES[0].advertisers[0].id);
  const [rangeDays, setRangeDays] = useState(30);

  const snapshot = useMemo(() => getSnapshot(agencyId, advertiserId, rangeDays), [agencyId, advertiserId, rangeDays]);
  const prevSnapshot = useMemo(
    () => getSnapshot(agencyId, advertiserId, rangeDays * 2),
    [agencyId, advertiserId, rangeDays],
  );

  // Compare current period vs equivalent prior period.
  const prevSlice = prevSnapshot.daily.slice(0, rangeDays);
  const prevTotals = prevSlice.reduce(
    (acc, d) => {
      acc.sales += d.sales;
      acc.revenue += d.revenue;
      acc.leads += d.leads;
      acc.spend += d.spend;
      acc.vdps += d.vdps;
      return acc;
    },
    { sales: 0, revenue: 0, leads: 0, spend: 0, vdps: 0 },
  );

  const delta = (curr: number, prev: number) => (prev ? ((curr - prev) / prev) * 100 : 0);
  const { totals } = snapshot;

  const handleAgencyChange = (id: string) => {
    setAgencyId(id);
    const a = AGENCIES.find((x) => x.id === id)!;
    setAdvertiserId(a.advertisers[0].id);
  };

  return (
    <>
      <Header
        agencies={AGENCIES}
        agencyId={agencyId}
        advertiserId={advertiserId}
        rangeDays={rangeDays}
        onAgencyChange={handleAgencyChange}
        onAdvertiserChange={setAdvertiserId}
        onRangeChange={setRangeDays}
      />

      <main className="max-w-[1400px] mx-auto px-6 py-6 space-y-6">
        <section>
          <div className="flex items-end justify-between mb-4">
            <div>
              <h1 className="font-display text-2xl font-semibold text-white">{snapshot.advertiser.name}</h1>
              <p className="text-sm text-cobalt mt-1">
                {snapshot.advertiser.brand} · {snapshot.agency.name} · Last {rangeDays} days
              </p>
            </div>
            <div className="text-[11px] uppercase tracking-wider text-cobalt">
              vs. prior {rangeDays} days
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <KpiCard
              label="Vehicles Sold"
              value={fmtCompact(totals.sales)}
              sublabel={`${fmtCompact(totals.testDrives)} test drives`}
              delta={delta(totals.sales, prevTotals.sales)}
            />
            <KpiCard
              label="Attributed Revenue"
              value={fmtUsdCompact(totals.revenue)}
              sublabel={fmtUsd(totals.revenue)}
              delta={delta(totals.revenue, prevTotals.revenue)}
            />
            <KpiCard
              label="ROAS"
              value={`${totals.roas.toFixed(2)}×`}
              sublabel={`${fmtUsdCompact(totals.spend)} spend`}
              delta={delta(totals.roas, prevTotals.spend ? prevTotals.revenue / prevTotals.spend : 0)}
            />
            <KpiCard
              label="New-to-Brand"
              value={fmtPct(totals.ntbPct, 1)}
              sublabel={`${fmtCompact(totals.ntbSales)} NTB sales`}
              delta={3.2}
            />
            <KpiCard
              label="Cost / Lead"
              value={fmtUsd(totals.cpl)}
              sublabel={`${fmtCompact(totals.leads)} leads`}
              delta={delta(totals.cpl, prevTotals.leads ? prevTotals.spend / prevTotals.leads : 0)}
              goodDirection="down"
            />
            <KpiCard
              label="VDP → Sale"
              value={fmtPct(totals.vdpToSale, 2)}
              sublabel={`${fmtCompact(totals.vdps)} VDPs`}
              delta={delta(totals.vdpToSale, prevTotals.vdps ? (prevTotals.sales / prevTotals.vdps) * 100 : 0)}
            />
          </div>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <SalesTrend data={snapshot.daily} />
          </div>
          <Funnel
            impressions={totals.impressions}
            vdps={totals.vdps}
            leads={totals.leads}
            testDrives={totals.testDrives}
            sales={totals.sales}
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
      </main>

      <Footer />
    </>
  );
}
