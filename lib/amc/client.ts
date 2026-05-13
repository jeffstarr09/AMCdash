/**
 * AMC client. Two adapters share the same interface:
 *
 *  - MockAmcAdapter: deterministic seeded results, no network. Default in
 *    local dev and on the Vercel preview deploy.
 *
 *  - HttpAmcAdapter: Amazon Ads Reporting API. Wire `getAccessToken()` to
 *    your token store (Secrets Manager via STS in the AWS-native stack) and
 *    `loadTemplate()` to a workflow ID -> .sql string loader.
 *
 * Selected via env: AMC_ADAPTER=mock|http.
 *
 * API contract reference:
 *   POST  /amc/reporting/{instanceId}/workflowExecutions
 *   GET   /amc/reporting/{instanceId}/workflowExecutions/{executionId}
 *   GET   /amc/reporting/{instanceId}/workflowExecutions/{executionId}/downloadUrls
 * Required headers:
 *   Amazon-Advertising-API-ClientId
 *   Amazon-Advertising-API-Scope (profile/entity ID)
 *   Authorization: Bearer <LWA access token>
 */
import type {
  AmcAdapter,
  AmcExecution,
  AmcExecutionStatus,
  AmcQueryParams,
  AmcWorkflowResult,
} from "./types";
import { renderSql } from "./sql";
import { generateMockRows } from "./mockResults";

const TERMINAL_STATUSES: ReadonlySet<AmcExecutionStatus> = new Set([
  "SUCCEEDED",
  "FAILED",
  "REJECTED",
  "CANCELLED",
  "TIMED_OUT",
]);

/**
 * AMC error sub-classes for caller branching. REJECTED is customer-caused
 * (bad SQL, missing paid feature, privacy violation) — never retry. FAILED
 * with ERROR_SYSTEM or ERROR_PUBLISHING is retriable; ERROR_PROCESSING is
 * usually data-volume related and warrants a query-rewrite, not a retry.
 */
export class AmcRejectedError extends Error {
  constructor(public exec: AmcExecution) {
    super(`AMC REJECTED: ${exec.errorMessage ?? "unknown"}`);
    this.name = "AmcRejectedError";
  }
}
export class AmcFailedError extends Error {
  constructor(
    public exec: AmcExecution,
    public retriable: boolean,
  ) {
    super(`AMC ${exec.status}${exec.statusReason ? ` (${exec.statusReason})` : ""}: ${exec.errorMessage ?? "unknown"}`);
    this.name = "AmcFailedError";
  }
}

class MockAmcAdapter implements AmcAdapter {
  async submit(workflowId: string, params: AmcQueryParams): Promise<AmcExecution> {
    return {
      executionId: `mock-${workflowId}-${Date.now()}`,
      workflowId,
      instanceId: params.instanceId,
      status: "SUCCEEDED",
      submittedAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      rowCount: 0,
    };
  }

  async poll(executionId: string, instanceId: string): Promise<AmcExecution> {
    return {
      executionId,
      workflowId: executionId.split("-")[1] ?? "unknown",
      instanceId,
      status: "SUCCEEDED",
      submittedAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
    };
  }

  async fetch<TRow>(executionId: string, instanceId: string): Promise<AmcWorkflowResult<TRow>> {
    const workflowId = executionId.split("-")[1] ?? "unknown";
    const rows = generateMockRows(workflowId, instanceId) as TRow[];
    return {
      workflowId,
      executionId,
      instanceId,
      rows,
      rowCount: rows.length,
      fetchedAt: new Date().toISOString(),
    };
  }

  async run<TRow>(workflowId: string, params: AmcQueryParams): Promise<AmcWorkflowResult<TRow>> {
    const exec = await this.submit(workflowId, params);
    return this.fetch<TRow>(exec.executionId, params.instanceId);
  }
}

type HttpAmcAdapterDeps = {
  clientId: string;
  /** Returns a fresh access token for the given AMC instance */
  getAccessToken: (instanceId: string) => Promise<string>;
  /** Resolves the LWA profile/entity ID for the scope header */
  getScope: (instanceId: string) => Promise<string>;
  /** Loads a workflow's SQL template body by ID */
  loadTemplate: (workflowId: string) => Promise<string>;
  /** Parses a result CSV (signed URL body) into rows */
  parseCsv: (csvText: string) => Promise<Record<string, unknown>[]>;
  baseUrl?: string;
  /** Polling cadence in ms. AMC executions take 15+ min; 30s is the floor. */
  pollIntervalMs?: number;
  /** Hard cap on poll loop. Matches ammpy default 6h. */
  pollTimeoutMs?: number;
};

class HttpAmcAdapter implements AmcAdapter {
  private readonly baseUrl: string;
  private readonly pollIntervalMs: number;
  private readonly pollTimeoutMs: number;

  constructor(private readonly deps: HttpAmcAdapterDeps) {
    this.baseUrl = deps.baseUrl ?? "https://advertising-api.amazon.com";
    this.pollIntervalMs = deps.pollIntervalMs ?? 30_000;
    this.pollTimeoutMs = deps.pollTimeoutMs ?? 6 * 60 * 60 * 1000;
  }

  private async headers(instanceId: string): Promise<Record<string, string>> {
    const [token, scope] = await Promise.all([
      this.deps.getAccessToken(instanceId),
      this.deps.getScope(instanceId),
    ]);
    return {
      Authorization: `Bearer ${token}`,
      "Amazon-Advertising-API-ClientId": this.deps.clientId,
      "Amazon-Advertising-API-Scope": scope,
      "Content-Type": "application/json",
      Accept: "application/json",
    };
  }

  async submit(workflowId: string, params: AmcQueryParams): Promise<AmcExecution> {
    const template = await this.deps.loadTemplate(workflowId);
    const sqlQuery = renderSql(template, params.bindings);

    const body: Record<string, unknown> = {
      sqlQuery,
      timeWindowType: params.timeWindowType ?? "EXPLICIT",
      idempotencyKey: params.idempotencyKey ?? crypto.randomUUID(),
      ignoreDataGaps: params.ignoreDataGaps ?? true,
      workflowExecutionTimeoutSeconds: params.timeoutSeconds ?? 6 * 60 * 60,
    };
    if (params.aggregationThresholds) {
      // Per ammpy: these signal AMC to emit threshold metadata columns.
      body.filteredReasonColumn = "a_filtered_reason";
      body.filteredMetricsDiscriminatorColumn = "a_filtered";
      body.distinctUserCountColumn = "a_distinct_user_count";
    }
    if ((body.timeWindowType as string) === "EXPLICIT") {
      if (!params.startDate || !params.endDate) {
        throw new Error("EXPLICIT time window requires startDate and endDate");
      }
      body.timeWindowStart = `${params.startDate}T00:00:00`;
      body.timeWindowEnd = `${params.endDate}T00:00:00`;
    }

    const res = await fetch(`${this.baseUrl}/amc/reporting/${params.instanceId}/workflowExecutions`, {
      method: "POST",
      headers: await this.headers(params.instanceId),
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      throw new Error(`AMC submit failed (${res.status}): ${await res.text()}`);
    }
    const data = (await res.json()) as { workflowExecutionId: string; status?: AmcExecutionStatus };
    return {
      executionId: data.workflowExecutionId,
      workflowId,
      instanceId: params.instanceId,
      status: data.status ?? "PENDING",
      submittedAt: new Date().toISOString(),
    };
  }

  async poll(executionId: string, instanceId: string): Promise<AmcExecution> {
    const res = await fetch(
      `${this.baseUrl}/amc/reporting/${instanceId}/workflowExecutions/${executionId}`,
      { headers: await this.headers(instanceId) },
    );
    if (!res.ok) throw new Error(`AMC poll failed (${res.status}): ${await res.text()}`);
    const data = (await res.json()) as {
      status: AmcExecutionStatus;
      statusReason?: string;
      createdTime?: string;
      endTime?: string;
      message?: string;
    };
    return {
      executionId,
      workflowId: "",
      instanceId,
      status: data.status,
      statusReason: data.statusReason as AmcExecution["statusReason"],
      submittedAt: data.createdTime ?? new Date().toISOString(),
      completedAt: data.endTime,
      errorMessage: data.message,
    };
  }

  async fetch<TRow>(executionId: string, instanceId: string): Promise<AmcWorkflowResult<TRow>> {
    const res = await fetch(
      `${this.baseUrl}/amc/reporting/${instanceId}/workflowExecutions/${executionId}/downloadUrls`,
      { headers: await this.headers(instanceId) },
    );
    if (!res.ok) {
      throw new Error(`AMC downloadUrls failed (${res.status}): ${await res.text()}`);
    }
    const { downloadUrls } = (await res.json()) as { downloadUrls: string[] };
    const all: Record<string, unknown>[] = [];
    for (const url of downloadUrls) {
      const blob = await fetch(url);
      if (!blob.ok) throw new Error(`AMC result fetch failed (${blob.status})`);
      const text = await blob.text();
      const rows = await this.deps.parseCsv(text);
      all.push(...rows);
    }
    return {
      workflowId: "",
      executionId,
      instanceId,
      rows: all as unknown as TRow[],
      rowCount: all.length,
      fetchedAt: new Date().toISOString(),
    };
  }

  async run<TRow>(workflowId: string, params: AmcQueryParams): Promise<AmcWorkflowResult<TRow>> {
    const exec = await this.submit(workflowId, params);
    let status = exec;
    const start = Date.now();
    while (!TERMINAL_STATUSES.has(status.status)) {
      if (Date.now() - start > this.pollTimeoutMs) {
        throw new Error(`AMC execution ${exec.executionId} timed out after ${this.pollTimeoutMs}ms`);
      }
      await new Promise((r) => setTimeout(r, this.pollIntervalMs));
      status = await this.poll(exec.executionId, params.instanceId);
    }
    if (status.status === "REJECTED") throw new AmcRejectedError(status);
    if (status.status === "CANCELLED") throw new AmcFailedError(status, false);
    if (status.status === "TIMED_OUT") throw new AmcFailedError(status, true);
    if (status.status === "FAILED") {
      const retriable = status.statusReason === "ERROR_SYSTEM" || status.statusReason === "ERROR_PUBLISHING";
      throw new AmcFailedError(status, retriable);
    }
    const result = await this.fetch<TRow>(exec.executionId, params.instanceId);
    return { ...result, workflowId };
  }
}

let _client: AmcAdapter | null = null;

export function getAmcClient(): AmcAdapter {
  if (_client) return _client;
  const adapter = process.env.AMC_ADAPTER ?? "mock";
  if (adapter === "http") {
    const clientId = process.env.AMC_CLIENT_ID;
    if (!clientId) throw new Error("AMC_CLIENT_ID required when AMC_ADAPTER=http");
    _client = new HttpAmcAdapter({
      clientId,
      getAccessToken: async () => {
        throw new Error("Wire getAccessToken() to Secrets Manager / LWA refresh flow");
      },
      getScope: async () => {
        throw new Error("Wire getScope() to per-instance profile lookup");
      },
      loadTemplate: async () => {
        throw new Error("Wire loadTemplate() to your SQL template loader");
      },
      parseCsv: async () => {
        throw new Error("Wire parseCsv() to your CSV parser (e.g., csv-parse)");
      },
    });
  } else {
    _client = new MockAmcAdapter();
  }
  return _client;
}
