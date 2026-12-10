import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Play,
  SearchCode,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SourceBadge } from '../components/common/SourceBadge';
import { SqlCodeBlock } from '../components/common/SqlCodeBlock';
import { api } from '../services/api';
import type { RetrieveApiResponse } from '../types/api';

const EXAMPLE_QUESTIONS = [
  'How many group loans were paid out in June 2026?',
  'What was the individual loan payout in July in crores?',
  'Attendance percentage by cluster in June?',
  'Which outlets had overdue rates above 1.5% at the end of July?',
  'Compare group and individual payouts by month.',
  "Deccan's month-to-date group-loan achievement as of 15 July.",
  'Rank zones by total attainment across both group and individual lending.',
];

type InspectorTab =
  | 'tables'
  | 'columns'
  | 'joins'
  | 'rules'
  | 'values'
  | 'examples'
  | 'debug'
  | 'json';

export const RetrievalLab: React.FC = () => {
  const [question, setQuestion] = useState(EXAMPLE_QUESTIONS[0]);
  const [data, setData] = useState<RetrieveApiResponse | null>(null);
  const [baselineData, setBaselineData] = useState<RetrieveApiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<InspectorTab>('tables');

  const analyze = async (q: string = question, includeBaseline = false) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    try {
      if (includeBaseline) {
        const [res, base] = await Promise.all([
          api.retrieve(trimmed, 'default'),
          api.retrieve(trimmed, 'baseline'),
        ]);
        setData(res);
        setBaselineData(base);
      } else {
        const res = await api.retrieve(trimmed, 'default');
        setData(res);
        setBaselineData(null);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Retrieval request failed');
    } finally {
      setLoading(false);
    }
  };

  const ctx = data?.result ?? null;
  const selectedNames = new Set(ctx?.tables.map((t) => t.name) ?? []);
  const bridgeNames = new Set(ctx?.debug.bridge_tables_added ?? []);

  const scoreChartData = ctx
    ? Object.entries(ctx.debug.table_scores)
        .map(([table, score]) => ({
          table,
          score: Number(score.toFixed(3)),
          selected: selectedNames.has(table),
          isBridge: bridgeNames.has(table),
        }))
        .sort((a, b) => b.score - a.score)
    : [];

  return (
    <div className="space-y-6">
      {/* Query Input */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SearchCode className="h-5 w-5 text-teal-600" />
            <h2 className="text-lg font-bold text-slate-900">
              Deterministic Schema Retrieval Lab
            </h2>
          </div>
          <SourceBadge source="offline_retrieval" extra="schema_retrieval.retrieve(question)" />
        </div>
        <p className="mt-1 text-xs text-slate-600">
          Executes Member 3&apos;s Python retriever directly against local JSON artifacts — zero LLM calls and zero database connections required.
        </p>

        <div className="mt-4">
          <textarea
            rows={2}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a business question to inspect schema retrieval..."
            className="w-full rounded-md border border-slate-300 p-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={loading || !question.trim()}
              onClick={() => analyze(question, false)}
              className="inline-flex items-center gap-1.5 rounded-md bg-teal-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-teal-700 disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              Analyze Question
            </button>
            <button
              type="button"
              disabled={loading || !question.trim()}
              onClick={() => analyze(question, true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Compare vs Baseline (All 7)
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                const vague = 'Show me overall monthly summary';
                setQuestion(vague);
                void analyze(vague, false);
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 transition hover:bg-amber-100"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Test Low-Confidence Fallback
            </button>
          </div>
          {data && (
            <div className="font-mono text-xs text-slate-500">
              {data.latency_ms} ms · ~{data.approx_tokens.toLocaleString()} approx tokens
              {baselineData && (
                <span className="ml-2 font-semibold text-teal-700">
                  (
                  {(
                    ((baselineData.approx_tokens - data.approx_tokens) /
                      baselineData.approx_tokens) *
                    100
                  ).toFixed(1)}
                  % reduction vs {baselineData.approx_tokens.toLocaleString()} baseline)
                </span>
              )}
            </div>
          )}
        </div>

        <div className="mt-4 border-t border-slate-100 pt-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Example Business Questions
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {EXAMPLE_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => {
                  setQuestion(q);
                  void analyze(q, false);
                }}
                className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-left text-[11px] text-slate-700 transition hover:border-teal-300 hover:bg-teal-50"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {!ctx && !loading && (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          Click <strong>Analyze Question</strong> or pick an example question above to inspect the deterministic retrieval stages.
        </div>
      )}

      {ctx && (
        <>
          {/* Retrieval Stages Overview */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Left: Normalization, Intent, Confidence, Mode */}
            <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-semibold text-slate-900">
                Pipeline Stage Diagnostics
              </h3>

              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-500">
                  1. Normalized Question
                </div>
                <div className="mt-1 rounded bg-slate-100 p-2 font-mono text-xs text-slate-800">
                  {ctx.debug.normalized_question || '(empty)'}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-500">
                  2. Detected Intent Flags ({ctx.debug.intent_flags.length})
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {ctx.debug.intent_flags.length > 0 ? (
                    ctx.debug.intent_flags.map((flag) => (
                      <span
                        key={flag}
                        className="rounded border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-medium text-blue-800"
                      >
                        {flag}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400">No special intent flags</span>
                  )}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-500">
                  3. Table Selection &amp; Join Expansion
                </div>
                <div className="mt-1.5 space-y-1.5 text-xs">
                  <div>
                    <span className="text-slate-500">Before join: </span>
                    {ctx.debug.selected_tables_before_join.map((t) => (
                      <span
                        key={t}
                        className="mr-1 inline-block rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-800"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                  <div>
                    <span className="text-slate-500">Bridge tables added: </span>
                    {ctx.debug.bridge_tables_added.length > 0 ? (
                      ctx.debug.bridge_tables_added.map((t) => (
                        <span
                          key={t}
                          className="mr-1 inline-block rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-amber-900"
                        >
                          +{t} (bridge)
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-400">None</span>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase text-slate-500">
                  <span>4. Confidence &amp; Mode</span>
                  <span className="font-mono text-slate-900">
                    {(ctx.confidence * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all ${
                      ctx.confidence >= 0.7
                        ? 'bg-teal-600'
                        : ctx.confidence >= 0.5
                          ? 'bg-blue-600'
                          : 'bg-amber-500'
                    }`}
                    style={{ width: `${Math.round(ctx.confidence * 100)}%` }}
                  />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[11px] font-semibold ${
                      ctx.debug.mode === 'scored_retrieval'
                        ? 'bg-teal-50 text-teal-800'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {ctx.debug.mode === 'scored_retrieval' ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <AlertCircle className="h-3.5 w-3.5" />
                    )}
                    {ctx.debug.mode}
                  </span>
                  {ctx.debug.fallback_reason && (
                    <span className="text-[11px] text-amber-800">
                      Reason: {ctx.debug.fallback_reason}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Table Relevance Bar Chart */}
            <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Table Relevance Scores
                  </h3>
                  <p className="text-xs text-slate-500">
                    Teal = selected directly · Amber = added as join bridge · Slate = not selected
                  </p>
                </div>
                <div className="text-xs text-slate-600">
                  {ctx.debug.table_count} tables · {ctx.debug.rule_count} rules ·{' '}
                  {ctx.debug.value_hint_count} value hints · {ctx.debug.example_count} examples
                </div>
              </div>

              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={scoreChartData}
                    layout="vertical"
                    margin={{ left: 20, right: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis
                      dataKey="table"
                      type="category"
                      width={125}
                      tick={{ fontSize: 11, fontFamily: 'JetBrains Mono' }}
                    />
                    <Tooltip />
                    <Bar dataKey="score" radius={[0, 4, 4, 0]}>
                      {scoreChartData.map((entry) => (
                        <Cell
                          key={entry.table}
                          fill={
                            entry.isBridge
                              ? '#d97706'
                              : entry.selected
                                ? '#0d9488'
                                : '#cbd5e1'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Retrieved Context Inspector */}
          <section className="rounded-lg border border-slate-200 bg-white shadow-xs">
            <div className="flex flex-wrap gap-1 border-b border-slate-200 px-4 pt-3">
              {(
                [
                  ['tables', `Tables (${ctx.tables.length})`],
                  [
                    'columns',
                    `Columns (${ctx.tables.reduce((acc, t) => acc + t.columns.length, 0)})`,
                  ],
                  ['joins', `Join Hints (${ctx.join_hints.length})`],
                  ['rules', `Rules (${ctx.rules.length})`],
                  ['values', `Value Hints (${ctx.value_hints.length})`],
                  ['examples', `Examples (${ctx.examples.length})`],
                  ['debug', 'Debug Info'],
                  ['json', 'Raw JSON'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`border-b-2 px-3 py-2 text-xs font-medium transition ${
                    activeTab === key
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="p-5">
              {activeTab === 'tables' && (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {ctx.tables.map((t) => (
                    <div
                      key={t.name}
                      className="rounded-md border border-slate-200 bg-slate-50/70 p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-sm font-bold text-slate-900">
                          {t.name}
                        </span>
                        <span className="rounded bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-800">
                          score: {(ctx.scores[t.name] ?? 0).toFixed(2)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-600">{t.description}</p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {t.key_columns.map((k) => (
                          <span
                            key={k}
                            className="rounded bg-amber-50 px-1.5 py-0.5 font-mono text-[10px] text-amber-800"
                          >
                            key: {k}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'columns' && (
                <div className="max-h-96 overflow-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-white text-slate-500">
                      <tr className="border-b border-slate-200">
                        <th className="py-2 pr-3 font-medium">Table</th>
                        <th className="py-2 pr-3 font-medium">Column</th>
                        <th className="py-2 pr-3 font-medium">Type</th>
                        <th className="py-2 font-medium">Meaning</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {ctx.tables.flatMap((t) =>
                        t.columns.map((c) => (
                          <tr key={`${t.name}.${c.name}`}>
                            <td className="py-1.5 pr-3 font-mono text-[11px] text-slate-500">
                              {t.name}
                            </td>
                            <td className="py-1.5 pr-3 font-mono font-semibold text-slate-900">
                              {c.name}
                            </td>
                            <td className="py-1.5 pr-3 font-mono text-[11px] text-slate-600">
                              {c.type}
                            </td>
                            <td className="py-1.5 text-slate-700">{c.meaning}</td>
                          </tr>
                        )),
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {activeTab === 'joins' && (
                <div className="space-y-2">
                  {ctx.join_hints.length === 0 ? (
                    <p className="text-xs text-slate-500">No join hints needed for single-table retrieval.</p>
                  ) : (
                    ctx.join_hints.map((j, i) => (
                      <div
                        key={i}
                        className="rounded-md border border-slate-200 bg-slate-50 p-3 text-xs"
                      >
                        <div className="font-mono font-semibold text-blue-800">{j.on}</div>
                        <div className="mt-1 text-slate-600">
                          {j.relationship} · {j.notes}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'rules' && (
                <div className="space-y-2.5">
                  {ctx.rules.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-md border border-slate-200 bg-slate-50 p-3.5 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <code className="font-mono font-semibold text-blue-700">{r.id}</code>
                        <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-medium uppercase text-slate-700">
                          {r.category}
                        </span>
                      </div>
                      <p className="mt-1.5 text-slate-700">{r.text}</p>
                      {r.formula_template && (
                        <pre className="mt-2 overflow-x-auto rounded bg-slate-900 p-2 font-mono text-[11px] text-teal-300">
                          {r.formula_template}
                        </pre>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'values' && (
                <div className="space-y-2">
                  {ctx.value_hints.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No categorical value entities matched in this question.
                    </p>
                  ) : (
                    ctx.value_hints.map((v, i) => (
                      <div
                        key={i}
                        className="rounded-md border border-teal-200 bg-teal-50/50 p-3 text-xs"
                      >
                        <div className="font-mono font-semibold text-teal-900">
                          &quot;{v.query_term}&quot; -&gt; {v.table}.{v.column} = &apos;{v.canonical_value}&apos;
                        </div>
                        {v.case_note && (
                          <div className="mt-1 text-slate-600">{v.case_note}</div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'examples' && (
                <div className="space-y-4">
                  {ctx.examples.map((ex) => (
                    <div key={ex.id} className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-slate-900">
                          [{ex.id}] {ex.question}
                        </span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                          {ex.difficulty} · {ex.tables_used.join(', ')}
                        </span>
                      </div>
                      <SqlCodeBlock code={ex.sql} title={`${ex.id}.sql`} maxHeight="220px" />
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'debug' && (
                <SqlCodeBlock
                  code={JSON.stringify(ctx.debug, null, 2)}
                  language="json"
                  title="RetrievalDebug"
                />
              )}

              {activeTab === 'json' && (
                <SqlCodeBlock
                  code={JSON.stringify(data, null, 2)}
                  language="json"
                  title="POST /api/retrieve response"
                  maxHeight="480px"
                />
              )}
            </div>
          </section>

          {/* Fallback Mode Explanation */}
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-semibold text-slate-900">
              Retrieval Modes &amp; Confidence Fallback
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3 text-xs">
              <div className="rounded-md border border-teal-200 bg-teal-50/40 p-3">
                <div className="font-mono font-semibold text-teal-900">scored_retrieval</div>
                <p className="mt-1 text-slate-600">
                  Normal deterministic mode. Selects top-scored tables, expands join bridges, filters triggered rules, and prunes context by ~68%.
                </p>
              </div>
              <div className="rounded-md border border-amber-200 bg-amber-50/40 p-3">
                <div className="font-mono font-semibold text-amber-900">fallback_full_schema</div>
                <p className="mt-1 text-slate-600">
                  Triggered automatically when confidence is insufficient or no table reaches threshold; returns all 7 tables so Gemini isn&apos;t starved of schema.
                </p>
              </div>
              <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
                <div className="font-mono font-semibold text-slate-900">baseline_full_schema</div>
                <p className="mt-1 text-slate-600">
                  Used in baseline evaluation or when Member 2&apos;s pipeline escalates after 4 failed attempts on a subset schema.
                </p>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
