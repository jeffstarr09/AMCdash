import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { writeCache } from "@/lib/cache";
import { getSnapshot, AGENCIES } from "@/lib/mockData";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as {
    agencyId?: string;
    advertiserId?: string;
    rangeDays?: number;
  };
  const agencyId = body.agencyId ?? session.agencyId;
  const advertiserId = body.advertiserId;
  const rangeDays = body.rangeDays ?? 30;

  if (!advertiserId) return NextResponse.json({ error: "advertiser required" }, { status: 400 });
  if (session.role !== "admin" && agencyId !== session.agencyId) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const agency = AGENCIES.find((a) => a.id === agencyId);
  if (!agency?.advertisers.some((a) => a.id === advertiserId)) {
    return NextResponse.json({ error: "advertiser not in agency" }, { status: 404 });
  }

  // In production this enqueues an AMC workflow run via Step Functions /
  // Inngest. For now we synthesize the new snapshot inline.
  const snapshot = getSnapshot(agencyId, advertiserId, rangeDays);
  writeCache(agencyId, advertiserId, rangeDays, snapshot);
  return NextResponse.json({ snapshot, refreshedAt: Date.now(), cached: false });
}
