export type Agency = {
  id: string;
  name: string;
  advertisers: Advertiser[];
};

export type Advertiser = {
  id: string;
  name: string;
  brand: string;
};

export type DailyMetrics = {
  date: string;
  impressions: number;
  reach: number;
  vdps: number;
  leads: number;
  testDrives: number;
  sales: number;
  revenue: number;
  spend: number;
  ntbSales: number;
};

export type ModelPerformance = {
  model: string;
  segment: "Sedan" | "SUV" | "Truck" | "EV";
  vdps: number;
  leads: number;
  sales: number;
  revenue: number;
};

export type RegionPerformance = {
  state: string;
  dealerClicks: number;
  sales: number;
};

export type PathToPurchase = {
  path: string;
  users: number;
  conversionRate: number;
};

export type FrequencyBucket = {
  range: string;
  users: number;
  conversionRate: number;
};

export type ChannelOverlap = {
  dspOnly: number;
  sponsoredOnly: number;
  both: number;
};

export type ExperianMatchback = {
  exposedBuyers: number;
  unexposedBuyers: number;
  exposedConversionRate: number;
  unexposedConversionRate: number;
  liftPct: number;
};

export type YourGarageTier = {
  tier: "High" | "Medium" | "Low";
  inMarketUsers: number;
  exposedUsers: number;
  exposureRate: number;
};

export type AmcSnapshot = {
  agency: Agency;
  advertiser: Advertiser;
  rangeDays: number;
  daily: DailyMetrics[];
  models: ModelPerformance[];
  regions: RegionPerformance[];
  paths: PathToPurchase[];
  frequency: FrequencyBucket[];
  overlap: ChannelOverlap;
  experian: ExperianMatchback;
  yourGarage: YourGarageTier[];
  totals: {
    impressions: number;
    reach: number;
    vdps: number;
    leads: number;
    testDrives: number;
    sales: number;
    revenue: number;
    spend: number;
    ntbSales: number;
    roas: number;
    cpl: number;
    cpa: number;
    ntbPct: number;
    vdpToSale: number;
  };
};
