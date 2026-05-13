"use client";

import { Car, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

type Props = {
  session: { name: string; role: "agency" | "admin" };
};

export function HeaderShell({ session }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-20 bg-squid-900/85 backdrop-blur border-b border-squid-600">
      <div className="max-w-[1400px] mx-auto px-6 py-3 flex items-center gap-4">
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
        <div className="ml-auto flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <div className="text-xs text-offwhite leading-tight">{session.name}</div>
            <div className="text-[10px] text-cobalt leading-tight uppercase tracking-wider">{session.role}</div>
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
