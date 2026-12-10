import React, { useState } from 'react';
import { ArrowDown, ArrowRight, Info, Layers } from 'lucide-react';
import { SourceBadge } from '../components/common/SourceBadge';

interface ArchComponent {
  id: string;
  layer: 'data' | 'retrieval' | 'generation' | 'evaluation';
  name: string;
  member: string;
  file: string;
  does: string;
  why: string;
  input: string;
  output: string;
}

const ARCH_COMPONENTS: ArchComponent[] = [
  // Layer 1: Data Layer
  {
    id: 'pg-tables',
    layer: 'data',
    name: 'lending_sample PostgreSQL (7 Tables)',
    member: 'Member 1',
    file: 'Member1/schema_columns.csv',
    does: 'Stores microfinance operational data across 7 tables and 86 documented columns.',
    why: 'Provides the underlying operational source of truth without declared PK/FK constraints.',
    input: 'Read-only SQL queries via psycopg2 SSL connection',
    output: 'Tabular query results (capped at 1,000 rows, 30s timeout)',
  },
  {
    id: 'm1-validation',
    layer: 'data',
    name: 'Data Quality & Validation SQL',
    member: 'Member 1',
    file: 'Member1/Member1_Validation_Queries.sql',
    does: 'Verifies candidate keys, NULL staff exceptions (27 NULL outlet_code, 1 NULL manager_id), and workflow definitions.',
    why: 'Prevents LLM hallucinations on denormalized columns, rupee/crore units, and daily overdue stock.',
    input: 'lending_sample schema metadata & business definitions',
    output: 'Validated schema cards, join graph, and 15 domain rules',
  },
  // Layer 2: Retrieval Layer
  {
    id: 'norm-glossary',
    layer: 'retrieval',
    name: 'Normalization, Glossary & Fuzzy Match',
    member: 'Member 3',
    file: 'schema_retrieval/selector.py',
    does: 'Normalizes question text, matches weighted domain synonyms, and applies conservative fuzzy matching for typos.',
    why: 'Handles microfinance jargon (e.g., JLG -> group_loans, absenteeism -> staff_attendance) deterministically.',
    input: 'Raw natural-language question string',
    output: 'Normalized tokens, matched glossary terms, initial table scores',
  },
  {
    id: 'value-linking',
    layer: 'retrieval',
    name: 'Categorical Value Linking',
    member: 'Member 3',
    file: 'schema_retrieval/value_lookup.py',
    does: 'Resolves zone names, states, tiers, and stage values against value_index.json with case-sensitivity notes.',
    why: 'Ensures exact filter literals (e.g., individual_loans.zone UPPERCASE vs group_loans.zone_name Title Case).',
    input: 'Normalized question + value_index.json',
    output: 'List of ValueHint objects + boosted table scores',
  },
  {
    id: 'intent-join-rules',
    layer: 'retrieval',
    name: 'Intent Detection, Join Graph & Rules',
    member: 'Member 3',
    file: 'schema_retrieval/join_graph.py',
    does: 'Detects cross-loan/target/attendance intents, expands minimal join bridge tables, and selects triggered rules.',
    why: 'Maintains high recall across multi-table joins while cutting prompt context by ~68%.',
    input: 'Top-scored tables + join_graph.json + rules.json',
    output: 'Connected table set, join hints, domain rules, ranked examples',
  },
  {
    id: 'confidence-fallback',
    layer: 'retrieval',
    name: 'Confidence Scoring & Full-Schema Fallback',
    member: 'Member 3',
    file: 'schema_retrieval/retriever.py',
    does: 'Computes retrieval confidence; if insufficient, falls back to all 7 tables (fallback_full_schema).',
    why: 'Protects downstream SQL generation from missing tables on vague or out-of-vocabulary questions.',
    input: 'Table scores, matched signals, selected tables',
    output: 'RetrievalContext (mode, confidence, tables, rules, hints, debug)',
  },
  // Layer 3: SQL Generation Layer
  {
    id: 'prompt-gemini',
    layer: 'generation',
    name: 'Prompt Builder & Gemini Client',
    member: 'Member 2',
    file: 'sql_generation/prompts.py & llm_client.py',
    does: 'Formats retrieved schema cards, join hints, rules, value hints, and few-shot examples into a PostgreSQL prompt.',
    why: 'Focuses Gemini on only relevant schema & rules, reducing token usage and semantic errors.',
    input: 'Question + RetrievalContext',
    output: 'Raw LLM response + prompt/output token counts',
  },
  {
    id: 'sqlglot-validator',
    layer: 'generation',
    name: 'SQL Extraction & SQLGlot Validator',
    member: 'Member 2',
    file: 'sql_generation/validator.py',
    does: 'Extracts SQL from markdown fences, parses with SQLGlot, enforces 1 statement and SELECT/UNION-only.',
    why: 'Blocks syntax errors, multi-statement injection, and any INSERT/UPDATE/DELETE/DROP/ALTER.',
    input: 'Raw LLM text',
    output: 'ValidationResult (ok: bool, error: str | None)',
  },
  {
    id: 'explain-execute',
    layer: 'generation',
    name: 'EXPLAIN Dry Run & Read-Only Execution',
    member: 'Member 2',
    file: 'sql_generation/executor.py',
    does: 'Runs EXPLAIN first to catch bad columns/tables, then executes on a read-only 30s-timeout session (max 1,000 rows).',
    why: 'Prevents runaway queries and catches PostgreSQL runtime errors before returning results.',
    input: 'Validated SQL string',
    output: 'Columns + rows, or SQLExecutionError',
  },
  {
    id: 'retry-escalate',
    layer: 'generation',
    name: 'Error-Feedback Retry & Escalation',
    member: 'Member 2',
    file: 'sql_generation/engine.py & pipeline.py',
    does: 'Feeds failed SQL + error back to Gemini up to 3 retries; if still failing, escalates once to all 7 tables.',
    why: 'Recovers from minor dialect or column mistakes automatically without manual intervention.',
    input: 'Failed SQL + stage error message',
    output: 'SQLResult (attempts, retries_used, success, sql, rows)',
  },
  // Layer 4: Evaluation Layer
  {
    id: 'eval-retrieval',
    layer: 'evaluation',
    name: 'Retrieval Benchmark & Ablations',
    member: 'Member 3 & 4',
    file: 'schema_retrieval/eval/run_eval.py',
    does: 'Evaluates table recall/precision, exact set match, rule recall, value hit rate, and 7 ablation configurations.',
    why: 'Quantifies the impact of each deterministic retrieval component independently of LLM variance.',
    input: '46 labeled questions in eval_questions.json',
    output: 'schema_retrieval/eval/results.json & results.md',
  },
  {
    id: 'eval-sql',
    layer: 'evaluation',
    name: 'SQL Execution & Reference Comparison',
    member: 'Member 4 & 2',
    file: 'sql_generation/run_batch.py & evaluation/',
    does: 'Measures execution success, first-attempt rate, retries, latency, tokens, and +/-0.1 reference result agreement.',
    why: 'Separates syntactic execution reliability from semantic result agreement and tracks regressions.',
    input: 'Historical Gemini + PostgreSQL runs',
    output: 'baseline_run.json, honest_run3.json, Member 4 reports',
  },
];

const LAYER_META = [
  {
    key: 'data' as const,
    title: 'Layer 1 · Data & Documentation Layer',
    subtitle: 'Member 1 — PostgreSQL lending_sample schema, data quality & validation',
    badge: 'bg-slate-100 text-slate-800 border-slate-300',
  },
  {
    key: 'retrieval' as const,
    title: 'Layer 2 · Deterministic Schema Retrieval Layer',
    subtitle: 'Member 3 — Zero-LLM, zero-DB local artifact retrieval engine',
    badge: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  {
    key: 'generation' as const,
    title: 'Layer 3 · SQL Generation, Validation & Execution Layer',
    subtitle: 'Member 2 — Gemini + SQLGlot + EXPLAIN + Read-Only Postgres + Correction Loop',
    badge: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  {
    key: 'evaluation' as const,
    title: 'Layer 4 · Evaluation & Integration Layer',
    subtitle: 'Member 4 — Retrieval benchmarks, ablations, SQL execution & regression tracking',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
  },
];

const SEQUENCE_STEPS = [
  { from: 'User / UI', to: 'FastAPI (/api/query)', action: 'POST question', note: 'Validated input (1–1000 chars)' },
  { from: 'pipeline.py', to: 'schema_retrieval.retrieve', action: 'Deterministic context lookup', note: 'No LLM / no DB call' },
  { from: 'prompts.py', to: 'GeminiClient', action: 'Generate PostgreSQL SELECT', note: 'Injects schema cards, rules, joins, value hints' },
  { from: 'validator.py', to: 'SQLGlot AST', action: 'Parse & enforce read-only', note: 'Single SELECT/UNION; blocks DML/DDL' },
  { from: 'executor.py', to: 'PostgreSQL (read-only)', action: 'EXPLAIN dry run', note: 'Catches bad tables/columns before execution' },
  { from: 'executor.py', to: 'PostgreSQL (read-only)', action: 'Execute query', note: '30s statement_timeout, max 1,000 rows' },
  { from: 'engine.py', to: 'GeminiClient (on error)', action: 'Error-feedback retry (<=3)', note: 'Sends failed SQL + error; escalates to 7 tables if needed' },
  { from: 'FastAPI', to: 'SQL Workbench UI', action: 'Return SQLResult JSON', note: 'SQL, rows, attempts, tokens, latency, retrieval meta' },
];

export const Architecture: React.FC = () => {
  const [selected, setSelected] = useState<ArchComponent>(ARCH_COMPONENTS[2]);

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Four-Layer System Architecture</h2>
            <p className="mt-1 text-xs text-slate-600">
              Click any component block below to inspect its exact implementation file, inputs, outputs, and design rationale.
            </p>
          </div>
          <SourceBadge source="repository_artifact" extra="Verified against source" />
        </div>
      </div>

      {/* Interactive 4-Layer Diagram + Inspector */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          {LAYER_META.map((layer) => {
            const items = ARCH_COMPONENTS.filter((c) => c.layer === layer.key);
            return (
              <div
                key={layer.key}
                className="rounded-lg border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-slate-500" />
                    <h3 className="text-sm font-semibold text-slate-900">{layer.title}</h3>
                  </div>
                  <span className={`rounded border px-2 py-0.5 text-[11px] font-medium ${layer.badge}`}>
                    {layer.subtitle}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {items.map((comp) => {
                    const isSelected = selected.id === comp.id;
                    return (
                      <button
                        key={comp.id}
                        type="button"
                        onClick={() => setSelected(comp)}
                        className={`rounded-md border p-3 text-left transition ${
                          isSelected
                            ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600/20'
                            : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900">{comp.name}</span>
                          <span className="shrink-0 rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                            {comp.member}
                          </span>
                        </div>
                        <div className="mt-1 font-mono text-[11px] text-slate-500">{comp.file}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Component Detail Inspector */}
        <div className="xl:col-span-1">
          <div className="sticky top-22 rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600">
              <Info className="h-4 w-4" />
              Component Inspector
            </div>
            <h3 className="mt-2 text-base font-bold text-slate-900">{selected.name}</h3>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                Owner: {selected.member}
              </span>
              <code className="rounded bg-slate-900 px-2 py-0.5 text-xs text-teal-300">
                {selected.file}
              </code>
            </div>

            <dl className="mt-4 space-y-3 text-xs">
              <div>
                <dt className="font-semibold text-slate-700">What it does</dt>
                <dd className="mt-0.5 leading-relaxed text-slate-600">{selected.does}</dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-700">Why it exists</dt>
                <dd className="mt-0.5 leading-relaxed text-slate-600">{selected.why}</dd>
              </div>
              <div className="rounded-md border border-slate-100 bg-slate-50 p-2.5">
                <dt className="font-semibold text-slate-700">Input</dt>
                <dd className="mt-0.5 font-mono text-[11px] text-slate-600">{selected.input}</dd>
              </div>
              <div className="rounded-md border border-slate-100 bg-slate-50 p-2.5">
                <dt className="font-semibold text-slate-700">Output</dt>
                <dd className="mt-0.5 font-mono text-[11px] text-slate-600">{selected.output}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {/* Sequence Diagram */}
      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="text-base font-semibold text-slate-900">
          Request Execution Sequence
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Step-by-step lifecycle of a natural-language question through retrieval, validation, dry-run, execution, and retry.
        </p>

        <div className="mt-4 space-y-2.5">
          {SEQUENCE_STEPS.map((step, idx) => (
            <div
              key={idx}
              className="flex flex-col gap-2 rounded-md border border-slate-200 bg-slate-50/70 p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 font-mono text-[11px] font-semibold text-white">
                  {idx + 1}
                </span>
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="font-semibold text-slate-900">{step.from}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-blue-600" />
                  <span className="font-semibold text-teal-700">{step.to}</span>
                  <span className="text-slate-400">·</span>
                  <span className="font-medium text-slate-700">{step.action}</span>
                </div>
              </div>
              <div className="pl-8 text-[11px] text-slate-500 sm:pl-0 sm:text-right">
                {step.note}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500">
          <ArrowDown className="h-3.5 w-3.5 text-teal-600" />
          <span>
            If all 4 attempts (1 initial + 3 retries) fail in <code className="rounded bg-slate-100 px-1">scored_retrieval</code>,{' '}
            <code className="rounded bg-slate-100 px-1">pipeline.py</code> escalates once to all 7 tables (<code className="rounded bg-slate-100 px-1">baseline_full_schema</code>).
          </span>
        </div>
      </section>
    </div>
  );
};
