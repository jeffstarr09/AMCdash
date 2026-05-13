import type {
  Advertiser,
  Agency,
  AmcSnapshot,
  ChannelOverlap,
  DailyMetrics,
  FrequencyBucket,
  ModelPerformance,
  PathToPurchase,
  RegionPerformance,
} from "./types";

export const AGENCIES: Agency[] = [
  {
    id: "horizon",
    name: "Horizon Media Group",
    advertisers: [
      { id: "bayside-toyota", name: "Bayside Toyota Dealers", brand: "Toyota" },
      { id: "summit-ford", name: "Summit Ford Network", brand: "Ford" },
      { id: "rivera-hyundai", name: "Rivera Hyundai Auto Group", brand: "Hyundai" },
    ],
  },
  {
    id: "northstar",
    name: "Northstar Performance Agency",
    advertisers: [
      { id: "lakeside-honda", name: "Lakeside Honda Collective", brand: "Honda" },
      { id: "metro-chevy", name: "Metro Chevrolet Group", brand: "Chevrolet" },
    ],
  },
  {
    id: "axiom",
    name: "Axiom Auto Marketing",
    advertisers: [
      { id: "evergreen-tesla", name: "Evergreen Tesla Partners", brand: "Tesla" },
      { id: "harbor-bmw", name: "Harbor BMW Retailers", brand: "BMW" },
      { id: "cascade-kia", name: "Cascade Kia Alliance", brand: "Kia" },
    ],
  },
];

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function hashId(id: string) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const MODELS_BY_BRAND: Record<string, { model: string; segment: ModelPerformance["segment"]; avgPrice: number }[]> = {
  Toyota: [
    { model: "Camry", segment: "Sedan", avgPrice: 31000 },
    { model: "RAV4", segment: "SUV", avgPrice: 33000 },
    { model: "Tacoma", segment: "Truck", avgPrice: 38000 },
    { model: "Highlander", segment: "SUV", avgPrice: 42000 },
    { model: "bZ4X", segment: "EV", avgPrice: 45000 },
  ],
  Ford: [
    { model: "F-150", segment: "Truck", avgPrice: 48000 },
    { model: "Explorer", segment: "SUV", avgPrice: 41000 },
    { model: "Escape", segment: "SUV", avgPrice: 32000 },
    { model: "Mustang", segment: "Sedan", avgPrice: 39000 },
    { model: "Mach-E", segment: "EV", avgPrice: 52000 },
  ],
  Hyundai: [
    { model: "Tucson", segment: "SUV", avgPrice: 30000 },
    { model: "Elantra", segment: "Sedan", avgPrice: 24000 },
    { model: "Santa Fe", segment: "SUV", avgPrice: 35000 },
    { model: "Ioniq 5", segment: "EV", avgPrice: 47000 },
  ],
  Honda: [
    { model: "CR-V", segment: "SUV", avgPrice: 33000 },
    { model: "Civic", segment: "Sedan", avgPrice: 26000 },
    { model: "Accord", segment: "Sedan", avgPrice: 30000 },
    { model: "Pilot", segment: "SUV", avgPrice: 42000 },
  ],
  Chevrolet: [
    { model: "Silverado", segment: "Truck", avgPrice: 46000 },
    { model: "Equinox", segment: "SUV", avgPrice: 30000 },
    { model: "Tahoe", segment: "SUV", avgPrice: 58000 },
    { model: "Bolt EV", segment: "EV", avgPrice: 28000 },
  ],
  Tesla: [
    { model: "Model 3", segment: "EV", avgPrice: 42000 },
    { model: "Model Y", segment: "EV", avgPrice: 48000 },
    { model: "Model S", segment: "EV", avgPrice: 78000 },
    { model: "Cybertruck", segment: "EV", avgPrice: 82000 },
  ],
  BMW: [
    { model: "3 Series", segment: "Sedan", avgPrice: 47000 },
    { model: "X3", segment: "SUV", avgPrice: 52000 },
    { model: "X5", segment: "SUV", avgPrice: 68000 },
    { model: "i4", segment: "EV", avgPrice: 58000 },
  ],
  Kia: [
    { model: "Sportage", segment: "SUV", avgPrice: 29000 },
    { model: "Telluride", segment: "SUV", avgPrice: 42000 },
    { model: "K5", segment: "Sedan", avgPrice: 27000 },
    { model: "EV6", segment: "EV", avgPrice: 45000 },
  ],
};

const STATES = ["CA", "TX", "FL", "NY", "PA", "IL", "OH", "GA", "NC", "MI", "WA", "AZ"];

const PATHS = [
  "Sponsored Brands → DSP Display → DSP Video",
  "DSP Video → Sponsored Products",
  "Sponsored Products → DSP Display",
  "DSP Display only",
  "Sponsored Brands → Sponsored Products",
  "DSP Video → DSP Display → Sponsored Products",
  "Sponsored Display → DSP Video",
];

function generateDaily(seedRng: () => number, days: number, scale: number): DailyMetrics[] {
  const out: DailyMetrics[] = [];
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - days + 1);
  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setUTCDate(d.getUTCDate() + i);
    const dow = d.getUTCDay();
    const weekendBoost = dow === 0 || dow === 6 ? 1.18 : 1.0;
    const wave = 1 + 0.08 * Math.sin((i / days) * Math.PI * 2);
    const noise = 0.85 + seedRng() * 0.3;
    const factor = weekendBoost * wave * noise;

    const impressions = Math.round(scale * 95000 * factor);
    const reach = Math.round(impressions * (0.38 + seedRng() * 0.08));
    const vdps = Math.round(impressions * (0.012 + seedRng() * 0.004));
    const leads = Math.round(vdps * (0.038 + seedRng() * 0.012));
    const testDrives = Math.round(leads * (0.32 + seedRng() * 0.08));
    const sales = Math.round(testDrives * (0.18 + seedRng() * 0.06));
    const ntbSales = Math.round(sales * (0.42 + seedRng() * 0.12));
    const avgPrice = 36000 + seedRng() * 8000;
    const revenue = Math.round(sales * avgPrice);
    const spend = Math.round(impressions * (0.0085 + seedRng() * 0.0025));

    out.push({
      date: d.toISOString().slice(0, 10),
      impressions,
      reach,
      vdps,
      leads,
      testDrives,
      sales,
      revenue,
      spend,
      ntbSales,
    });
  }
  return out;
}

function generateModels(brand: string, rng: () => number, totalSales: number, totalRevenue: number): ModelPerformance[] {
  const models = MODELS_BY_BRAND[brand] ?? MODELS_BY_BRAND.Toyota;
  const weights = models.map(() => 0.4 + rng());
  const wSum = weights.reduce((a, b) => a + b, 0);
  return models.map((m, i) => {
    const share = weights[i] / wSum;
    const sales = Math.round(totalSales * share);
    const revenue = Math.round(sales * m.avgPrice);
    const leads = Math.round(sales * (4 + rng() * 3));
    const vdps = Math.round(leads * (22 + rng() * 10));
    return { model: m.model, segment: m.segment, vdps, leads, sales, revenue };
  });
}

function generateRegions(rng: () => number, totalSales: number): RegionPerformance[] {
  return STATES.map((state) => {
    const share = 0.3 + rng();
    return {
      state,
      dealerClicks: Math.round(share * (1800 + rng() * 1200)),
      sales: Math.round((totalSales / STATES.length) * (0.5 + rng() * 1.4)),
    };
  }).sort((a, b) => b.sales - a.sales);
}

function generatePaths(rng: () => number, totalSales: number): PathToPurchase[] {
  const weights = PATHS.map(() => 0.3 + rng());
  const wSum = weights.reduce((a, b) => a + b, 0);
  return PATHS.map((p, i) => {
    const users = Math.round((totalSales * 14) * (weights[i] / wSum));
    const conversionRate = 0.6 + rng() * 4.2;
    return { path: p, users, conversionRate: Number(conversionRate.toFixed(2)) };
  }).sort((a, b) => b.users - a.users);
}

function generateFrequency(rng: () => number, totalReach: number): FrequencyBucket[] {
  const ranges = ["1", "2-3", "4-6", "7-10", "11-15", "16+"];
  const dist = [0.32, 0.28, 0.2, 0.11, 0.06, 0.03].map((v) => v * (0.9 + rng() * 0.2));
  const sum = dist.reduce((a, b) => a + b, 0);
  const cvr = [0.4, 1.1, 2.4, 3.6, 3.1, 1.8];
  return ranges.map((r, i) => ({
    range: r,
    users: Math.round((totalReach * dist[i]) / sum),
    conversionRate: Number((cvr[i] * (0.85 + rng() * 0.3)).toFixed(2)),
  }));
}

function generateOverlap(rng: () => number, totalReach: number): ChannelOverlap {
  const both = Math.round(totalReach * (0.18 + rng() * 0.07));
  const dspOnly = Math.round(totalReach * (0.46 + rng() * 0.08));
  const sponsoredOnly = Math.max(0, totalReach - both - dspOnly);
  return { dspOnly, sponsoredOnly, both };
}

function generateExperian(rng: () => number, totalReach: number, totalSales: number) {
  const exposedTotal = Math.round(totalReach * (0.55 + rng() * 0.15));
  const unexposedTotal = Math.round(exposedTotal * (1.4 + rng() * 0.4));
  const exposedConversionRate = Number((1.2 + rng() * 0.9).toFixed(2));
  const unexposedConversionRate = Number((0.4 + rng() * 0.25).toFixed(2));
  const exposedBuyers = Math.max(totalSales, Math.round((exposedTotal * exposedConversionRate) / 100));
  const unexposedBuyers = Math.round((unexposedTotal * unexposedConversionRate) / 100);
  const liftPct = Number((((exposedConversionRate / unexposedConversionRate) - 1) * 100).toFixed(1));
  return {
    exposedBuyers,
    unexposedBuyers,
    exposedConversionRate,
    unexposedConversionRate,
    liftPct,
  };
}

function generateYourGarage(rng: () => number, totalReach: number) {
  const tiers: Array<"High" | "Medium" | "Low"> = ["High", "Medium", "Low"];
  const shares = [0.18, 0.42, 0.4];
  const baseExposure = [78, 56, 31];
  const totalInMarket = Math.round(totalReach * (1.8 + rng() * 0.6));
  return tiers.map((tier, i) => {
    const inMarketUsers = Math.round(totalInMarket * shares[i] * (0.9 + rng() * 0.2));
    const exposureRate = Number((baseExposure[i] + rng() * 8 - 4).toFixed(1));
    return {
      tier,
      inMarketUsers,
      exposedUsers: Math.round((inMarketUsers * exposureRate) / 100),
      exposureRate,
    };
  });
}

export function getSnapshot(agencyId: string, advertiserId: string, rangeDays = 30): AmcSnapshot {
  const agency = AGENCIES.find((a) => a.id === agencyId) ?? AGENCIES[0];
  const advertiser = agency.advertisers.find((a) => a.id === advertiserId) ?? agency.advertisers[0];
  const rng = seeded(hashId(agency.id + advertiser.id + rangeDays));
  const scale = 0.7 + rng() * 0.8;

  const daily = generateDaily(rng, rangeDays, scale);
  const totals = daily.reduce(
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
    { impressions: 0, reach: 0, vdps: 0, leads: 0, testDrives: 0, sales: 0, revenue: 0, spend: 0, ntbSales: 0 },
  );

  const roas = totals.spend ? totals.revenue / totals.spend : 0;
  const cpl = totals.leads ? totals.spend / totals.leads : 0;
  const cpa = totals.sales ? totals.spend / totals.sales : 0;
  const ntbPct = totals.sales ? (totals.ntbSales / totals.sales) * 100 : 0;
  const vdpToSale = totals.vdps ? (totals.sales / totals.vdps) * 100 : 0;

  return {
    agency,
    advertiser,
    rangeDays,
    daily,
    models: generateModels(advertiser.brand, rng, totals.sales, totals.revenue),
    regions: generateRegions(rng, totals.sales),
    paths: generatePaths(rng, totals.sales),
    frequency: generateFrequency(rng, totals.reach),
    overlap: generateOverlap(rng, totals.reach),
    experian: generateExperian(rng, totals.reach, totals.sales),
    yourGarage: generateYourGarage(rng, totals.reach),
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
