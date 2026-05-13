/**
 * AMC workflow execution lifecycle.
 *
 * Real AMC Reporting API submits a SQL workflow against an advertiser-scoped
 * instance, returns an executionId, then transitions through
 * PENDING -> RUNNING -> SUCCEEDED | FAILED. Results arrive as JSON or written
 * to S3.
 */
export type AmcExecutionStatus = "PENDING" | "RUNNING" | "SUCCEEDED" | "FAILED";

export type AmcExecution = {
  executionId: string;
  workflowId: string;
  instanceId: string;
  status: AmcExecutionStatus;
  submittedAt: string;
  completedAt?: string;
  rowCount?: number;
  errorMessage?: string;
};

export type AmcQueryParams = {
  instanceId: string;
  /** YYYY-MM-DD */
  startDate: string;
  /** YYYY-MM-DD, exclusive */
  endDate: string;
  /** Workflow-specific params bound to :paramName placeholders in the SQL */
  bindings?: Record<string, string | number | boolean>;
};

export type AmcWorkflowResult<TRow> = {
  workflowId: string;
  executionId: string;
  instanceId: string;
  rows: TRow[];
  rowCount: number;
  fetchedAt: string;
};

/** Sales source feeding the matchback workflow */
export type SalesSource = "polk" | "first_party" | "on_amazon_signals";

export type SalesSourceConfig = {
  source: SalesSource;
  /** Polk: SFTP drop bucket. 1P: dashboard-uploaded CSV in S3. OAS: n/a. */
  s3InputUri?: string;
  /** Hashing salt rotated quarterly */
  hashSaltVersion?: string;
};

export type AdvertiserContext = {
  agencyId: string;
  advertiserId: string;
  /** AMC instance the advertiser is provisioned under */
  amcInstanceId: string;
  /** Encrypted refresh token reference (Secrets Manager ARN) */
  oauthTokenRef: string;
  salesSource: SalesSourceConfig;
};

/** Row shapes returned by each workflow — keep aligned with the SQL SELECT lists */
export type DailyPerfRow = {
  date: string;
  impressions: number;
  click_throughs: number;
  unique_reach: number;
  vdp_views: number;
  leads: number;
  test_drives: number;
  attributed_sales: number;
  attributed_revenue: number;
  ntb_sales: number;
  spend: number;
};

export type PathToPurchaseRow = {
  path: string;
  users: number;
  conversions: number;
  conversion_rate: number;
};

export type FrequencyRow = {
  frequency_bucket: string;
  users: number;
  converters: number;
  conversion_rate: number;
};

export type ChannelOverlapRow = {
  dsp_only_users: number;
  sponsored_only_users: number;
  both_channels_users: number;
};

export type ModelPerfRow = {
  vehicle_model: string;
  segment: string;
  vdp_views: number;
  leads: number;
  attributed_sales: number;
  attributed_revenue: number;
};

export type MatchbackRow = {
  date: string;
  exposed_buyers: number;
  unexposed_buyers: number;
  exposed_conversion_rate: number;
  unexposed_conversion_rate: number;
  lift_pct: number;
};

export type AmcAdapter = {
  /** Submit a workflow and return executionId */
  submit(workflowId: string, params: AmcQueryParams): Promise<AmcExecution>;
  /** Fetch current status */
  poll(executionId: string, instanceId: string): Promise<AmcExecution>;
  /** Fetch result rows for a completed execution */
  fetch<TRow>(executionId: string, instanceId: string): Promise<AmcWorkflowResult<TRow>>;
  /** Convenience: submit + poll + fetch with retry/backoff */
  run<TRow>(workflowId: string, params: AmcQueryParams): Promise<AmcWorkflowResult<TRow>>;
};
