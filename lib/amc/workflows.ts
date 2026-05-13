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
  polk_matchback: "polk_matchback",
  first_party_matchback: "first_party_matchback",
} as const;

export type WorkflowId = (typeof WORKFLOW_IDS)[keyof typeof WORKFLOW_IDS];

export type WorkflowRowMap = {
  daily_performance: DailyPerfRow;
  path_to_purchase: PathToPurchaseRow;
  frequency_distribution: FrequencyRow;
  channel_overlap: ChannelOverlapRow;
  polk_matchback: MatchbackRow;
  first_party_matchback: MatchbackRow;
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
  polk_matchback: {
    id: "polk_matchback",
    sqlFile: "workflows/polk_matchback.sql",
    defaultBindings: { lookback_days: 30 },
  },
  first_party_matchback: {
    id: "first_party_matchback",
    sqlFile: "workflows/first_party_matchback.sql",
    defaultBindings: { lookback_days: 14 },
  },
};
