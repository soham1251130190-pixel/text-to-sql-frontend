import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, BarChart3, CheckCircle2, Info } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SourceBadge } from '../components/common/SourceBadge';
import { api } from '../services/api';
import type {
  RetrievalEvaluationResponse,
  SQLEvaluationResponse,
  TestingEvidenceResponse,
} from '../types/api';

type EvalTab = 'retrieval' | 'sql' | 'testing';

const pct = (v: number | undefined) => (v !== undefined ? +(v * 100).toFixed(1) : 0);

export const EvaluationCenter: React.FC = () => {
  const [tab, setTab] = useState<EvalTab>('retrieval');
  const [retEval, setRetEval] = useState<RetrievalEvaluationResponse | null>(null);
  const [sqlEval, setSqlEval] = useState<SQLEvaluationResponse | null>(null);
  const [testing, setTesting] = useState<TestingEvidenceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.getRetrievalEvaluation(),
      api.getSqlGenerationEvaluation(),
      api.getTestingEvidence(),
    ])
      .then(([r, s, t]) => {
        if (!active) return;
        setRetEval(r);
        setSqlEval(s);
        setTesting(t);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load evaluation data');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const splitChartData = useMemo(() => {
    if (!retEval) return [];
    return ['sample', 'dev', 'held_out', 'all']
      .filter((k) => retEval.results.splits[k])
      .map((split) => {
        const base = retEval.results.splits[split].baseline;
        const fin = retEval.results.splits[split].final;
        return {
          split,
          'Baseline Recall': pct(base?.table_recall),
          'Final Recall': pct(fin?.table_recall),
          'Baseline Precision': pct(base?.table_precision),
          'Final Precision': pct(fin?.table_precision),
          'Final Exact Set': pct(fin?.exact_set_match),
        };
      });
  }, [retEval]);

  const contextChartData = useMemo(() => {
    if (!retEval) return [];
    return ['sample', 'dev', 'held_out', 'all']
      .filter((k) => retEval.results.splits[k])
      .map((split) => ({
        split,
        'Baseline Tokens': Math.round(retEval.results.splits[split].baseline?.avg_approx_tokens ?? 0),
        'Final Tokens': Math.round(retEval.results.splits[split].final?.avg_approx_tokens ?? 0),
      }));
  }, [retEval]);

  const qTypeChartData = useMemo(() => {
    if (!retEval) return [];
    return Object.entries(retEval.results.by_question_type).map(([qType, m]) => ({
      qType,
      count: m.count,
      'Table Recall %': pct(m.table_recall),
      'Table Precision %': pct(m.table_precision),
      'Exact Set %': pct(m.exact_set_match),
    }));
  }, [retEval]);

  const ablationRows = useMemo(() => {
    if (!retEval) return [];
    const order = [
      'baseline_all',
      'keyword_only',
      'keyword_plus_value',
      'keyword_value_plus_join',
      'keyword_value_join_plus_rules_intent',
      'full_day2_column_prune_off',
      'full_day2_column_prune_on',
    ];
    return order
      .filter((k) => retEval.results.ablations[k]?.all)
      .map((name) => ({
        name,
        ...retEval.results.ablations[name].all,
      }));
  }, [retEval]);

  const sqlComparisonData = useMemo(() => {
    if (!sqlEval) return [];
    return [
      {
        run: 'Baseline (All Schema + Brief)',
        'Execution Success %': pct(sqlEval.runs.baseline.summary.execution_success_rate),
        'Reference Match %': pct(sqlEval.runs.baseline.summary.reference_match_rate),
        'Avg Tokens': sqlEval.runs.baseline.summary.avg_tokens,
      },
      {
        run: 'Earlier Tuned Pipeline',
        'Execution Success %': pct(sqlEval.runs.tuned_before.summary.execution_success_rate),
        'Reference Match %': pct(sqlEval.runs.tuned_before.summary.reference_match_rate),
        'Avg Tokens': sqlEval.runs.tuned_before.summary.avg_tokens,
      },
      {
        run: 'Final Tuned Pipeline',
        'Execution Success %': pct(sqlEval.runs.final.summary.execution_success_rate),
        'Reference Match %': pct(sqlEval.runs.final.summary.reference_match_rate),
        'Avg Tokens': sqlEval.runs.final.summary.avg_tokens,
      },
    ];
  }, [sqlEval]);

  if (loading) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Loading repository evaluation artifacts...
      </div>
    );
  }

  if (error || !retEval || !sqlEval) {
    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        {error ?? 'Unable to load evaluation artifacts.'}
      </div>
    );
  }

  const finalAll = retEval.results.splits.all.final;
  const baselineAll = retEval.results.splits.all.baseline;
  const heldOutFinal = retEval.results.splits.held_out.final;

  return (
    <div className="space-y-6">
      {/* Header + Sub-navigation */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-blue-600" />
            <h2 className="text-lg font-bold text-slate-900">Evaluation Center</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <SourceBadge source="repository_artifact" extra="46 retrieval questions" />
            <SourceBadge source="historical_evaluation" extra="10 SQL questions" />
          </div>
        </div>
        <p className="mt-1 text-xs text-slate-600">
          Retrieval benchmarks, historical Gemini SQL-generation runs, and Member 4 integration/testing evidence are intentionally separated — never combined into a single accuracy score.
        </p>

        <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
          {(
            [
              ['retrieval', '1. Schema Retrieval Benchmark (46 Qs)'],
              ['sql', '2. Historical SQL Generation (10 Qs)'],
              ['testing', '3. Member 4 Testing & Integration Evidence'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === key
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {tab === 'retrieval' && (
        <div className="space-y-6">
          {/* Caveats */}
          <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 space-y-1">
            <div className="flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Methodological Caveats
            </div>
            <p>{retEval.results.optimism_caveat}</p>
            <p>{retEval.results.token_approximation_note}</p>
          </div>

          {/* Baseline vs Final Summary Table */}
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-semibold text-slate-900">
              Baseline vs Final Retriever (All {retEval.results.question_counts.total} Questions)
            </h3>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-4 font-medium">Metric</th>
                    <th className="py-2 pr-4 text-right font-medium">Baseline (All 7)</th>
                    <th className="py-2 pr-4 text-right font-medium">Final Retriever</th>
                    <th className="py-2 text-right font-medium">Held-Out (18 Qs)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  <tr>
                    <td className="py-2 pr-4 font-sans font-medium text-slate-800">Table Recall</td>
                    <td className="py-2 pr-4 text-right">{pct(baselineAll.table_recall)}%</td>
                    <td className="py-2 pr-4 text-right font-semibold text-teal-700">
                      {pct(finalAll.table_recall)}%
                    </td>
                    <td className="py-2 text-right">{pct(heldOutFinal.table_recall)}%</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-sans font-medium text-slate-800">Table Precision</td>
                    <td className="py-2 pr-4 text-right">{pct(baselineAll.table_precision)}%</td>
                    <td className="py-2 pr-4 text-right font-semibold text-teal-700">
                      {pct(finalAll.table_precision)}%
                    </td>
                    <td className="py-2 text-right">{pct(heldOutFinal.table_precision)}%</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-sans font-medium text-slate-800">Exact Table Set Match</td>
                    <td className="py-2 pr-4 text-right">{pct(baselineAll.exact_set_match)}%</td>
                    <td className="py-2 pr-4 text-right font-semibold text-teal-700">
                      {pct(finalAll.exact_set_match)}%
                    </td>
                    <td className="py-2 text-right">{pct(heldOutFinal.exact_set_match)}%</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-sans font-medium text-slate-800">Rule Recall</td>
                    <td className="py-2 pr-4 text-right">{pct(baselineAll.rule_recall)}%</td>
                    <td className="py-2 pr-4 text-right font-semibold text-teal-700">
                      {pct(finalAll.rule_recall)}%
                    </td>
                    <td className="py-2 text-right">{pct(heldOutFinal.rule_recall)}%</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-sans font-medium text-slate-800">Value-Hint Hit Rate</td>
                    <td className="py-2 pr-4 text-right">{pct(baselineAll.value_hint_hit_rate)}%</td>
                    <td className="py-2 pr-4 text-right font-semibold text-teal-700">
                      {pct(finalAll.value_hint_hit_rate)}%
                    </td>
                    <td className="py-2 text-right">{pct(heldOutFinal.value_hint_hit_rate)}%</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-sans font-medium text-slate-800">Avg Tables Returned</td>
                    <td className="py-2 pr-4 text-right">{baselineAll.avg_tables_returned.toFixed(2)}</td>
                    <td className="py-2 pr-4 text-right font-semibold text-teal-700">
                      {finalAll.avg_tables_returned.toFixed(2)}
                    </td>
                    <td className="py-2 text-right">{heldOutFinal.avg_tables_returned.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-sans font-medium text-slate-800">Approx Context (chars/4)</td>
                    <td className="py-2 pr-4 text-right">
                      {Math.round(baselineAll.avg_approx_tokens).toLocaleString()}
                    </td>
                    <td className="py-2 pr-4 text-right font-semibold text-teal-700">
                      {Math.round(finalAll.avg_approx_tokens).toLocaleString()} (-{finalAll.context_reduction_pct.toFixed(1)}%)
                    </td>
                    <td className="py-2 text-right">
                      {Math.round(heldOutFinal.avg_approx_tokens).toLocaleString()} (-{heldOutFinal.context_reduction_pct.toFixed(1)}%)
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Charts: Split Precision/Recall + Context Size */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-semibold text-slate-900">
                Retrieval Performance by Split (%)
              </h3>
              <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={splitChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="split" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="Baseline Precision" fill="#94a3b8" />
                    <Bar dataKey="Final Precision" fill="#2563eb" />
                    <Bar dataKey="Final Recall" fill="#0d9488" />
                    <Bar dataKey="Final Exact Set" fill="#6366f1" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-semibold text-slate-900">
                Approximate Context Size Comparison (chars / 4)
              </h3>
              <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={contextChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="split" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="Baseline Tokens" fill="#94a3b8" />
                    <Bar dataKey="Final Tokens" fill="#0d9488" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Question-Type Evaluation */}
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-semibold text-slate-900">
              Performance by Question Type
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Vague/ambiguous and typo/abbreviation queries show lower precision due to conservative recall-oriented scoring.
            </p>
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={qTypeChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="qType" tick={{ fontSize: 10 }} interval={0} angle={-15} textAnchor="end" height={55} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Table Recall %" fill="#0d9488" />
                  <Bar dataKey="Table Precision %" fill="#2563eb" />
                  <Bar dataKey="Exact Set %" fill="#6366f1" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Ablation Study */}
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-semibold text-slate-900">
              Ablation Study (Component-by-Component Impact)
            </h3>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-medium">Configuration</th>
                    <th className="py-2 pr-3 text-right font-medium">Table Recall</th>
                    <th className="py-2 pr-3 text-right font-medium">Table Precision</th>
                    <th className="py-2 pr-3 text-right font-medium">Exact Set</th>
                    <th className="py-2 pr-3 text-right font-medium">Rule Recall</th>
                    <th className="py-2 pr-3 text-right font-medium">Avg Tables</th>
                    <th className="py-2 text-right font-medium">Reduction</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {ablationRows.map((row) => (
                    <tr key={row.name}>
                      <td className="py-2 pr-3 text-slate-900">{row.name}</td>
                      <td className="py-2 pr-3 text-right">{pct(row.table_recall)}%</td>
                      <td className="py-2 pr-3 text-right">{pct(row.table_precision)}%</td>
                      <td className="py-2 pr-3 text-right">{pct(row.exact_set_match)}%</td>
                      <td className="py-2 pr-3 text-right">{pct(row.rule_recall)}%</td>
                      <td className="py-2 pr-3 text-right">{row.avg_tables_returned.toFixed(2)}</td>
                      <td className="py-2 text-right text-teal-700">{row.context_reduction_pct.toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Held-Out Failure Analysis */}
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-semibold text-slate-900">
              Documented Held-Out Failures ({retEval.results.failures.length})
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              {retEval.results.failures.map((f) => (
                <div
                  key={f.id}
                  className="rounded-md border border-amber-200 bg-amber-50/50 p-4 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-amber-900">{f.id}</span>
                    <span className="rounded bg-amber-200/70 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                      {f.split} · {f.cause}
                    </span>
                  </div>
                  <p className="mt-1.5 font-medium text-slate-800">{f.question}</p>
                  {f.missed_tables.length > 0 && (
                    <div className="mt-2 text-rose-700">
                      Missed tables: <code className="font-mono">{f.missed_tables.join(', ')}</code>
                    </div>
                  )}
                  {f.missed_rules.length > 0 && (
                    <div className="mt-1 text-rose-700">
                      Missed rules: <code className="font-mono">{f.missed_rules.join(', ')}</code>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === 'sql' && (
        <div className="space-y-6">
          <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <div className="flex items-center gap-1.5 font-semibold">
              <Info className="h-4 w-4 text-amber-600" />
              Historical Evaluation Caveat
            </div>
            <p className="mt-1">{sqlEval.disclaimer}</p>
          </div>

          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-semibold text-slate-900">
                Baseline vs Tuned SQL Generation (10 Sample Questions)
              </h3>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sqlComparisonData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="run" tick={{ fontSize: 10 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="Execution Success %" fill="#0d9488" />
                    <Bar dataKey="Reference Match %" fill="#2563eb" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-semibold text-slate-900">
                Final Historical Run Summary (<code className="text-xs">honest_run3.json</code>)
              </h3>
              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded border border-slate-100 bg-slate-50 p-3">
                  <div className="text-slate-500">Execution Success</div>
                  <div className="mt-1 text-lg font-bold text-teal-700">
                    {pct(sqlEval.runs.final.summary.execution_success_rate)}%
                  </div>
                </div>
                <div className="rounded border border-slate-100 bg-slate-50 p-3">
                  <div className="text-slate-500">First-Attempt Success</div>
                  <div className="mt-1 text-lg font-bold text-slate-900">
                    {pct(sqlEval.runs.final.summary.first_try_success_rate)}%
                  </div>
                </div>
                <div className="rounded border border-slate-100 bg-slate-50 p-3">
                  <div className="text-slate-500">Recovered by Correction</div>
                  <div className="mt-1 text-lg font-bold text-blue-700">
                    {sqlEval.runs.final.summary.recovered_by_correction} query
                  </div>
                </div>
                <div className="rounded border border-slate-100 bg-slate-50 p-3">
                  <div className="text-slate-500">Avg Tokens / Latency</div>
                  <div className="mt-1 font-mono text-sm font-bold text-slate-900">
                    {sqlEval.runs.final.summary.avg_tokens.toLocaleString()} / {sqlEval.runs.final.summary.avg_latency_s}s
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-semibold text-slate-900">
              Per-Question Historical Results (Final Run)
            </h3>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-medium">ID</th>
                    <th className="py-2 pr-3 font-medium">Question</th>
                    <th className="py-2 pr-3 font-medium">Difficulty</th>
                    <th className="py-2 pr-3 font-medium">Exec</th>
                    <th className="py-2 pr-3 font-medium">Ref Match</th>
                    <th className="py-2 pr-3 text-right font-medium">Retries</th>
                    <th className="py-2 text-right font-medium">Latency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sqlEval.runs.final.results.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2 pr-3 font-mono font-semibold">{r.id}</td>
                      <td className="py-2 pr-3 text-slate-800">{r.question}</td>
                      <td className="py-2 pr-3 font-mono text-[11px]">{r.difficulty}</td>
                      <td className="py-2 pr-3">
                        <span className="text-teal-700 font-semibold">
                          {r.success ? 'PASS' : 'FAIL'}
                        </span>
                      </td>
                      <td className="py-2 pr-3">
                        <span
                          className={
                            r.result_matches_reference
                              ? 'font-semibold text-blue-700'
                              : 'font-semibold text-amber-700'
                          }
                        >
                          {r.result_matches_reference ? 'MATCH' : 'MISMATCH'}
                        </span>
                      </td>
                      <td className="py-2 pr-3 text-right font-mono">{r.retries_used}</td>
                      <td className="py-2 text-right font-mono">{r.latency_s.toFixed(2)}s</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === 'testing' && (
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Member 4 Integrated Evaluation &amp; Test Evidence
              </h3>
              <p className="text-xs text-slate-500">
                Latest Member 4 run: <code className="font-mono">{testing?.latest_run_id ?? 'N/A'}</code>
              </p>
            </div>
            <SourceBadge source="mock_test" extra="Separated from live DB/LLM" />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 text-xs">
            <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <CheckCircle2 className="h-4 w-4 text-teal-600" />
                Offline &amp; Unit Tests
              </div>
              <p className="mt-1.5 text-slate-600">
                Covers deterministic retrieval, join graph, value lookup, SQLGlot validation, and mock LLM/SQLite engine retries without requiring network or cloud DB.
              </p>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <CheckCircle2 className="h-4 w-4 text-blue-600" />
                Mock Integration Tests
              </div>
              <p className="mt-1.5 text-slate-600">
                Tests end-to-end glue (`answer_question`) with stubbed LLM and SQLite/mock executors. Does not establish live PostgreSQL or Gemini reliability.
              </p>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Live DB &amp; Live LLM Runs
              </div>
              <p className="mt-1.5 text-slate-600">
                Recorded separately in historical runs (`honest_run3.json`) or executed live in SQL Workbench only when valid server credentials are present.
              </p>
            </div>
          </div>

          {testing?.combined_metrics && (
            <pre className="max-h-80 overflow-auto rounded-md bg-slate-950 p-4 font-mono text-[11px] text-slate-200">
              {JSON.stringify(testing.combined_metrics, null, 2)}
            </pre>
          )}
        </section>
      )}
    </div>
  );
};
