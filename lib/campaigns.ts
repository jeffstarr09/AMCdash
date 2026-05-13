/**
 * Mock DSP + Sponsored Ads campaign data, generated deterministically per
 * advertiser. In production this is populated by the DSP Reporting API and
 * the Sponsored Ads Reporting API, queried on a separate refresh cadence
 * from AMC (campaign metadata refreshes hourly; AMC nightly).
 */
import { AGENCIES } from "./mockData";

export type CampaignChannel = "DSP_DISPLAY" | "DSP_VIDEO" | "STREAMING_TV" | "SP" | "SB" | "SD";

export type Campaign = {
  id: string;
  name: string;
  channel: CampaignChannel;
  advertiserId: string;
  startDate: string;
  status: "ACTIVE" | "PAUSED" | "ENDED";
  impressions: number;
  clicks: number;
  ctr: number;
  spend: number;
  attributedSales: number;
  attributedRevenue: number;
  roas: number;
  daily: { date: string; impressions: number; spend: number; sales: number }[];
};

const CHANNEL_LABEL: Record<CampaignChannel, string> = {
  DSP_DISPLAY: "DSP Display",
  DSP_VIDEO: "DSP Video",
  STREAMING_TV: "Streaming TV",
  SP: "Sponsored Products",
  SB: "Sponsored Brands",
  SD: "Sponsored Display",
};

export const channelLabel = (c: CampaignChannel) => CHANNEL_LABEL[c];

const CAMPAIGN_TEMPLATES: { channel: CampaignChannel; namePart: string }[] = [
  { channel: "STREAMING_TV", namePart: "Streaming TV - Always On" },
  { channel: "DSP_VIDEO", namePart: "DSP Video - Brand Awareness" },
  { channel: "DSP_DISPLAY", namePart: "DSP Display - Conquest" },
  { channel: "DSP_DISPLAY", namePart: "DSP Display - Retargeting" },
  { channel: "SB", namePart: "Sponsored Brands - Model Launch" },
  { channel: "SP", namePart: "Sponsored Products - Parts & Accessories" },
  { channel: "SD", namePart: "Sponsored Display - In-Market" },
];

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getCampaigns(advertiserId: string): Campaign[] {
  const rng = seeded(hashId(advertiserId + "campaigns"));
  return CAMPAIGN_TEMPLATES.map((tpl, i) => {
    const impressions = Math.round((1_200_000 + rng() * 4_500_000) * (1 - i * 0.06));
    const ctr = Number((0.18 + rng() * 0.35).toFixed(2));
    const clicks = Math.round(impressions * (ctr / 100));
    const spend = Math.round(impressions * (0.006 + rng() * 0.004));
    const attributedSales = Math.round(impressions * (0.00006 + rng() * 0.00006));
    const attributedRevenue = Math.round(attributedSales * (35000 + rng() * 6000));
    const roas = Number((attributedRevenue / Math.max(spend, 1)).toFixed(2));
    return {
      id: `${advertiserId}-${i + 1}`,
      name: tpl.namePart,
      channel: tpl.channel,
      advertiserId,
      startDate: new Date(Date.now() - (60 + Math.floor(rng() * 90)) * 86400 * 1000)
        .toISOString()
        .slice(0, 10),
      status: rng() > 0.85 ? "PAUSED" : "ACTIVE",
      impressions,
      clicks,
      ctr,
      spend,
      attributedSales,
      attributedRevenue,
      roas,
      daily: generateDaily(rng, impressions, spend, attributedSales),
    };
  });
}

function generateDaily(
  rng: () => number,
  totalImpr: number,
  totalSpend: number,
  totalSales: number,
) {
  const days = 30;
  const out: Campaign["daily"] = [];
  const now = new Date();
  now.setUTCHours(0, 0, 0, 0);
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setUTCDate(d.getUTCDate() - i);
    const w = 0.7 + rng() * 0.6;
    out.push({
      date: d.toISOString().slice(0, 10),
      impressions: Math.round((totalImpr / days) * w),
      spend: Math.round((totalSpend / days) * w),
      sales: Math.round((totalSales / days) * w),
    });
  }
  return out;
}

export function getCampaign(advertiserId: string, campaignId: string): Campaign | null {
  return getCampaigns(advertiserId).find((c) => c.id === campaignId) ?? null;
}

export function findAdvertiserById(advertiserId: string) {
  for (const agency of AGENCIES) {
    const adv = agency.advertisers.find((a) => a.id === advertiserId);
    if (adv) return { agency, advertiser: adv };
  }
  return null;
}
