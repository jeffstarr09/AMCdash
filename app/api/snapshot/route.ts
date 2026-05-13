import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { readCache, writeCache } from "@/lib/cache";
import { getSnapshot, AGENCIES } from "@/lib/mockData";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const agencyId = searchParams.get("agency") ?? session.agencyId;
  const advertiserId = searchParams.get("advertiser");
  const rangeDays = Number(searchParams.get("days") ?? "30");

  if (!advertiserId) return NextResponse.json({ error: "advertiser required" }, { status: 400 });
  if (session.role !== "admin" && agencyId !== session.agencyId) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const agency = AGENCIES.find((a) => a.id === agencyId);
  if (!agency?.advertisers.some((a) => a.id === advertiserId)) {
    return NextResponse.json({ error: "advertiser not in agency" }, { status: 404 });
  }

  const cached = readCache(agencyId, advertiserId, rangeDays);
  if (cached) {
    return NextResponse.json({
      snapshot: cached.snapshot,
      refreshedAt: cached.refreshedAt,
      cached: true,
    });
  }

  // Cold path: generate (mock) snapshot and cache it.
  // In production this would 202-redirect to a queued AMC workflow.
  const snapshot = getSnapshot(agencyId, advertiserId, rangeDays);
  writeCache(agencyId, advertiserId, rangeDays, snapshot);
  return NextResponse.json({ snapshot, refreshedAt: Date.now(), cached: false });
}
