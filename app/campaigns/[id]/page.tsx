import { redirect } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { getSession } from "@/lib/session";
import { findAdvertiserById, getCampaign, channelLabel } from "@/lib/campaigns";
import { fmtCompact, fmtPct, fmtUsd, fmtUsdCompact } from "@/lib/format";
import { CampaignTrend } from "@/components/charts/CampaignTrend";
import { HeaderShell } from "@/components/HeaderShell";
import { Footer } from "@/components/Footer";

export default async function CampaignDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ advertiser?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { id } = await params;
  const { advertiser: advertiserId } = await searchParams;
  if (!advertiserId) redirect("/campaigns");

  const ctx = findAdvertiserById(advertiserId);
  if (!ctx) redirect("/campaigns");
  if (session.role !== "admin" && ctx.agency.id !== session.agencyId) redirect("/campaigns");

  const campaign = getCampaign(advertiserId, id);
  if (!campaign) redirect(`/campaigns?advertiser=${advertiserId}`);

  return (
    <>
      <HeaderShell session={session} />
      <main className="max-w-[1400px] mx-auto px-6 py-6 space-y-6">
        <Link
          href={`/campaigns?advertiser=${advertiserId}`}
          className="inline-flex items-center gap-1 text-xs text-cobalt hover:text-offwhite"
        >
          <ChevronLeft className="w-3.5 h-3.5" /> All campaigns
        </Link>
        <div className="flex items-end justify-between">
          <div>
            <h1 className="font-display text-2xl font-semibold text-white">{campaign.name}</h1>
            <div className="text-sm text-cobalt mt-1">
              {channelLabel(campaign.channel)} · {ctx.advertiser.name} · started {campaign.startDate}
            </div>
          </div>
          <span
            className={`text-[10px] uppercase tracking-wider px-2 py-1 rounded ${
              campaign.status === "ACTIVE"
                ? "bg-emerald-400/10 text-emerald-400"
                : "bg-cobalt/10 text-cobalt"
            }`}
          >
            {campaign.status}
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <KpiTile label="Impressions" value={fmtCompact(campaign.impressions)} />
          <KpiTile label="Clicks" value={fmtCompact(campaign.clicks)} sub={fmtPct(campaign.ctr, 2) + " CTR"} />
          <KpiTile label="Spend" value={fmtUsdCompact(campaign.spend)} sub={fmtUsd(campaign.spend)} />
          <KpiTile
            label="Attributed Sales"
            value={fmtCompact(campaign.attributedSales)}
            sub="AMC-attributed"
          />
          <KpiTile
            label="Attributed Revenue"
            value={fmtUsdCompact(campaign.attributedRevenue)}
            sub={fmtUsd(campaign.attributedRevenue)}
          />
          <KpiTile label="ROAS" value={`${campaign.roas.toFixed(2)}×`} sub="vs spend" />
        </div>

        <CampaignTrend data={campaign.daily} />
      </main>
      <Footer />
    </>
  );
}

function KpiTile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="card p-5">
      <div className="text-[11px] uppercase tracking-wider text-cobalt">{label}</div>
      <div className="font-display text-2xl font-semibold text-white tabular-nums mt-2">{value}</div>
      {sub && <div className="text-xs text-cobalt-light mt-1">{sub}</div>}
    </div>
  );
}
