import { redirect } from "next/navigation";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getSession } from "@/lib/session";
import { AGENCIES } from "@/lib/mockData";
import { getCampaigns, channelLabel } from "@/lib/campaigns";
import { fmtCompact, fmtPct, fmtUsdCompact } from "@/lib/format";
import { HeaderShell } from "@/components/HeaderShell";
import { Footer } from "@/components/Footer";

export default async function CampaignsPage({
  searchParams,
}: {
  searchParams: Promise<{ advertiser?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const params = await searchParams;

  const visibleAgencies =
    session.role === "admin" ? AGENCIES : AGENCIES.filter((a) => a.id === session.agencyId);
  const allAdvertisers = visibleAgencies.flatMap((a) =>
    a.advertisers.map((adv) => ({ ...adv, agencyName: a.name })),
  );
  const currentAdvertiserId = params.advertiser ?? allAdvertisers[0]?.id;
  const advertiser = allAdvertisers.find((a) => a.id === currentAdvertiserId);
  if (!advertiser) redirect("/");

  const campaigns = getCampaigns(advertiser.id);

  return (
    <>
      <HeaderShell session={session} />
      <main className="max-w-[1400px] mx-auto px-6 py-6 space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="font-display text-2xl font-semibold text-white">Campaigns</h1>
            <p className="text-sm text-cobalt mt-1">
              DSP + Sponsored Ads performance · sourced from Amazon Ads APIs (not AMC)
            </p>
          </div>
          <label className="flex flex-col gap-1">
            <span className="text-[10px] uppercase tracking-wider text-cobalt">Advertiser</span>
            <form>
              <select
                name="advertiser"
                defaultValue={advertiser.id}
                onChange={(e) => (window.location.search = `?advertiser=${e.target.value}`)}
                className="bg-squid-800 border border-squid-600 rounded-lg px-3 py-1.5 text-sm text-offwhite focus:outline-none focus:border-smile min-w-[260px]"
              >
                {allAdvertisers.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.brand})
                  </option>
                ))}
              </select>
            </form>
          </label>
        </div>

        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="text-cobalt text-[10px] uppercase tracking-wider bg-squid-700/40">
              <tr>
                <th className="text-left px-5 py-3 font-medium">Campaign</th>
                <th className="text-left px-5 py-3 font-medium">Channel</th>
                <th className="text-left px-5 py-3 font-medium">Status</th>
                <th className="text-right px-5 py-3 font-medium">Impressions</th>
                <th className="text-right px-5 py-3 font-medium">CTR</th>
                <th className="text-right px-5 py-3 font-medium">Spend</th>
                <th className="text-right px-5 py-3 font-medium">Attr. Sales</th>
                <th className="text-right px-5 py-3 font-medium">ROAS</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {campaigns.map((c) => (
                <tr key={c.id} className="border-t border-squid-700 hover:bg-squid-700/30">
                  <td className="px-5 py-3">
                    <Link
                      href={`/campaigns/${c.id}?advertiser=${advertiser.id}`}
                      className="text-offwhite font-medium hover:text-smile"
                    >
                      {c.name}
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-cobalt-light">{channelLabel(c.channel)}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded ${
                        c.status === "ACTIVE"
                          ? "bg-emerald-400/10 text-emerald-400"
                          : "bg-cobalt/10 text-cobalt"
                      }`}
                    >
                      {c.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right text-offwhite tabular-nums">
                    {fmtCompact(c.impressions)}
                  </td>
                  <td className="px-5 py-3 text-right text-cobalt-light tabular-nums">{fmtPct(c.ctr, 2)}</td>
                  <td className="px-5 py-3 text-right text-offwhite tabular-nums">
                    {fmtUsdCompact(c.spend)}
                  </td>
                  <td className="px-5 py-3 text-right text-offwhite tabular-nums">{fmtCompact(c.attributedSales)}</td>
                  <td className="px-5 py-3 text-right text-smile font-semibold tabular-nums">
                    {c.roas.toFixed(2)}×
                  </td>
                  <td className="px-3 py-3">
                    <Link
                      href={`/campaigns/${c.id}?advertiser=${advertiser.id}`}
                      className="text-cobalt hover:text-offwhite"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
      <Footer />
    </>
  );
}
