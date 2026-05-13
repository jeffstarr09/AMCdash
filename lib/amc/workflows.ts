/**
 * Workflow registry — each entry pairs a workflow ID with its SQL template
 * and the typed row shape it returns.
 *
 * SQL is loaded from sibling .sql files at build/runtime. Keeping SQL in
 * .sql files (not inlined strings) lets DBAs/analysts review queries in
 * isolation and lets the AMC validator lint them.
 */
import type {
  AmcQueryParams,
  ChannelOverlapRow,
  DailyPerfRow,
  FrequencyRow,
  MatchbackRow,
  PathToPurchaseRow,
} from "./types";

export const WORKFLOW_IDS = {
  daily_performance: "daily_performance",
  path_to_purchase: "path_to_purchase",
  frequency_distribution: "frequency_distribution",
  channel_overlap: "channel_overlap",
  experian_matchback: "experian_matchback",
  first_party_matchback: "first_party_matchback",
  your_garage_intent: "your_garage_intent",
} as const;

export type WorkflowId = (typeof WORKFLOW_IDS)[keyof typeof WORKFLOW_IDS];

export type YourGarageIntentRow = {
  intent_tier: "High" | "Medium" | "Low";
  in_market_users: number;
  exposed_users: number;
  exposure_rate: number;
};

export type WorkflowRowMap = {
  daily_performance: DailyPerfRow;
  path_to_purchase: PathToPurchaseRow;
  frequency_distribution: FrequencyRow;
  channel_overlap: ChannelOverlapRow;
  experian_matchback: MatchbackRow;
  first_party_matchback: MatchbackRow;
  your_garage_intent: YourGarageIntentRow;
};

export type WorkflowDefinition<K extends WorkflowId> = {
  id: K;
  /** Relative path to the .sql template */
  sqlFile: string;
  /** Default bindings merged with caller-provided ones */
  defaultBindings?: AmcQueryParams["bindings"];
};

export const WORKFLOWS: { [K in WorkflowId]: WorkflowDefinition<K> } = {
  daily_performance: {
    id: "daily_performance",
    sqlFile: "workflows/daily_performance.sql",
  },
  path_to_purchase: {
    id: "path_to_purchase",
    sqlFile: "workflows/path_to_purchase.sql",
    defaultBindings: { max_path_length: 5 },
  },
  frequency_distribution: {
    id: "frequency_distribution",
    sqlFile: "workflows/frequency_distribution.sql",
  },
  channel_overlap: {
    id: "channel_overlap",
    sqlFile: "workflows/channel_overlap.sql",
  },
  experian_matchback: {
    id: "experian_matchback",
    sqlFile: "workflows/experian_matchback.sql",
    defaultBindings: { lookback_days: 30 },
  },
  first_party_matchback: {
    id: "first_party_matchback",
    sqlFile: "workflows/first_party_matchback.sql",
    defaultBindings: { lookback_days: 14 },
  },
  your_garage_intent: {
    id: "your_garage_intent",
    sqlFile: "workflows/your_garage_intent.sql",
  },
};
