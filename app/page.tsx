import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { AGENCIES } from "@/lib/mockData";
import { DashboardClient } from "@/components/DashboardClient";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  const visibleAgencies =
    session.role === "admin" ? AGENCIES : AGENCIES.filter((a) => a.id === session.agencyId);
  const initialAgency = visibleAgencies[0];
  const initialAdvertiser = initialAgency.advertisers[0];

  return (
    <DashboardClient
      session={{ name: session.name, agencyId: session.agencyId, role: session.role }}
      agencies={visibleAgencies}
      initialAgencyId={initialAgency.id}
      initialAdvertiserId={initialAdvertiser.id}
    />
  );
}
