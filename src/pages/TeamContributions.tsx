import React from 'react';
import { ArrowRight, BarChart3, Database, SearchCode, TerminalSquare, Users } from 'lucide-react';
import { SourceBadge } from '../components/common/SourceBadge';

interface MemberProfile {
  id: string;
  title: string;
  role: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
  summary: string;
  deliverables: string[];
  files: string[];
  connectsTo: string;
}

const MEMBERS: MemberProfile[] = [
  {
    id: 'member1',
    title: 'Member 1 · Database & Data Quality',
    role: 'Schema Discovery, Integrity & Business Definitions',
    icon: Database,
    accent: 'border-t-slate-700',
    summary:
      'Explored and documented the lending_sample PostgreSQL database (7 tables, 86 columns, 15 logical joins, no declared PK/FK constraints) and established data-quality rules.',
    deliverables: [
      'Database exploration & schema extraction (schema_columns.csv, table_row_counts.csv)',
      'Candidate key & 15 logical relationship analysis (no declared PG FK constraints)',
      'NULL-value checks (27 staff with NULL outlet_code, 1 staff with NULL manager_id)',
      'Validation SQL suite (Member1_Validation_Queries.sql)',
      'Business-rule definitions: Group & Individual payout filters, rupee vs crore units, daily overdue stock',
    ],
    files: [
      'Member1/Member1_Validation_Queries.sql',
      'Member1/schema_columns.csv',
      'Member1/table_row_counts.csv',
      'Member1/README.txt',
    ],
    connectsTo: 'Feeds verified schema metadata, join definitions, and domain gotchas into Member 3 artifacts.',
  },
  {
    id: 'member3',
    title: 'Member 3 · Deterministic Schema Retrieval',
    role: 'Zero-LLM Schema Linking, Join Graph & Rule Selection',
    icon: SearchCode,
    accent: 'border-t-teal-600',
    summary:
      'Built a deterministic Python retrieval engine using local JSON artifacts — requiring no LLM calls or live DB connection for core retrieval.',
    deliverables: [
      'Structured artifacts: schema_cards.json, glossary.json, value_index.json, join_graph.json, rules.json, examples.json',
      'Question normalization, weighted glossary matching & conservative fuzzy typo matching',
      'Case-aware categorical value linking & domain intent detection',
      'Join-graph expansion (bridge tables) & business-rule trigger selection',
      'Confidence scoring, full-schema fallback & 46-question retrieval benchmark + ablations',
    ],
    files: [
      'schema_retrieval/retriever.py',
      'schema_retrieval/selector.py',
      'schema_retrieval/join_graph.py',
      'schema_retrieval/value_lookup.py',
      'schema_retrieval/eval/run_eval.py',
    ],
    connectsTo: 'Supplies pruned, rule-enriched RetrievalContext to Member 2 prompts (~68% smaller context).',
  },
  {
    id: 'member2',
    title: 'Member 2 · SQL Generation & Execution',
    role: 'Gemini Prompting, SQLGlot Validation & Self-Correction',
    icon: TerminalSquare,
    accent: 'border-t-blue-600',
    summary:
      'Implemented the end-to-end PostgreSQL SQL generation, static safety validation, EXPLAIN dry run, read-only execution, and automatic error-feedback retry engine.',
    deliverables: [
      'Google Gemini API client with transient backoff & token tracking',
      'Context-aware SQL prompt design & markdown SQL extraction',
      'SQLGlot AST validator (single statement, SELECT/UNION-only, blocks DML/DDL)',
      'PostgreSQL EXPLAIN dry run & read-only execution (30s timeout, max 1,000 rows)',
      'Up to 3 error-feedback correction retries + full-schema escalation in pipeline.py',
    ],
    files: [
      'sql_generation/engine.py',
      'sql_generation/pipeline.py',
      'sql_generation/validator.py',
      'sql_generation/executor.py',
      'sql_generation/prompts.py',
      'sql_generation/llm_client.py',
    ],
    connectsTo: 'Consumes Member 3 RetrievalContext and executes safely against Member 1 schema.',
  },
  {
    id: 'member4',
    title: 'Member 4 · Evaluation & Integration',
    role: 'Benchmarking, Ablations, Testing & Regression Reporting',
    icon: BarChart3,
    accent: 'border-t-amber-500',
    summary:
      'Built the unified evaluation harness separating retrieval quality, historical SQL execution/reference agreement, and offline/mock test evidence.',
    deliverables: [
      'Adapter framework across Member 1, Member 2, Member 3 & integrated pipeline',
      'Baseline vs final comparisons & ablation analysis',
      'SQL execution success, latency, token usage & retry tracking',
      'Result comparator (+/-0.1 numeric tolerance, order-independent)',
      'Timestamped regression reports, security checks & team feedback artifacts',
    ],
    files: [
      'evaluation/runner.py',
      'evaluation/adapters/integrated_pipeline.py',
      'evaluation/metrics/retrieval_metrics.py',
      'evaluation/metrics/sql_metrics.py',
      'evaluation/comparison/result_comparator.py',
    ],
    connectsTo: 'Audits and benchmarks every module independently and end-to-end.',
  },
];

export const TeamContributions: React.FC = () => {
  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-blue-600" />
            <h2 className="text-lg font-bold text-slate-900">
              Team Contributions &amp; Module Ownership
            </h2>
          </div>
          <SourceBadge source="repository_artifact" extra="Documented module boundaries" />
        </div>
        <p className="mt-1 text-xs text-slate-600">
          Each of the four project members owns a distinct, testable layer of the Text-to-SQL system.
        </p>

        {/* Contribution Flow */}
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs font-medium text-slate-800">
          <span className="rounded bg-white px-2.5 py-1 shadow-2xs">1. Member 1 (Schema &amp; Rules)</span>
          <ArrowRight className="h-4 w-4 text-slate-400" />
          <span className="rounded bg-white px-2.5 py-1 shadow-2xs">2. Member 3 (Deterministic Retrieval)</span>
          <ArrowRight className="h-4 w-4 text-slate-400" />
          <span className="rounded bg-white px-2.5 py-1 shadow-2xs">3. Member 2 (Gemini + Validation + Execution)</span>
          <ArrowRight className="h-4 w-4 text-slate-400" />
          <span className="rounded bg-white px-2.5 py-1 shadow-2xs">4. Member 4 (Evaluation &amp; Integration)</span>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {MEMBERS.map((m) => {
          const Icon = m.icon;
          return (
            <section
              key={m.id}
              className={`rounded-lg border border-slate-200 border-t-2 ${m.accent} bg-white p-5 shadow-xs space-y-4`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">{m.title}</h3>
                  <div className="text-xs font-medium text-slate-500">{m.role}</div>
                </div>
                <Icon className="h-5 w-5 shrink-0 text-slate-600" />
              </div>

              <p className="text-xs leading-relaxed text-slate-600">{m.summary}</p>

              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Key Deliverables
                </div>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-700">
                  {m.deliverables.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              </div>

              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Primary Source Files
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {m.files.map((f) => (
                    <code
                      key={f}
                      className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-800"
                    >
                      {f}
                    </code>
                  ))}
                </div>
              </div>

              <div className="rounded-md border border-slate-100 bg-slate-50 p-2.5 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Integration: </span>
                {m.connectsTo}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
