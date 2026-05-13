"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, FileText, Loader2, Upload } from "lucide-react";

type Advertiser = { id: string; label: string };

type ParsedRow = { email?: string; phone?: string; sale_date?: string; vehicle_model?: string };

const REQUIRED_COLUMNS = ["email", "phone", "sale_date", "vehicle_model"];

function normalizeEmail(s: string): string {
  return s.trim().toLowerCase();
}

function normalizePhone(s: string, country = "US"): string {
  const digits = s.replace(/\D+/g, "");
  if (!digits) return "";
  if (country === "US" && digits.length === 10) return `+1${digits}`;
  return `+${digits}`;
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function parseCsv(text: string): { columns: string[]; rows: ParsedRow[] } {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return { columns: [], rows: [] };
  const cols = lines[0].split(",").map((c) => c.trim().toLowerCase().replace(/^"|"$/g, ""));
  const rows = lines.slice(1).map((line) => {
    const cells = splitCsvLine(line);
    const row: Record<string, string> = {};
    cols.forEach((c, i) => {
      row[c] = (cells[i] ?? "").trim().replace(/^"|"$/g, "");
    });
    return row as ParsedRow;
  });
  return { columns: cols, rows };
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"') {
      cur += '"';
      i++;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

export function UploadWorkbench({ advertisers }: { advertisers: Advertiser[] }) {
  const [advertiserId, setAdvertiserId] = useState(advertisers[0]?.id ?? "");
  const [audienceName, setAudienceName] = useState("Q4 2026 Buyers");
  const [country, setCountry] = useState("US");
  const [file, setFile] = useState<File | null>(null);
  const [parsed, setParsed] = useState<{ columns: string[]; rows: ParsedRow[] } | null>(null);
  const [hashing, setHashing] = useState(false);
  const [result, setResult] = useState<{
    audienceId: string;
    rowsHashed: number;
    sampleHash: string;
    rejectedRows: number;
  } | null>(null);

  const missingCols = useMemo(() => {
    if (!parsed) return [];
    return REQUIRED_COLUMNS.filter((c) => !parsed.columns.includes(c));
  }, [parsed]);

  const handleFile = async (f: File) => {
    setResult(null);
    setFile(f);
    const text = await f.text();
    setParsed(parseCsv(text));
  };

  const handleHashAndStage = async () => {
    if (!parsed) return;
    setHashing(true);
    try {
      let valid = 0;
      let sampleHash = "";
      for (const r of parsed.rows) {
        const email = r.email ? await sha256Hex(normalizeEmail(r.email)) : "";
        const phone = r.phone ? await sha256Hex(normalizePhone(r.phone, country)) : "";
        if (email || phone) {
          valid++;
          if (!sampleHash) sampleHash = email || phone;
        }
      }
      setResult({
        audienceId: `aud-${Date.now()}`,
        rowsHashed: valid,
        sampleHash,
        rejectedRows: parsed.rows.length - valid,
      });
    } finally {
      setHashing(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2 space-y-4">
        <div className="card p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Advertiser">
              <select
                value={advertiserId}
                onChange={(e) => setAdvertiserId(e.target.value)}
                className="w-full bg-squid-900 border border-squid-600 rounded-lg px-3 py-2 text-sm text-offwhite focus:outline-none focus:border-smile"
              >
                {advertisers.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Audience name">
              <input
                value={audienceName}
                onChange={(e) => setAudienceName(e.target.value)}
                className="w-full bg-squid-900 border border-squid-600 rounded-lg px-3 py-2 text-sm text-offwhite focus:outline-none focus:border-smile"
              />
            </Field>
            <Field label="Country (ISO 3166)">
              <input
                value={country}
                onChange={(e) => setCountry(e.target.value.toUpperCase().slice(0, 2))}
                className="w-full bg-squid-900 border border-squid-600 rounded-lg px-3 py-2 text-sm text-offwhite focus:outline-none focus:border-smile"
              />
            </Field>
          </div>

          <label
            className="border-2 border-dashed border-squid-600 rounded-xl p-8 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-smile transition"
          >
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
            <Upload className="w-6 h-6 text-cobalt" />
            <div className="text-sm text-offwhite">
              {file ? file.name : "Drop CSV or click to choose"}
            </div>
            <div className="text-[11px] text-cobalt-light">
              Required columns: email, phone, sale_date, vehicle_model
            </div>
          </label>

          {parsed && (
            <div className="space-y-3 border-t border-squid-600 pt-4">
              <div className="flex items-center gap-2 text-xs text-cobalt">
                <FileText className="w-3.5 h-3.5" /> Parsed{" "}
                <span className="text-offwhite font-medium">{parsed.rows.length}</span> rows ·{" "}
                {parsed.columns.length} columns
              </div>
              {missingCols.length > 0 && (
                <div className="text-xs text-rose-400">
                  Missing required columns: {missingCols.join(", ")}
                </div>
              )}
              <button
                onClick={handleHashAndStage}
                disabled={hashing || missingCols.length > 0}
                className="bg-smile text-squid font-semibold rounded-lg px-4 py-2 text-sm hover:bg-smile-600 transition disabled:opacity-50 inline-flex items-center gap-2"
              >
                {hashing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                {hashing ? "Hashing…" : "Hash & stage upload"}
              </button>
            </div>
          )}
        </div>

        {result && (
          <div className="card p-5 space-y-3 border-smile/30">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              <h3 className="font-display text-base font-semibold text-white">Staged for AMC upload</h3>
            </div>
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <Stat label="Audience ID" value={result.audienceId} mono />
              <Stat label="Rows hashed" value={result.rowsHashed.toLocaleString()} />
              <Stat label="Rejected (no identifiers)" value={result.rejectedRows.toLocaleString()} />
              <Stat label="Sample hash" value={result.sampleHash.slice(0, 12) + "…"} mono />
            </dl>
            <div className="text-[11px] text-cobalt-light pt-3 border-t border-squid-600">
              Next steps (production): rows are PUT to S3 under{" "}
              <span className="text-offwhite">s3://amcdash-uploads/{advertiserId}/{result.audienceId}.jsonl</span>{" "}
              and a Lambda calls AMC Audiences API <span className="text-offwhite">POST /amc/audiences/records</span>{" "}
              with the metadata <span className="text-offwhite">audienceName=&ldquo;{audienceName}&rdquo;</span>{" "}
              and country=<span className="text-offwhite">{country}</span>. The audience becomes queryable
              under <span className="text-offwhite">audience_first_party_buyers</span> typically within 24h.
            </div>
          </div>
        )}
      </div>

      <aside className="card p-5 space-y-3 h-fit">
        <h3 className="font-display text-base font-semibold text-white">How matchback works</h3>
        <ol className="text-xs text-cobalt-light space-y-2 list-decimal list-inside">
          <li>Hash email + phone locally with SHA-256 after lowercase + ISO phone normalization.</li>
          <li>Stage to S3 under the advertiser&rsquo;s scoped prefix.</li>
          <li>Register audience metadata via AMC Audiences API.</li>
          <li>Stream records to <span className="text-offwhite">/amc/audiences/records</span>.</li>
          <li>AMC matches to ad exposure within attribution window.</li>
          <li>
            Run <span className="text-offwhite">first_party_matchback</span> workflow; results flow to the
            dashboard.
          </li>
        </ol>
        <div className="text-[10px] text-cobalt pt-3 border-t border-squid-600">
          Consent: country code is required globally; UK/EEA uploads require IAB TCF / GPP / ACS
          signals after 6/30/2026.
        </div>
      </aside>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[10px] uppercase tracking-wider text-cobalt">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}

function Stat({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-[10px] uppercase tracking-wider text-cobalt">{label}</dt>
      <dd className={`text-offwhite mt-1 ${mono ? "font-mono text-xs" : ""}`}>{value}</dd>
    </div>
  );
}
