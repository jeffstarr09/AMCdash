"use client";

import { Car, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { Agency } from "@/lib/types";

type SessionInfo = { name: string; agencyId: string; role: "agency" | "admin" };

type Props = {
  agencies: Agency[];
  agencyId: string;
  advertiserId: string;
  rangeDays: number;
  session: SessionInfo;
  onAgencyChange: (id: string) => void;
  onAdvertiserChange: (id: string) => void;
  onRangeChange: (days: number) => void;
};

export function Header({
  agencies,
  agencyId,
  advertiserId,
  rangeDays,
  session,
  onAgencyChange,
  onAdvertiserChange,
  onRangeChange,
}: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const visibleAgencies = session.role === "admin" ? agencies : agencies.filter((a) => a.id === session.agencyId);
  const agency = visibleAgencies.find((a) => a.id === agencyId) ?? visibleAgencies[0];

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-20 bg-squid-900/85 backdrop-blur border-b border-squid-600">
      <div className="max-w-[1400px] mx-auto px-6 py-3 flex flex-wrap items-center gap-4">
        <Link href="/" className="flex items-center gap-3 mr-2">
          <div className="w-9 h-9 rounded-lg bg-smile flex items-center justify-center">
            <Car className="w-5 h-5 text-squid" />
          </div>
          <div>
            <div className="font-display text-base font-semibold text-white leading-tight">AMC Dashboard</div>
            <div className="text-xs text-cobalt leading-tight">Automotive Intelligence</div>
          </div>
        </Link>

        <nav className="flex items-center gap-1 ml-2">
          <NavLink href="/" active={pathname === "/"}>
            Dashboard
          </NavLink>
          <NavLink href="/campaigns" active={pathname.startsWith("/campaigns")}>
            Campaigns
          </NavLink>
          <NavLink href="/upload" active={pathname.startsWith("/upload")}>
            1P Upload
          </NavLink>
        </nav>

        {pathname === "/" && (
          <>
            <Select
              label="Agency"
              value={agencyId}
              onChange={onAgencyChange}
              options={visibleAgencies.map((a) => ({ value: a.id, label: a.name }))}
              disabled={visibleAgencies.length <= 1}
            />
            <Select
              label="Advertiser"
              value={advertiserId}
              onChange={onAdvertiserChange}
              options={(agency?.advertisers ?? []).map((a) => ({ value: a.id, label: `${a.name} (${a.brand})` }))}
            />
            <div className="flex gap-1 p-1 bg-squid-800 border border-squid-600 rounded-lg">
              {[7, 30, 90].map((d) => (
                <button
                  key={d}
                  onClick={() => onRangeChange(d)}
                  className={`px-3 py-1.5 text-xs rounded-md transition ${
                    rangeDays === d ? "bg-smile text-squid font-semibold" : "text-cobalt hover:text-offwhite"
                  }`}
                >
                  {d}d
                </button>
              ))}
            </div>
          </>
        )}

        <div className="ml-auto flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <div className="text-xs text-offwhite leading-tight">{session.name}</div>
            <div className="text-[10px] text-cobalt leading-tight uppercase tracking-wider">
              {session.role}
            </div>
          </div>
          <button
            onClick={logout}
            title="Sign out"
            className="w-8 h-8 rounded-md border border-squid-600 text-cobalt hover:text-offwhite hover:border-cobalt flex items-center justify-center transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}

function NavLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`px-3 py-1.5 text-xs rounded-md transition ${
        active ? "bg-squid-700 text-white" : "text-cobalt hover:text-offwhite"
      }`}
    >
      {children}
    </Link>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  disabled?: boolean;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[10px] uppercase tracking-wider text-cobalt">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="bg-squid-800 border border-squid-600 rounded-lg px-3 py-1.5 text-sm text-offwhite focus:outline-none focus:border-smile min-w-[230px] disabled:opacity-60"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-squid-800">
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
