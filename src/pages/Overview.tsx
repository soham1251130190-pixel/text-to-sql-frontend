import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Database,
  FileWarning,
  SearchCode,
  TerminalSquare,
} from 'lucide-react';
import { MetricCard } from '../components/common/MetricCard';
import { SourceBadge } from '../components/common/SourceBadge';
import { api } from '../services/api';
import type {
  DatabaseSchemaResponse,
  RelationshipsResponse,
  RetrievalEvaluationResponse,
  RulesResponse,
  SQLEvaluationResponse,
} from '../types/api';

interface PipelineStage {
  id: string;
  label: string;
  owner: string;
  route: string;
  summary: string;
  module: string;
}

const PIPELINE_STAGES: PipelineStage[] = [
  {
    id: 'question',
    label: 'User Question',
    owner: 'Input',
    route: '/sql-workbench',
    summary: 'Natural-language operational question about loans, targets, attendance, or overdue metrics.',
    module: 'UI / API',
  },
  {
    id: 'normalize',
    label: 'Question Normalization',
    owner: 'Member 3',
    route: '/retrieval',
    summary: 'Lowercases, strips punctuation, normalizes whitespace, and tokenizes the query.',
    module: 'schema_retrieval/selector.py',
  },
  {
    id: 'retrieve',
    label: 'Schema Retrieval',
    owner: 'Member 3',
    route: '/retrieval',
    summary: 'Weighted glossary, column matching, conservative fuzzy matching, value linking, and intent detection.',
    module: 'schema_retrieval/retriever.py',
  },
  {
    id: 'context',
    label: 'Tables + Joins + Rules',
    owner: 'Member 3',
    route: '/database',
    summary: 'Expands join graph, selects triggered domain rules, ranks few-shot examples, and checks confidence.',
    module: 'schema_retrieval/join_graph.py',
  },
  {
    id: 'gemini',
    label: 'Gemini SQL Generation',
    owner: 'Member 2',
    route: '/sql-workbench',
    summary: 'Formats prompt with retrieved schema + rules and calls Google Gemini to generate PostgreSQL SQL.',
    module: 'sql_generation/prompts.py',
  },
  {
    id: 'validate',
    label: 'SQL Validation',
    owner: 'Member 2',
    route: '/architecture',
    summary: 'SQLGlot parses SQL, enforces single statement, SELECT-only, and blocks mutating operations.',
    module: 'sql_generation/validator.py',
  },
  {
    id: 'explain',
    label: 'EXPLAIN Dry Run',
    owner: 'Member 2',
    route: '/architecture',
    summary: 'Runs PostgreSQL EXPLAIN on a read-only connection to catch column/table/syntax errors.',
    module: 'sql_generation/executor.py',
  },
  {
    id: 'execute',
    label: 'PostgreSQL Execution',
    owner: 'Member 2',
    route: '/sql-workbench',
    summary: 'Executes query in a read-only session with 30s statement timeout and 1,000 row cap.',
    module: 'schema_retrieval/db.py',
  },
  {
    id: 'correct',
    label: 'Automatic Correction',
    owner: 'Member 2',
    route: '/sql-workbench',
    summary: 'On failure, sends error + failed SQL back to Gemini (up to 3 retries), plus full-schema escalation.',
    module: 'sql_generation/engine.py',
  },
  {
    id: 'output',
    label: 'Final SQL + Results',
    owner: 'Output',
    route: '/sql-workbench',
    summary: 'Returns SQL, columns, rows, latency, token counts, retries, and retrieval metadata.',
    module: 'sql_generation/models.py',
  },
];

export const Overview: React.FC = () => {
  const navigate = useNavigate();
  const [schema, setSchema] = useState<DatabaseSchemaResponse | null>(null);
  const [rels, setRels] = useState<RelationshipsResponse | null>(null);
  const [rules, setRules] = useState<RulesResponse | null>(null);
  const [retEval, setRetEval] = useState<RetrievalEvaluationResponse | null>(null);
  const [sqlEval, setSqlEval] = useState<SQLEvaluationResponse | null>(null);
  const [selectedStage, setSelectedStage] = useState<PipelineStage>(PIPELINE_STAGES[2]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.getDatabaseSchema(),
      api.getDatabaseRelationships(),
      api.getBusinessRules(),
      api.getRetrievalEvaluation(),
      api.getSqlGenerationEvaluation(),
    ])
      .then(([s, r, ru, re, se]) => {
        if (!active) return;
        setSchema(s);
        setRels(r);
        setRules(ru);
        setRetEval(re);
        setSqlEval(se);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load repository metrics');
      });
    return () => {
      active = false;
    };
  }, []);

  const finalAll = retEval?.results.splits?.all?.final;
  const baselineAll = retEval?.results.splits?.all?.baseline;
  const totalEvalQuestions = retEval?.results.question_counts?.total;
  const sqlFinalSummary = sqlEval?.runs.final.summary;
  const sqlBaselineSummary = sqlEval?.runs.baseline.summary;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                Microfinance Analytics Platform
              </span>
              <SourceBadge source="repository_artifact" />
            </div>
            <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">
              Retrieval-Augmented Text-to-SQL for Microfinance Operations
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              An intelligent query-generation pipeline that combines deterministic schema
              retrieval, LLM-based SQL generation, query validation, execution, and evaluation
              over the <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">lending_sample</code> PostgreSQL schema.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/retrieval"
              className="inline-flex items-center gap-1.5 rounded-md bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-teal-700"
            >
              <SearchCode className="h-4 w-4" />
              Open Retrieval Lab
            </Link>
            <Link
              to="/sql-workbench"
              className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
            >
              <TerminalSquare className="h-4 w-4" />
              SQL Workbench
            </Link>
          </div>
        </div>
        {error && (
          <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            Backend API unavailable ({error}). Start the FastAPI server to inspect live artifacts.
          </div>
        )}
      </section>

      {/* Key Metrics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <MetricCard
          label="Database Tables"
          value={schema ? schema.table_count : '7'}
          subtext="lending_sample.public"
          source="repository_artifact"
          accent="blue"
        />
        <MetricCard
          label="Documented Columns"
          value={schema ? schema.column_count : '86'}
          subtext="With units & gotchas"
          source="repository_artifact"
          accent="blue"
        />
        <MetricCard
          label="Logical Joins"
          value={rels ? rels.relationship_count : '15'}
          subtext="No declared PG FKs"
          source="repository_artifact"
          accent="slate"
        />
        <MetricCard
          label="Business Rules"
          value={rules ? rules.rule_count : '15'}
          subtext="Domain & formula rules"
          source="repository_artifact"
          accent="teal"
        />
        <MetricCard
          label="Retrieval Eval Set"
          value={totalEvalQuestions ?? '46'}
          subtext="sample (10), dev (18), held_out (18)"
          source="repository_artifact"
          accent="teal"
        />
        <MetricCard
          label="Context Reduction"
          value={finalAll ? `${finalAll.context_reduction_pct.toFixed(1)}%` : '67.9%'}
          subtext={
            finalAll && baselineAll
              ? `${Math.round(baselineAll.avg_approx_tokens).toLocaleString()} -> ${Math.round(finalAll.avg_approx_tokens).toLocaleString()} approx tokens`
              : 'Approx chars/4 tokens'
          }
          source="repository_artifact"
          accent="teal"
        />
      </section>

      {/* Interactive Project Pipeline */}
      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              End-to-End Query Pipeline
            </h3>
            <p className="text-xs text-slate-500">
              Click any stage to inspect its implementation module or navigate directly to its workspace.
            </p>
          </div>
          <Link
            to="/architecture"
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
          >
            Full Architecture Diagram <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {PIPELINE_STAGES.map((stage, idx) => {
            const isSelected = selectedStage.id === stage.id;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => setSelectedStage(stage)}
                className={`group flex flex-col justify-between rounded-md border p-3 text-left transition ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600/20'
                    : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-slate-400">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                    {stage.owner}
                  </span>
                </div>
                <div className="mt-2 text-xs font-semibold text-slate-900">{stage.label}</div>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-md border border-slate-200 bg-slate-50 p-4">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-900">{selectedStage.label}</span>
              <code className="rounded bg-slate-200 px-1.5 py-0.5 text-xs text-slate-700">
                {selectedStage.module}
              </code>
            </div>
            <p className="mt-1 text-xs text-slate-600">{selectedStage.summary}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate(selectedStage.route)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            Inspect in {selectedStage.route} <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      {/* Four System Components */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Link
          to="/database"
          className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs transition hover:border-blue-300"
        >
          <Database className="h-5 w-5 text-blue-600" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900">
            Member 1 · Database &amp; Data Quality
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            7 PostgreSQL tables, 86 columns, 15 logical joins, candidate keys, NULL exceptions, and validation SQL.
          </p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-blue-600">
            Explore Database <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        <Link
          to="/sql-workbench"
          className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs transition hover:border-blue-300"
        >
          <TerminalSquare className="h-5 w-5 text-blue-600" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900">
            Member 2 · SQL Generation Engine
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Gemini API generation, SQLGlot read-only validation, EXPLAIN dry run, and 3-retry error-feedback loop.
          </p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-blue-600">
            Open SQL Workbench <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        <Link
          to="/retrieval"
          className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs transition hover:border-teal-300"
        >
          <SearchCode className="h-5 w-5 text-teal-600" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900">
            Member 3 · Deterministic Retrieval
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Zero-LLM deterministic schema linking, fuzzy matching, value lookup, join-graph expansion, and rule selection.
          </p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-teal-600">
            Try Retrieval Lab <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        <Link
          to="/evaluation"
          className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs transition hover:border-blue-300"
        >
          <BarChart3 className="h-5 w-5 text-blue-600" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900">
            Member 4 · Evaluation &amp; Integration
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Ablations, baseline comparisons, latency &amp; token tracking, and strict separation of retrieval vs SQL execution.
          </p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-blue-600">
            View Evaluation Center <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      </section>

      {/* Evaluation Snapshot & Recent Insights */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Schema Retrieval Benchmark Snapshot */}
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Schema Retrieval Benchmark ({totalEvalQuestions ?? 46} Questions)
            </h3>
            <SourceBadge source="repository_artifact" extra="results.json" />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Measures table/rule/value retrieval quality — not SQL answer accuracy.
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 font-medium">Metric</th>
                  <th className="py-2 text-right font-medium">Baseline (All 7)</th>
                  <th className="py-2 text-right font-medium">Final Retriever</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                <tr>
                  <td className="py-2 font-medium">Table Recall</td>
                  <td className="py-2 text-right font-mono">
                    {baselineAll ? `${(baselineAll.table_recall * 100).toFixed(1)}%` : '100.0%'}
                  </td>
                  <td className="py-2 text-right font-mono font-semibold text-teal-700">
                    {finalAll ? `${(finalAll.table_recall * 100).toFixed(1)}%` : '99.3%'}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 font-medium">Table Precision</td>
                  <td className="py-2 text-right font-mono">
                    {baselineAll ? `${(baselineAll.table_precision * 100).toFixed(1)}%` : '26.1%'}
                  </td>
                  <td className="py-2 text-right font-mono font-semibold text-teal-700">
                    {finalAll ? `${(finalAll.table_precision * 100).toFixed(1)}%` : '93.5%'}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 font-medium">Exact Table Set Match</td>
                  <td className="py-2 text-right font-mono">
                    {baselineAll ? `${(baselineAll.exact_set_match * 100).toFixed(1)}%` : '0.0%'}
                  </td>
                  <td className="py-2 text-right font-mono font-semibold text-teal-700">
                    {finalAll ? `${(finalAll.exact_set_match * 100).toFixed(1)}%` : '82.6%'}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 font-medium">Rule Recall</td>
                  <td className="py-2 text-right font-mono">
                    {baselineAll ? `${(baselineAll.rule_recall * 100).toFixed(1)}%` : '100.0%'}
                  </td>
                  <td className="py-2 text-right font-mono font-semibold text-teal-700">
                    {finalAll ? `${(finalAll.rule_recall * 100).toFixed(1)}%` : '98.4%'}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 font-medium">Avg Tables Returned</td>
                  <td className="py-2 text-right font-mono">
                    {baselineAll ? baselineAll.avg_tables_returned.toFixed(2) : '7.00'}
                  </td>
                  <td className="py-2 text-right font-mono font-semibold text-teal-700">
                    {finalAll ? finalAll.avg_tables_returned.toFixed(2) : '2.02'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Historical Gemini SQL Evaluation Snapshot */}
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Historical SQL-Generation Evaluation (10 Sample Questions)
            </h3>
            <SourceBadge source="historical_evaluation" extra="honest_run3.json" />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Historical Gemini + PostgreSQL run. Reference match uses +/-0.1 tolerance and ignores row order/column aliases.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-md border border-slate-100 bg-slate-50 p-3">
              <div className="text-[11px] font-medium text-slate-500">Execution Success</div>
              <div className="mt-1 text-lg font-bold text-slate-900">
                {sqlFinalSummary
                  ? `${(sqlFinalSummary.execution_success_rate * 100).toFixed(0)}%`
                  : '100%'}
              </div>
              <div className="text-[11px] text-slate-500">10 / 10 executed</div>
            </div>
            <div className="rounded-md border border-slate-100 bg-slate-50 p-3">
              <div className="text-[11px] font-medium text-slate-500">Reference Match</div>
              <div className="mt-1 text-lg font-bold text-blue-700">
                {sqlFinalSummary
                  ? `${(sqlFinalSummary.reference_match_rate * 100).toFixed(0)}%`
                  : '80%'}
              </div>
              <div className="text-[11px] text-slate-500">
                vs {sqlBaselineSummary ? `${(sqlBaselineSummary.reference_match_rate * 100).toFixed(0)}%` : '40%'} baseline
              </div>
            </div>
            <div className="rounded-md border border-slate-100 bg-slate-50 p-3">
              <div className="text-[11px] font-medium text-slate-500">Median Latency</div>
              <div className="mt-1 text-lg font-bold text-slate-900">
                {sqlFinalSummary ? `${sqlFinalSummary.median_latency_s.toFixed(2)}s` : '2.75s'}
              </div>
              <div className="text-[11px] text-slate-500">
                avg {sqlFinalSummary ? `${sqlFinalSummary.avg_latency_s.toFixed(2)}s` : '3.14s'}
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <FileWarning className="h-4 w-4 text-amber-500" />
              Known Retrieval Failure Cases ({retEval?.results.failures.length ?? 2} in held_out)
            </div>
            {(retEval?.results.failures ?? []).map((f) => (
              <div
                key={f.id}
                className="rounded border border-amber-200/80 bg-amber-50/50 px-3 py-2 text-xs text-slate-700"
              >
                <span className="font-mono font-semibold text-amber-900">{f.id}</span> ({f.cause}):{' '}
                {f.question}
              </div>
            ))}
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />
              <span>
                Caveat: Retrieval questions were domain-authored; unseen grading queries may score lower.
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
