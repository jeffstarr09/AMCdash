export function Footer() {
  return (
    <footer className="mt-10 border-t border-squid-600">
      <div className="max-w-[1400px] mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-3">
        {/* WCAG: white text @ 75% opacity on Squid Ink ≈ 10.3:1 contrast (AAA) */}
        <div className="text-[11px] text-white/75 tracking-wide">
          Amazon Confidential — For internal agency use only. Data depicted is illustrative.
        </div>
        <div className="text-[11px] text-white/75">
          © {new Date().getUTCFullYear()} Amazon Ads · AMC Reporting
        </div>
      </div>
    </footer>
  );
}
