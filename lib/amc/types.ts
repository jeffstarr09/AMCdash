/**
 * AMC workflow execution lifecycle. Sourced from
 * AdsMosaicWorkflowExecutionModel/.../WorkflowExecutionStatus.kt
 *
 * Non-terminal: PENDING, RUNNING.
 * Terminal:     SUCCEEDED, FAILED, REJECTED, CANCELLED, TIMED_OUT.
 *
 * REJECTED ≠ FAILED — REJECTED indicates the query was rejected before
 * compute (invalid SQL, privacy violation, table not enabled on instance,
 * data gap with ignoreDataGaps=false). Those error messages are
 * customer-visible by design.
 */
export type AmcExecutionStatus =
  | "PENDING"
  | "RUNNING"
  | "SUCCEEDED"
  | "FAILED"
  | "REJECTED"
  | "CANCELLED"
  | "TIMED_OUT";

/**
 * Sub-reason for FAILED status. Sourced from
 * AdsMosaicWorkflowExecutionModel/.../WorkflowExecutionStatusReason.kt
 */
export type AmcExecutionStatusReason =
  | "ERROR_SYSTEM"
  | "ERROR_PROCESSING"
  | "ERROR_PUBLISHING";

export type AmcExecution = {
  executionId: string;
  workflowId: string;
  instanceId: string;
  status: AmcExecutionStatus;
  statusReason?: AmcExecutionStatusReason;
  submittedAt: string;
  completedAt?: string;
  rowCount?: number;
  errorMessage?: string;
};

/**
 * AMC's time window contract. The Reporting API accepts either a named window
 * type or EXPLICIT with start/end timestamps. We use EXPLICIT so range
 * selection in the UI maps 1:1.
 */
export type AmcTimeWindowType =
  | "MOST_RECENT_DAY"
  | "MOST_RECENT_WEEK"
  | "CURRENT_MONTH"
  | "PREVIOUS_MONTH"
  | "EXPLICIT";

export type AmcQueryParams = {
  instanceId: string;
  /** YYYY-MM-DD (inclusive); ignored unless timeWindowType=EXPLICIT */
  startDate?: string;
  /** YYYY-MM-DD (exclusive); ignored unless timeWindowType=EXPLICIT */
  endDate?: string;
  timeWindowType?: AmcTimeWindowType;
  /**
   * Template substitutions applied client-side BEFORE submission. AMC does
   * not support :param placeholders server-side — we render the final SQL.
   * Values are SQL-escaped by the client.
   */
  bindings?: Record<string, string | number | boolean>;
  /**
   * Idempotency token (UUID v4). AMC API standards require this on create
   * endpoints; reusing the same key within 10 minutes returns the original
   * execution rather than creating a duplicate. Auto-generated if omitted.
   */
  idempotencyKey?: string;
  /**
   * When true, AMC returns the aggregation-threshold metadata columns
   * (a_filtered, a_filtered_reason, a_distinct_user_count) alongside the
   * SELECT output. Required to distinguish "no data" from "privacy
   * suppressed" SUCCEEDED rows.
   */
  aggregationThresholds?: boolean;
  /**
   * If true, AMC fails the query when source data has gaps in the window.
   * Default false matches ammpy default (gap-tolerant).
   */
  ignoreDataGaps?: boolean;
  /**
   * If false, AMC fails the query when source data has gaps. Default true.
   */
  /** Query-level timeout in seconds. Default 6h (matches ammpy default). */
  timeoutSeconds?: number;
};

export type AmcWorkflowResult<TRow> = {
  workflowId: string;
  executionId: string;
  instanceId: string;
  rows: TRow[];
  rowCount: number;
  fetchedAt: string;
};

/**
 * Sales source for the matchback workflow.
 *  - experian: paid feature, Experian Vehicle Purchase Insights (Polk-equiv)
 *  - your_garage: paid feature, Amazon Your Garage on-Amazon intent signals
 *  - first_party: dealer DMS upload via AMC Audiences API
 */
export type SalesSource = "experian" | "your_garage" | "first_party";

export type SalesSourceConfig = {
  source: SalesSource;
  /** 1P only: dashboard-uploaded CSV in S3. */
  s3InputUri?: string;
  /** 1P only: hashing salt version for audit log. */
  hashSaltVersion?: string;
};

/**
 * LWA scopes required for each surface. Configured on the LWA app and
 * granted by the agency/advertiser during OAuth consent.
 */
export const LWA_SCOPES = {
  reporting: "advertising::campaign_management",
  audiences: "advertising::audiences",
} as const;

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
