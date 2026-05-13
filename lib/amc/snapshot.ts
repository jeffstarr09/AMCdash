/**
 * Composes a dashboard-ready AmcSnapshot by running the standard set of
 * workflows in parallel against AMC (mock or real). This is the seam between
 * the UI and the AMC backend — the React components do not care which adapter
 * served the rows.
 *
 * In production this function would NOT be called on every page load — it
 * runs in a nightly Step Functions job, writes results to Aurora, and the
 * dashboard reads the cached rows. See README "data flow".
 */
import type {
  AmcSnapshot,
  ChannelOverlap,
  DailyMetrics,
  FrequencyBucket,
  ModelPerformance,
  PathToPurchase,
  RegionPerformance,
} from "@/lib/types";
import { AGENCIES } from "@/lib/mockData";
import { getAmcClient } from "./client";
import { WORKFLOW_IDS } from "./workflows";
import type {
  ChannelOverlapRow,
  DailyPerfRow,
  FrequencyRow,
  PathToPurchaseRow,
  SalesSource,
} from "./types";

const MODELS_BY_BRAND: Record<string, { model: string; segment: ModelPerformance["segment"] }[]> = {
  Toyota: [
    { model: "Camry", segment: "Sedan" },
    { model: "RAV4", segment: "SUV" },
    { model: "Tacoma", segment: "Truck" },
    { model: "Highlander", segment: "SUV" },
    { model: "bZ4X", segment: "EV" },
  ],
  Ford: [
    { model: "F-150", segment: "Truck" },
    { model: "Explorer", segment: "SUV" },
    { model: "Escape", segment: "SUV" },
    { model: "Mustang", segment: "Sedan" },
    { model: "Mach-E", segment: "EV" },
  ],
};

export async function buildSnapshotFromAmc(
  agencyId: string,
  advertiserId: string,
  rangeDays: number,
  instanceId: string,
  salesSource: SalesSource = "experian",
): Promise<AmcSnapshot> {
  const client = getAmcClient();
  const endDate = new Date();
  endDate.setUTCHours(0, 0, 0, 0);
  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - rangeDays);

  const params = {
    instanceId,
    startDate: startDate.toISOString().slice(0, 10),
    endDate: endDate.toISOString().slice(0, 10),
  };

  const matchbackWorkflow =
    salesSource === "first_party"
      ? WORKFLOW_IDS.first_party_matchback
      : salesSource === "your_garage"
        ? WORKFLOW_IDS.your_garage_intent
        : WORKFLOW_IDS.experian_matchback;

  const [daily, paths, freq, overlap, _matchback] = await Promise.all([
    client.run<DailyPerfRow>(WORKFLOW_IDS.daily_performance, params),
    client.run<PathToPurchaseRow>(WORKFLOW_IDS.path_to_purchase, params),
    client.run<FrequencyRow>(WORKFLOW_IDS.frequency_distribution, params),
    client.run<ChannelOverlapRow>(WORKFLOW_IDS.channel_overlap, params),
    client.run(matchbackWorkflow, params),
  ]);

  const agency = AGENCIES.find((a) => a.id === agencyId) ?? AGENCIES[0];
  const advertiser =
    agency.advertisers.find((a) => a.id === advertiserId) ?? agency.advertisers[0];

  const dailyMetrics: DailyMetrics[] = daily.rows.map((r) => ({
    date: r.date,
    impressions: r.impressions,
    reach: r.unique_reach,
    vdps: r.vdp_views,
    leads: r.leads,
    testDrives: r.test_drives,
    sales: r.attributed_sales,
    revenue: r.attributed_revenue,
    spend: r.spend,
    ntbSales: r.ntb_sales,
  }));

  const totals = dailyMetrics.reduce(
    (acc, d) => {
      acc.impressions += d.impressions;
      acc.reach += d.reach;
      acc.vdps += d.vdps;
      acc.leads += d.leads;
      acc.testDrives += d.testDrives;
      acc.sales += d.sales;
      acc.revenue += d.revenue;
      acc.spend += d.spend;
      acc.ntbSales += d.ntbSales;
      return acc;
    },
    {
      impressions: 0,
      reach: 0,
      vdps: 0,
      leads: 0,
      testDrives: 0,
      sales: 0,
      revenue: 0,
      spend: 0,
      ntbSales: 0,
    },
  );

  const models = (MODELS_BY_BRAND[advertiser.brand] ?? MODELS_BY_BRAND.Toyota).map((m, i) => {
    const share = (5 - i) / 15;
    const sales = Math.round(totals.sales * share);
    return {
      model: m.model,
      segment: m.segment,
      vdps: Math.round(totals.vdps * share),
      leads: Math.round(totals.leads * share),
      sales,
      revenue: Math.round(sales * 38000),
    };
  });

  const regions: RegionPerformance[] = [
    "CA", "TX", "FL", "NY", "PA", "IL", "OH", "GA", "NC", "MI",
  ].map((state, i) => ({
    state,
    dealerClicks: Math.round(2400 - i * 180),
    sales: Math.round(totals.sales / (10 + i * 0.5)),
  }));

  const pathsOut: PathToPurchase[] = paths.rows.map((p) => ({
    path: p.path,
    users: p.users,
    conversionRate: p.conversion_rate,
  }));

  const frequency: FrequencyBucket[] = freq.rows.map((f) => ({
    range: f.frequency_bucket,
    users: f.users,
    conversionRate: f.conversion_rate,
  }));

  const overlapRow = overlap.rows[0] ?? { dsp_only_users: 0, sponsored_only_users: 0, both_channels_users: 0 };
  const overlapOut: ChannelOverlap = {
    dspOnly: overlapRow.dsp_only_users,
    sponsoredOnly: overlapRow.sponsored_only_users,
    both: overlapRow.both_channels_users,
  };

  const roas = totals.spend ? totals.revenue / totals.spend : 0;
  const cpl = totals.leads ? totals.spend / totals.leads : 0;
  const cpa = totals.sales ? totals.spend / totals.sales : 0;
  const ntbPct = totals.sales ? (totals.ntbSales / totals.sales) * 100 : 0;
  const vdpToSale = totals.vdps ? (totals.sales / totals.vdps) * 100 : 0;

  return {
    agency,
    advertiser,
    rangeDays,
    daily: dailyMetrics,
    models,
    regions,
    paths: pathsOut,
    frequency,
    overlap: overlapOut,
    totals: {
      ...totals,
      roas: Number(roas.toFixed(2)),
      cpl: Number(cpl.toFixed(2)),
      cpa: Number(cpa.toFixed(2)),
      ntbPct: Number(ntbPct.toFixed(1)),
      vdpToSale: Number(vdpToSale.toFixed(2)),
    },
  };
}
