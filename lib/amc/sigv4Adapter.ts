/**
 * SigV4 adapter — the path ammpy uses internally.
 *
 * Auth model (per ammpy source):
 *   1. boto3-equivalent credential chain resolves AWS credentials.
 *   2. STS AssumeRole into the customer's AMC instance account.
 *   3. SigV4-sign requests against the `execute-api` service.
 *   4. Hit the instance-specific endpoint URL directly (NOT the public
 *      advertising-api.amazon.com gateway).
 *
 * This file defines the adapter against an injected `signRequest` function
 * so the dependency on @aws-sdk/signature-v4 + @aws-sdk/client-sts is the
 * caller's choice. A reference wiring sketch is in the comment block at
 * the bottom of the file.
 */
import type {
  AmcAdapter,
  AmcExecution,
  AmcExecutionStatus,
  AmcQueryParams,
  AmcWorkflowResult,
} from "./types";
import { renderSql } from "./sql";
import { AmcFailedError, AmcRejectedError } from "./client";

const TERMINAL: ReadonlySet<AmcExecutionStatus> = new Set([
  "SUCCEEDED",
  "FAILED",
  "REJECTED",
  "CANCELLED",
  "TIMED_OUT",
]);

export type SigV4Request = {
  method: "GET" | "POST" | "DELETE";
  url: string;
  headers: Record<string, string>;
  body?: string;
};

export type SigV4Signed = Required<Pick<SigV4Request, "method" | "url" | "headers">> & {
  body?: string;
};

export type SigV4AmcAdapterDeps = {
  /** Resolves the per-instance API endpoint base URL (no trailing slash). */
  getInstanceEndpoint: (instanceId: string) => Promise<string>;
  /** Signs a request with SigV4 against service=execute-api in the instance region. */
  signRequest: (req: SigV4Request, instanceId: string) => Promise<SigV4Signed>;
  loadTemplate: (workflowId: string) => Promise<string>;
  parseCsv: (csvText: string) => Promise<Record<string, unknown>[]>;
  pollIntervalMs?: number;
  pollTimeoutMs?: number;
};

export class SigV4AmcAdapter implements AmcAdapter {
  private readonly pollIntervalMs: number;
  private readonly pollTimeoutMs: number;

  constructor(private readonly deps: SigV4AmcAdapterDeps) {
    this.pollIntervalMs = deps.pollIntervalMs ?? 30_000;
    this.pollTimeoutMs = deps.pollTimeoutMs ?? 6 * 60 * 60 * 1000;
  }

  private async send(instanceId: string, req: SigV4Request): Promise<Response> {
    const signed = await this.deps.signRequest(req, instanceId);
    return fetch(signed.url, {
      method: signed.method,
      headers: signed.headers,
      body: signed.body,
    });
  }

  async submit(workflowId: string, params: AmcQueryParams): Promise<AmcExecution> {
    const base = await this.deps.getInstanceEndpoint(params.instanceId);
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

    const res = await this.send(params.instanceId, {
      method: "POST",
      url: `${base}/workflowExecutions`,
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`AMC SigV4 submit failed (${res.status}): ${await res.text()}`);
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
    const base = await this.deps.getInstanceEndpoint(instanceId);
    const res = await this.send(instanceId, {
      method: "GET",
      url: `${base}/workflowExecutions/${executionId}`,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) throw new Error(`AMC SigV4 poll failed (${res.status}): ${await res.text()}`);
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
    const base = await this.deps.getInstanceEndpoint(instanceId);
    const res = await this.send(instanceId, {
      method: "GET",
      url: `${base}/workflowExecutions/${executionId}/downloadUrls`,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) throw new Error(`AMC SigV4 downloadUrls failed (${res.status}): ${await res.text()}`);
    const { downloadUrls } = (await res.json()) as { downloadUrls: string[] };
    const all: Record<string, unknown>[] = [];
    for (const url of downloadUrls) {
      const blob = await fetch(url); // signed S3 URL — no SigV4 needed
      if (!blob.ok) throw new Error(`AMC result fetch failed (${blob.status})`);
      const rows = await this.deps.parseCsv(await blob.text());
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
    while (!TERMINAL.has(status.status)) {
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

/*
 * Reference wiring with @aws-sdk/signature-v4 + @aws-sdk/client-sts:
 *
 *   import { SignatureV4 } from "@aws-sdk/signature-v4";
 *   import { Sha256 } from "@aws-crypto/sha256-js";
 *   import { STSClient, AssumeRoleCommand } from "@aws-sdk/client-sts";
 *
 *   const sts = new STSClient({ region: "us-east-1" });
 *
 *   const adapter = new SigV4AmcAdapter({
 *     getInstanceEndpoint: async (instanceId) => instanceEndpointMap[instanceId],
 *     signRequest: async (req, instanceId) => {
 *       const cfg = instanceConfig(instanceId);   // region, roleArn
 *       const { Credentials } = await sts.send(new AssumeRoleCommand({
 *         RoleArn: cfg.roleArn,
 *         RoleSessionName: `amcdash-${Date.now()}`,
 *       }));
 *       const signer = new SignatureV4({
 *         service: "execute-api",
 *         region: cfg.region,
 *         credentials: {
 *           accessKeyId: Credentials!.AccessKeyId!,
 *           secretAccessKey: Credentials!.SecretAccessKey!,
 *           sessionToken: Credentials!.SessionToken!,
 *         },
 *         sha256: Sha256,
 *       });
 *       const { hostname, pathname, search } = new URL(req.url);
 *       const signed = await signer.sign({
 *         method: req.method,
 *         hostname,
 *         path: pathname + search,
 *         headers: { ...req.headers, host: hostname },
 *         body: req.body,
 *       });
 *       return { method: req.method, url: req.url, headers: signed.headers, body: req.body };
 *     },
 *     loadTemplate: async (id) => fs.readFile(`lib/amc/workflows/${id}.sql`, "utf8"),
 *     parseCsv: async (text) => {
 *       const { parse } = await import("csv-parse/sync");
 *       return parse(text, { columns: true, skip_empty_lines: true, cast: true });
 *     },
 *   });
 */
