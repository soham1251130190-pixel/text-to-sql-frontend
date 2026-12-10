export interface HealthStatus {
  status: string;
  api_available: boolean;
  retrieval_available: boolean;
  gemini_configured: boolean;
  db_configured: boolean;
  query_execution_available: boolean;
  missing_config: string[];
  db_env_file_present: boolean;
}

export interface ColumnSpec {
  name: string;
  type: string;
  nullable: boolean;
  meaning: string;
  unit: string | null;
  gotchas: string[];
  is_key: boolean;
}

export interface TableCard {
  name: string;
  description: string;
  columns: ColumnSpec[];
  key_columns: string[];
  keywords: string[];
  estimated_rows: number | null;
  column_count: number;
}

export interface DataQualityFinding {
  table: string;
  column: string;
  null_count: number;
  status: string;
  summary: string;
}

export interface DatabaseSchemaResponse {
  database_name: string;
  schema_name: string;
  schema_source: string;
  table_count: number;
  column_count: number;
  total_estimated_rows: number;
  row_count_source: string;
  has_declared_constraints: boolean;
  data_quality_findings?: DataQualityFinding[];
  tables: Record<string, TableCard>;
}

export interface JoinEdge {
  from_table: string;
  from_column: string;
  to_table: string;
  to_column: string;
  on: string;
  relationship: string;
  is_primary: boolean;
  notes: string;
}

export interface RelationshipsResponse {
  relationship_count: number;
  declared_in_postgres: boolean;
  source: string;
  edges: JoinEdge[];
}

export interface BusinessRule {
  id: string;
  category: string;
  text: string;
  trigger_keywords: string[];
  related_tables: string[];
  formula_template: string | null;
}

export interface RulesResponse {
  rule_count: number;
  categories: string[];
  source: string;
  rules: BusinessRule[];
}

export interface JoinHint {
  from_table: string;
  to_table: string;
  on: string;
  relationship: string;
  notes: string;
}

export interface ValueHint {
  query_term: string;
  matched_value: string;
  table: string;
  column: string;
  canonical_value: string;
  case_note: string;
}

export interface ExampleSpec {
  id: string;
  difficulty: 'easy' | 'medium' | 'hard';
  question: string;
  sql: string;
  tables_used: string[];
  rules_applied: string[];
  row_count: number | null;
  execution_verified: boolean;
  answers_verified: boolean;
}

export interface RetrievalDebug {
  mode: string;
  table_count: number;
  rule_count: number;
  example_count: number;
  value_hint_count: number;
  join_hint_count: number;
  table_scores: Record<string, number>;
  selected_tables_before_join: string[];
  bridge_tables_added: string[];
  intent_flags: string[];
  fallback_reason: string | null;
  column_prune_enabled: boolean;
  normalized_question: string;
}

export interface RetrievalContext {
  question: string;
  tables: TableCard[];
  join_hints: JoinHint[];
  rules: BusinessRule[];
  value_hints: ValueHint[];
  examples: ExampleSpec[];
  confidence: number;
  debug: RetrievalDebug;
  scores: Record<string, number>;
}

export interface RetrieveApiResponse {
  source: string;
  latency_ms: number;
  approx_tokens: number;
  token_approximation_note: string;
  result: RetrievalContext;
}

export interface SQLAttempt {
  sql: string;
  stage: 'validation' | 'dry_run' | 'execution' | 'ok';
  error: string | null;
}

export interface SQLRetrievalMeta {
  mode: string;
  confidence: number;
  low_confidence: boolean;
  tables: string[];
  escalated: boolean;
  first_round_tables?: string[];
  columns_by_table?: Record<string, string[]>;
  join_hints?: Array<{ on: string; relationship: string; notes: string }>;
  rules?: Array<{ id: string; category: string; text: string }>;
  value_hints?: Array<{
    query_term: string;
    table: string;
    column: string;
    canonical_value: string;
  }>;
  intent_flags?: string[];
  bridge_tables_added?: string[];
}

export interface NaturalAnswer {
  text: string | null;
  type: 'single_value' | 'single_row' | 'table' | 'empty' | 'error';
  row_count: number;
  truncated: boolean;
  error_summary?: string;
}

export interface SQLResult {
  question: string;
  success: boolean;
  sql: string | null;
  columns: string[];
  rows: unknown[][];
  error: string | null;
  attempts: SQLAttempt[];
  retries_used: number;
  llm_calls: number;
  prompt_tokens: number;
  output_tokens: number;
  latency_s: number;
  retrieval: SQLRetrievalMeta;
}

export interface QueryApiResponse {
  source: string;
  answer?: NaturalAnswer;
  result: SQLResult;
}

export interface SplitMetricBlock {
  avg_approx_tokens: number;
  avg_tables_returned: number;
  context_reduction_pct: number;
  count: number;
  exact_set_match: number;
  rule_precision?: number;
  rule_recall: number;
  table_precision: number;
  table_recall: number;
  value_hint_hit_rate: number;
  value_hint_precision?: number;
  zero_miss_table_rate: number;
}

export interface RetrievalEvalResults {
  question_counts: Record<string, number>;
  optimism_caveat: string;
  token_approximation_note: string;
  splits: Record<string, Record<string, SplitMetricBlock>>;
  by_question_type: Record<string, SplitMetricBlock>;
  ablations: Record<string, Record<string, SplitMetricBlock>>;
  failure_breakdown: Record<string, number>;
  failures: Array<{
    id: string;
    split: string;
    cause: string;
    missed_tables: string[];
    missed_rules: string[];
    question: string;
  }>;
  per_question_final: Array<{
    id: string;
    split: string;
    difficulty: string;
    question_type: string;
    question: string;
    gold_tables: string[];
    predicted_tables: string[];
    table_recall: number;
    table_precision: number;
    exact_set_match: number;
    rule_recall: number;
    approx_tokens: number;
    mode: string;
    confidence: number;
  }>;
}

export interface RetrievalEvaluationResponse {
  source: string;
  artifact_path: string;
  results: RetrievalEvalResults;
  questions: Array<{
    id: string;
    split: string;
    difficulty: string;
    question_type: string;
    question: string;
    gold_tables: string[];
    gold_rules: string[];
  }>;
}

export interface SQLEvalRun {
  dry_run: boolean;
  own_example_excluded: boolean;
  summary: {
    questions: number;
    execution_success_rate: number;
    first_try_success_rate: number;
    recovered_by_correction: number;
    escalated_to_full_schema: number;
    avg_retries: number;
    avg_tokens: number;
    avg_latency_s: number;
    median_latency_s: number;
    reference_match_rate: number;
    reference_match_n: number;
    by_difficulty: Record<string, { n: number; success_rate: number }>;
  };
  results: Array<{
    id: string;
    split: string;
    difficulty: string;
    question_type: string;
    question: string;
    success: boolean;
    sql: string;
    error: string | null;
    retries_used: number;
    failed_stages: string[];
    llm_calls: number;
    prompt_tokens: number;
    output_tokens: number;
    latency_s: number;
    retrieval_mode: string;
    retrieval_confidence: number | null;
    escalated: boolean;
    tables_retrieved: string[];
    gold_tables: string[];
    table_recall: number;
    result_matches_reference: boolean;
    row_count: number;
  }>;
}

export interface SQLEvaluationResponse {
  source: string;
  disclaimer: string;
  runs: {
    baseline: SQLEvalRun;
    tuned_before: SQLEvalRun;
    final: SQLEvalRun;
  };
}

export interface TestingEvidenceResponse {
  source: string;
  available: boolean;
  latest_run_id: string | null;
  combined_metrics?: Record<string, unknown>;
  member1_metrics?: Record<string, unknown>;
  member2_metrics?: Record<string, unknown>;
  member3_metrics?: Record<string, unknown>;
  environment_metadata?: Record<string, unknown>;
  run_manifest?: Record<string, unknown>;
}
