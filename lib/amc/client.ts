/**
 * AMC client. Two adapters:
 *
 *  - MockAmcAdapter: returns deterministic seeded results, no network. Used
 *    in local dev and on Vercel preview deploys where no AMC creds exist.
 *
 *  - HttpAmcAdapter: skeleton for the real Amazon Ads / AMC Reporting API.
 *    Submit -> poll -> fetch lifecycle, with backoff. The auth + token
 *    refresh hooks are intentionally left as TODOs that resolve to your
 *    secret store (Secrets Manager in the recommended AWS-native stack).
 *
 * The dashboard reads from `getAmcClient()` so swapping adapters is a single
 * env flag (AMC_ADAPTER=mock|http).
 */
import type {
  AmcAdapter,
  AmcExecution,
  AmcQueryParams,
  AmcWorkflowResult,
} from "./types";
import { generateMockRows } from "./mockResults";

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

/**
 * Real AMC adapter — skeleton. To complete:
 *   1. Wire `getAccessToken()` to Secrets Manager + LWA refresh-token flow.
 *   2. Load .sql templates (Node `fs.readFile` server-side; for edge, bundle
 *      via a build step that emits them as strings).
 *   3. Submit via POST https://advertising-api.amazon.com/amc/reporting/{instanceId}/workflowExecutions
 *      with header `Amazon-Advertising-API-ClientId` + Bearer token.
 *   4. Poll GET .../workflowExecutions/{executionId} until status terminal.
 *   5. Fetch GET .../workflowExecutions/{executionId}/downloadUrls -> S3 CSV.
 */
class HttpAmcAdapter implements AmcAdapter {
  constructor(
    private readonly clientId: string,
    private readonly getAccessToken: (instanceId: string) => Promise<string>,
    private readonly baseUrl = "https://advertising-api.amazon.com",
  ) {}

  private async authHeaders(instanceId: string): Promise<HeadersInit> {
    const token = await this.getAccessToken(instanceId);
    return {
      Authorization: `Bearer ${token}`,
      "Amazon-Advertising-API-ClientId": this.clientId,
      "Content-Type": "application/json",
    };
  }

  async submit(workflowId: string, params: AmcQueryParams): Promise<AmcExecution> {
    // TODO: Load SQL template, substitute bindings, POST to AMC.
    throw new Error("HttpAmcAdapter.submit not yet implemented");
  }

  async poll(executionId: string, instanceId: string): Promise<AmcExecution> {
    throw new Error("HttpAmcAdapter.poll not yet implemented");
  }

  async fetch<TRow>(executionId: string, instanceId: string): Promise<AmcWorkflowResult<TRow>> {
    throw new Error("HttpAmcAdapter.fetch not yet implemented");
  }

  async run<TRow>(workflowId: string, params: AmcQueryParams): Promise<AmcWorkflowResult<TRow>> {
    const exec = await this.submit(workflowId, params);
    let status = exec;
    const start = Date.now();
    const timeoutMs = 10 * 60 * 1000;
    while (status.status === "PENDING" || status.status === "RUNNING") {
      if (Date.now() - start > timeoutMs) throw new Error(`AMC execution ${exec.executionId} timed out`);
      await new Promise((r) => setTimeout(r, 5000));
      status = await this.poll(exec.executionId, params.instanceId);
    }
    if (status.status === "FAILED") {
      throw new Error(`AMC execution failed: ${status.errorMessage ?? "unknown"}`);
    }
    return this.fetch<TRow>(exec.executionId, params.instanceId);
  }
}

let _client: AmcAdapter | null = null;

export function getAmcClient(): AmcAdapter {
  if (_client) return _client;
  const adapter = process.env.AMC_ADAPTER ?? "mock";
  if (adapter === "http") {
    const clientId = process.env.AMC_CLIENT_ID;
    if (!clientId) throw new Error("AMC_CLIENT_ID required when AMC_ADAPTER=http");
    _client = new HttpAmcAdapter(clientId, async () => {
      throw new Error("Wire getAccessToken() to your secret store");
    });
  } else {
    _client = new MockAmcAdapter();
  }
  return _client;
}
