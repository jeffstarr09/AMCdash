/**
 * Mock row generators — produce result sets that match each workflow's SELECT
 * shape. Used by MockAmcAdapter so the dashboard runs end-to-end with no AMC
 * credentials. Same deterministic-seed strategy as the original mockData.ts.
 */
import type {
  ChannelOverlapRow,
  DailyPerfRow,
  FrequencyRow,
  MatchbackRow,
  PathToPurchaseRow,
} from "./types";

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function generateMockRows(workflowId: string, instanceId: string): unknown[] {
  const rng = seeded(hashStr(workflowId + instanceId));
  switch (workflowId) {
    case "daily_performance":
      return generateDaily(rng);
    case "path_to_purchase":
      return generatePaths(rng);
    case "frequency_distribution":
      return generateFrequency(rng);
    case "channel_overlap":
      return generateOverlap(rng);
    case "experian_matchback":
    case "first_party_matchback":
      return generateMatchback(rng, workflowId);
    case "your_garage_intent":
      return generateYourGarage(rng);
    default:
      return [];
  }
}

function generateDaily(rng: () => number): DailyPerfRow[] {
  const days = 30;
  const out: DailyPerfRow[] = [];
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - days + 1);
  const scale = 0.7 + rng() * 0.8;
  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setUTCDate(d.getUTCDate() + i);
    const noise = 0.85 + rng() * 0.3;
    const impressions = Math.round(scale * 95000 * noise);
    const click_throughs = Math.round(impressions * (0.004 + rng() * 0.002));
    const unique_reach = Math.round(impressions * 0.4);
    const vdp_views = Math.round(impressions * 0.013);
    const leads = Math.round(vdp_views * 0.04);
    const test_drives = Math.round(leads * 0.35);
    const attributed_sales = Math.round(test_drives * 0.2);
    const attributed_revenue = Math.round(attributed_sales * 38000);
    const ntb_sales = Math.round(attributed_sales * 0.45);
    const spend = Math.round(impressions * 0.009);
    out.push({
      date: d.toISOString().slice(0, 10),
      impressions,
      click_throughs,
      unique_reach,
      vdp_views,
      leads,
      test_drives,
      attributed_sales,
      attributed_revenue,
      ntb_sales,
      spend,
    });
  }
  return out;
}

const PATHS = [
  "Sponsored Brands → DSP Display → DSP Video",
  "DSP Video → Sponsored Products",
  "Sponsored Products → DSP Display",
  "DSP Display",
  "Sponsored Brands → Sponsored Products",
  "DSP Video → DSP Display → Sponsored Products",
  "Sponsored Display → DSP Video",
];

function generatePaths(rng: () => number): PathToPurchaseRow[] {
  return PATHS.map((path) => {
    const users = Math.round(2000 + rng() * 18000);
    const conversions = Math.round(users * (0.01 + rng() * 0.05));
    return {
      path,
      users,
      conversions,
      conversion_rate: Number(((conversions / users) * 100).toFixed(2)),
    };
  }).sort((a, b) => b.conversions - a.conversions);
}

function generateFrequency(rng: () => number): FrequencyRow[] {
  const ranges = ["1", "2-3", "4-6", "7-10", "11-15", "16+"];
  const userShares = [0.32, 0.28, 0.2, 0.11, 0.06, 0.03];
  const cvr = [0.4, 1.1, 2.4, 3.6, 3.1, 1.8];
  const totalUsers = 1_200_000;
  return ranges.map((range, i) => {
    const users = Math.round(totalUsers * userShares[i] * (0.9 + rng() * 0.2));
    const conversion_rate = Number((cvr[i] * (0.85 + rng() * 0.3)).toFixed(2));
    return {
      frequency_bucket: range,
      users,
      converters: Math.round((users * conversion_rate) / 100),
      conversion_rate,
    };
  });
}

function generateOverlap(rng: () => number): ChannelOverlapRow[] {
  const total = 900_000;
  const both = Math.round(total * (0.18 + rng() * 0.07));
  const dsp_only_users = Math.round(total * (0.46 + rng() * 0.08));
  return [
    {
      dsp_only_users,
      sponsored_only_users: Math.max(0, total - both - dsp_only_users),
      both_channels_users: both,
    },
  ];
}

function generateYourGarage(rng: () => number) {
  const tiers: Array<"High" | "Medium" | "Low"> = ["High", "Medium", "Low"];
  const shares = [0.18, 0.42, 0.4];
  const totalGarageUsers = 2_400_000;
  return tiers.map((intent_tier, i) => {
    const in_market_users = Math.round(totalGarageUsers * shares[i] * (0.9 + rng() * 0.2));
    const exposure_rate = Number((75 - i * 18 + rng() * 6).toFixed(1));
    return {
      intent_tier,
      in_market_users,
      exposed_users: Math.round((in_market_users * exposure_rate) / 100),
      exposure_rate,
    };
  });
}

function generateMatchback(rng: () => number, workflowId: string): MatchbackRow[] {
  const exposedTotal = 850_000;
  const unexposedTotal = 1_300_000;
  const exposedRate = 1.4 + rng() * 0.8;
  const unexposedRate = 0.5 + rng() * 0.3;
  const isFirstParty = workflowId === "first_party_matchback";
  return [
    {
      date: new Date().toISOString().slice(0, 10),
      exposed_buyers: Math.round((exposedTotal * exposedRate) / 100),
      unexposed_buyers: Math.round((unexposedTotal * unexposedRate) / 100),
      exposed_conversion_rate: Number(exposedRate.toFixed(2)),
      unexposed_conversion_rate: isFirstParty ? 0 : Number(unexposedRate.toFixed(2)),
      lift_pct: isFirstParty ? 0 : Number((((exposedRate / unexposedRate) - 1) * 100).toFixed(1)),
    },
  ];
}
