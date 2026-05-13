import type { AmcSnapshot } from "@/lib/types";

/**
 * In-memory snapshot cache, keyed by agency+advertiser+rangeDays.
 *
 * For local/Vercel preview this resets per cold start, which is acceptable
 * because mock snapshots regenerate in <50ms. In production the same
 * interface is fronted by Postgres/DynamoDB so AMC's 15+ min queries don't
 * block dashboard reads. Behaviorally identical from the caller's POV.
 */
type Entry = { snapshot: AmcSnapshot; refreshedAt: number };

const store = new Map<string, Entry>();

function keyOf(agencyId: string, advertiserId: string, rangeDays: number) {
  return `${agencyId}::${advertiserId}::${rangeDays}`;
}

export function readCache(agencyId: string, advertiserId: string, rangeDays: number): Entry | null {
  return store.get(keyOf(agencyId, advertiserId, rangeDays)) ?? null;
}

export function writeCache(
  agencyId: string,
  advertiserId: string,
  rangeDays: number,
  snapshot: AmcSnapshot,
): void {
  store.set(keyOf(agencyId, advertiserId, rangeDays), {
    snapshot,
    refreshedAt: Date.now(),
  });
}

export function clearCache(): void {
  store.clear();
}
