import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  History,
  Loader2,
  Play,
  ShieldCheck,
  TerminalSquare,
  XCircle,
} from 'lucide-react';
import { SourceBadge } from '../components/common/SourceBadge';
import { SqlCodeBlock } from '../components/common/SqlCodeBlock';
import { ApiError, api } from '../services/api';
import type { HealthStatus, SQLResult } from '../types/api';

const SAMPLE_QUESTIONS = [
  'How many group loans were paid out in June 2026?',
  'Total individual-loan payout in July 2026 in crore?',
  'Attendance percentage by cluster in June?',
  'Which outlets had overdue rates above 1.5% at the end of July?',
  'Total payouts across both loan types by month?',
];

interface SQLWorkbenchProps {
  health: HealthStatus | null;
  apiOffline: boolean;
}

export const SQLWorkbench: React.FC<SQLWorkbenchProps> = ({ health, apiOffline }) => {
  const [question, setQuestion] = useState(SAMPLE_QUESTIONS[0]);
  const [result, setResult] = useState<SQLResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<SQLResult[]>([]);

  const handleRun = async () => {
    const trimmed = question.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    try {
      const resp = await api.querySql(trimmed);
      setResult(resp.result);
      setHistory((prev) => [resp.result, ...prev.slice(0, 9)]);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : 'Query execution failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const liveReady = !!health?.query_execution_available && !apiOffline;

  return (
    <div className="space-y-6">
      {/* Connection Status Banner */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <TerminalSquare className="h-5 w-5 text-blue-600" />
            <h2 className="text-lg font-bold text-slate-900">
              SQL Generation &amp; Execution Workbench
            </h2>
          </div>
          <SourceBadge source="live_execution" extra="Member 2 TextToSQLEngine" />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
            <div className="text-slate-500">Backend API</div>
            <div className="mt-0.5 font-semibold text-slate-900">
              {apiOffline ? 'Unavailable' : 'Connected'}
            </div>
          </div>
          <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
            <div className="text-slate-500">Gemini API Key</div>
            <div
              className={`mt-0.5 font-semibold ${
                health?.gemini_configured ? 'text-teal-700' : 'text-amber-700'
              }`}
            >
              {health?.gemini_configured ? 'Configured' : 'Not configured'}
            </div>
          </div>
          <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
            <div className="text-slate-500">PostgreSQL Credentials</div>
            <div
              className={`mt-0.5 font-semibold ${
                health?.db_configured ? 'text-teal-700' : 'text-amber-700'
              }`}
            >
              {health?.db_configured ? 'Configured' : 'Not configured'}
            </div>
          </div>
          <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
            <div className="text-slate-500">Live Query Execution</div>
            <div
              className={`mt-0.5 font-semibold ${
                liveReady ? 'text-teal-700' : 'text-amber-700'
              }`}
            >
              {liveReady ? 'Ready (Read-only)' : 'Unavailable'}
            </div>
          </div>
        </div>

        {!liveReady && (
          <div className="mt-4 flex items-start gap-2.5 rounded-md border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <div className="font-semibold">
                Live SQL execution is disabled because server credentials are missing.
              </div>
              <p className="mt-1 text-amber-800">
                To enable live queries, configure{' '}
                <code className="rounded bg-amber-100 px-1">GEMINI_API_KEY</code> in{' '}
                <code className="rounded bg-amber-100 px-1">.env</code> and{' '}
                <code className="rounded bg-amber-100 px-1">
                  DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD
                </code>{' '}
                in <code className="rounded bg-amber-100 px-1">schema_retrieval/.env</code>.
                {health && health.missing_config.length > 0 && (
                  <span className="ml-1 font-medium">
                    Missing: {health.missing_config.join(', ')}.
                  </span>
                )}
              </p>
              <p className="mt-1 text-amber-800">
                Offline Retrieval Lab and Historical Evaluation Center remain fully functional.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Query Input */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
        <label htmlFor="sql-question" className="block text-xs font-semibold uppercase text-slate-500">
          Natural-Language Business Question
        </label>
        <textarea
          id="sql-question"
          rows={2}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask a question about microfinance loans, targets, attendance, or overdue rates..."
          className="mt-2 w-full rounded-md border border-slate-300 p-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setQuestion(q)}
                className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-700 hover:border-blue-300 hover:bg-blue-50"
              >
                {q}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={loading || !question.trim()}
            onClick={handleRun}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            Submit Query
          </button>
        </div>

        <div className="mt-3 flex items-center gap-2 text-[11px] text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
          <span>
            Enforces SQLGlot SELECT-only single-statement validation, EXPLAIN dry run, read-only PostgreSQL session, 30s timeout, and 1,000-row cap.
          </span>
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {/* Result & Correction Loop */}
      {result && (
        <div className="space-y-6">
          {/* Telemetry strip */}
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-lg border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="text-[11px] text-slate-500">Status</div>
              <div
                className={`mt-1 flex items-center gap-1 text-sm font-bold ${
                  result.success ? 'text-teal-700' : 'text-rose-700'
                }`}
              >
                {result.success ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}
                {result.success ? 'Success' : 'Failed'}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="text-[11px] text-slate-500">Latency</div>
              <div className="mt-1 font-mono text-sm font-bold text-slate-900">
                {result.latency_s.toFixed(2)}s
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="text-[11px] text-slate-500">Tokens (In / Out)</div>
              <div className="mt-1 font-mono text-sm font-bold text-slate-900">
                {result.prompt_tokens} / {result.output_tokens}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="text-[11px] text-slate-500">Retries / LLM Calls</div>
              <div className="mt-1 font-mono text-sm font-bold text-slate-900">
                {result.retries_used} / {result.llm_calls}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="text-[11px] text-slate-500">Retrieval Mode</div>
              <div className="mt-1 font-mono text-xs font-semibold text-teal-800">
                {result.retrieval?.mode ?? 'N/A'}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="text-[11px] text-slate-500">Full-Schema Escalation</div>
              <div className="mt-1 text-sm font-bold text-slate-900">
                {result.retrieval?.escalated ? 'Yes (7 tables)' : 'No'}
              </div>
            </div>
          </section>

          {/* Generated SQL */}
          {result.sql && (
            <SqlCodeBlock code={result.sql} title="Generated PostgreSQL Query" />
          )}

          {/* Correction Loop Timeline */}
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-semibold text-slate-900">
              Validation, Dry-Run &amp; Correction Loop ({result.attempts.length} attempt
              {result.attempts.length === 1 ? '' : 's'})
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Each attempt passes through SQLGlot Validation -&gt; PostgreSQL EXPLAIN Dry Run -&gt; Execution. Errors are fed back to Gemini (up to 3 retries).
            </p>
            <div className="mt-4 space-y-3">
              {result.attempts.map((att, idx) => (
                <div
                  key={idx}
                  className={`rounded-md border p-3.5 text-xs ${
                    att.stage === 'ok'
                      ? 'border-teal-200 bg-teal-50/40'
                      : 'border-rose-200 bg-rose-50/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      Attempt {idx + 1} · Stage:{' '}
                      <code className="rounded bg-white px-1.5 py-0.5 font-mono">
                        {att.stage}
                      </code>
                    </span>
                    {att.stage === 'ok' ? (
                      <span className="font-semibold text-teal-700">Executed cleanly</span>
                    ) : (
                      <span className="font-semibold text-rose-700">
                        Failed at {att.stage}
                      </span>
                    )}
                  </div>
                  {att.error && (
                    <div className="mt-2 rounded bg-rose-100/80 p-2 font-mono text-[11px] text-rose-900">
                      {att.error}
                    </div>
                  )}
                  <pre className="mt-2 overflow-x-auto rounded bg-slate-900 p-2.5 font-mono text-[11px] text-slate-200">
                    {att.sql}
                  </pre>
                </div>
              ))}
            </div>
          </section>

          {/* Query Results Table */}
          {result.success && (
            <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  Query Results ({result.rows.length} row{result.rows.length === 1 ? '' : 's'})
                </h3>
                <span className="text-xs text-slate-500">
                  Tables: {result.retrieval?.tables?.join(', ') || '—'}
                </span>
              </div>
              {result.rows.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">Query returned 0 rows.</p>
              ) : (
                <div className="mt-3 max-h-96 overflow-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-slate-50 text-slate-600">
                      <tr className="border-b border-slate-200">
                        {result.columns.map((col) => (
                          <th key={col} className="px-3 py-2 font-mono font-semibold">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {result.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-slate-50/80">
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="px-3 py-2 font-mono text-slate-800">
                              {cell === null ? (
                                <span className="text-slate-400">NULL</span>
                              ) : (
                                String(cell)
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* Session Query History */}
      {history.length > 0 && (
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <History className="h-4 w-4 text-slate-500" />
            Session Query History
          </div>
          <div className="mt-3 space-y-2">
            {history.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setQuestion(item.question);
                  setResult(item);
                }}
                className="flex w-full items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs hover:bg-white"
              >
                <span className="font-medium text-slate-800">{item.question}</span>
                <span className="flex items-center gap-2 font-mono text-[11px] text-slate-500">
                  <Clock className="h-3 w-3" />
                  {item.latency_s.toFixed(2)}s
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
