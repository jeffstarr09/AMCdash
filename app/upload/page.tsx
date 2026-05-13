import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { AGENCIES } from "@/lib/mockData";
import { HeaderShell } from "@/components/HeaderShell";
import { Footer } from "@/components/Footer";
import { UploadWorkbench } from "@/components/UploadWorkbench";

export default async function UploadPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  const visibleAgencies =
    session.role === "admin" ? AGENCIES : AGENCIES.filter((a) => a.id === session.agencyId);
  const advertisers = visibleAgencies.flatMap((a) =>
    a.advertisers.map((adv) => ({ id: adv.id, label: `${a.name} · ${adv.name} (${adv.brand})` })),
  );

  return (
    <>
      <HeaderShell session={session} />
      <main className="max-w-[1400px] mx-auto px-6 py-6 space-y-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">First-Party Sales Upload</h1>
          <p className="text-sm text-cobalt mt-1">
            Upload dealer DMS exports for AMC matchback when Experian isn&rsquo;t enabled on the
            instance. PII is hashed in your browser before leaving the page.
          </p>
        </div>
        <UploadWorkbench advertisers={advertisers} />
      </main>
      <Footer />
    </>
  );
}
