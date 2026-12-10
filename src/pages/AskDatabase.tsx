import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Database,
  Loader2,
  MessageSquareText,
  RefreshCw,
  SearchCode,
  Sparkles,
  TerminalSquare,
  XCircle,
} from 'lucide-react';
import { SourceBadge } from '../components/common/SourceBadge';
import { SqlCodeBlock } from '../components/common/SqlCodeBlock';
import { ApiError, api } from '../services/api';
import type { HealthStatus, NaturalAnswer, QueryApiResponse, SQLResult } from '../types/api';

const SUGGESTED_QUESTIONS = [
  'How many group loans were paid out in June 2026?',
  'Which outlets had the highest individual loan payouts?',
  'What is the total group-loan payout amount for each zone?',
  'Which outlets have the highest overdue accounts?',
  'What was the monthly attendance percentage of employees?',
];

interface AskDatabaseProps {
  health: HealthStatus | null;
  apiOffline: boolean;
}

function buildFallbackAnswer(result: SQLResult): NaturalAnswer {
  if (!result.success) {
    return {
      text: null,
      type: 'error',
      row_count: 0,
      truncated: false,
      error_summary: result.error ?? 'The SQL query could not be completed.',
    };
  }
  const rows = result.rows ?? [];
  const cols = result.columns ?? [];
  if (rows.length === 0) {
    return {
      text: 'The query executed successfully, but no matching records were found in the database for your question.',
      type: 'empty',
      row_count: 0,
      truncated: false,
    };
  }
  if (rows.length === 1 && cols.length === 1) {
    const label = cols[0].replace(/_/g, ' ');
    const val = rows[0][0];
    return {
      text:
        val === null
          ? `The query completed, but ${label} has no recorded value (NULL).`
          : `The answer to your question is ${String(val)} (${label}).`,
      type: 'single_value',
      row_count: 1,
      truncated: false,
    };
  }
  return {
    text: `Found ${rows.length} matching record${rows.length === 1 ? '' : 's'}. The details are shown in the table below.`,
    type: rows.length === 1 ? 'single_row' : 'table',
    row_count: rows.length,
    truncated: rows.length >= 1000,
  };
}

export const AskDatabase: React.FC<AskDatabaseProps> = ({ health, apiOffline }) => {
  const [question, setQuestion] = useState(SUGGESTED_QUESTIONS[0]);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<QueryApiResponse | null>(null);
  const [errorState, setErrorState] = useState<{
    status: number | null;
    title: string;
    message: string;
  } | null>(null);

  const [showHow, setShowHow] = useState(false);
  const [showSql, setShowSql] = useState(false);
  const [showRetrieval, setShowRetrieval] = useState(false);
  const [showDiagnostics, setShowDiagnostics] = useState(false);

  const liveReady = !!health?.query_execution_available && !apiOffline;

  const submitQuestion = async (qOverride?: string) => {
    const target = (qOverride ?? question).trim();
    if (!target) {
      setValidationError('Please enter a natural-language question before submitting.');
      return;
    }
    setValidationError(null);
    setErrorState(null);
    setResponse(null);
    setLoading(true);

    try {
      const data = await api.querySql(target);
      setResponse(data);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        if (err.status === 503) {
          setErrorState({
            status: 503,
            title: 'Live Query Execution Unavailable',
            message:
              err.message ||
              'Live SQL execution requires the Gemini API key and PostgreSQL credentials on the backend.',
          });
        } else if (err.status === 429) {
          setErrorState({
            status: 429,
            title: 'Rate Limit Reached',
            message: err.message || 'Too many requests right now. Please wait a moment and retry.',
          });
        } else if (err.status === 502) {
          setErrorState({
            status: 502,
            title: 'SQL Pipeline Error',
            message: err.message || 'The SQL generation or execution pipeline encountered an error.',
          });
        } else {
          setErrorState({
            status: err.status,
            title: `Request Error (HTTP ${err.status})`,
            message: err.message,
          });
        }
      } else {
        setErrorState({
          status: null,
          title: 'Backend Unreachable',
          message:
            err instanceof Error
              ? err.message
              : 'Could not reach the backend API. Check your connection or backend status.',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !loading) {
      e.preventDefault();
      void submitQuestion();
    }
  };

  const result = response?.result ?? null;
  const answer: NaturalAnswer | null = result
    ? response?.answer ?? buildFallbackAnswer(result)
    : null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <MessageSquareText className="h-5 w-5 text-blue-600" />
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                Ask Your Database
              </h2>
            </div>
            <p className="mt-1.5 text-sm text-slate-600">
              Ask questions in natural language and get meaningful answers directly from your microfinance database.
            </p>
          </div>
          <SourceBadge
            source={liveReady ? 'live_execution' : 'repository_artifact'}
            extra={liveReady ? 'Gemini + PostgreSQL' : 'Read-only offline features available'}
          />
        </div>

        {/* Missing Credentials Notice */}
        {!liveReady && (
          <div className="mt-4 flex items-start gap-2.5 rounded-md border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div className="space-y-1">
              <div className="font-semibold">
                {apiOffline
                  ? 'Backend API is currently unreachable.'
                  : 'Live query execution requires the Gemini API key on the backend.'}
              </div>
              <p className="text-amber-900">
                {apiOffline
                  ? 'Start or wake up the Render backend to run live queries.'
                  : `Missing server configuration: ${health?.missing_config?.join(', ') || 'GEMINI_API_KEY'}. `}
                You can still explore{' '}
                <Link to="/retrieval" className="font-semibold underline">
                  Retrieval Lab
                </Link>
                ,{' '}
                <Link to="/database" className="font-semibold underline">
                  Database Explorer
                </Link>
                , and{' '}
                <Link to="/evaluation" className="font-semibold underline">
                  Evaluation Center
                </Link>{' '}
                offline.
              </p>
            </div>
          </div>
        )}

        {/* Question Input */}
        <div className="mt-5">
          <label htmlFor="ask-db-input" className="sr-only">
            Ask a natural-language question
          </label>
          <textarea
            id="ask-db-input"
            rows={3}
            value={question}
            onChange={(e) => {
              setQuestion(e.target.value);
              if (validationError) setValidationError(null);
            }}
            onKeyDown={handleKeyDown}
            placeholder="e.g. How many group loans were paid out in June 2026?"
            className="w-full rounded-lg border border-slate-300 bg-white p-3.5 text-sm text-slate-900 shadow-2xs focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
          {validationError && (
            <p className="mt-1.5 text-xs font-medium text-rose-600">{validationError}</p>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={() => void submitQuestion()}
            className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating Answer...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate Answer
              </>
            )}
          </button>
          <span className="text-[11px] text-slate-400">
            Press Ctrl+Enter to submit · Single read-only query
          </span>
        </div>

        {/* Example Questions */}
        <div className="mt-4 border-t border-slate-100 pt-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Example Questions
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loading}
                onClick={() => setQuestion(q)}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-left text-xs text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Loading Indicator */}
      {loading && (
        <section className="rounded-lg border border-blue-200 bg-blue-50/60 p-6 text-center">
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-blue-600" />
          <p className="mt-2 text-sm font-medium text-slate-800">
            Retrieving relevant schema, generating SQL, and querying PostgreSQL...
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Waiting for live response from the unified backend.
          </p>
        </section>
      )}

      {/* Error Card */}
      {errorState && !loading && (
        <section className="rounded-lg border border-rose-200 bg-rose-50 p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <h3 className="text-sm font-semibold text-rose-900">{errorState.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-rose-800">{errorState.message}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void submitQuestion()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        </section>
      )}

      {/* Final Answer + Result Table + Expandable Pipeline Details */}
      {result && answer && !loading && (
        <div className="space-y-4">
          {/* Prominent Final Answer Card */}
          <section
            className={`rounded-lg border p-6 shadow-xs ${
              result.success
                ? 'border-teal-200 bg-white border-l-4 border-l-teal-600'
                : 'border-rose-200 bg-rose-50/70 border-l-4 border-l-rose-600'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {result.success ? (
                  <CheckCircle2 className="h-5 w-5 text-teal-600" />
                ) : (
                  <XCircle className="h-5 w-5 text-rose-600" />
                )}
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Final Answer
                </span>
              </div>
              <SourceBadge source="live_execution" extra={`${result.latency_s.toFixed(2)}s`} />
            </div>

            {result.success && answer.text ? (
              <p className="mt-3 text-base font-medium leading-relaxed text-slate-900">
                {answer.text}
              </p>
            ) : (
              <div className="mt-3 space-y-1 text-sm text-rose-900">
                <p className="font-semibold">The query could not be completed.</p>
                <p className="text-xs text-rose-800">
                  {answer.error_summary || result.error || 'Unknown execution failure.'}
                </p>
              </div>
            )}
          </section>

          {/* Database Result Table */}
          {result.success && result.rows.length > 0 && (
            <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Database className="h-4 w-4 text-blue-600" />
                  <h3 className="text-sm font-semibold text-slate-900">
                    Returned Database Records ({result.rows.length.toLocaleString()} row
                    {result.rows.length === 1 ? '' : 's'})
                  </h3>
                </div>
                {answer.truncated && (
                  <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-900">
                    Output capped at 1,000 rows
                  </span>
                )}
              </div>

              <div className="mt-3 max-h-96 overflow-auto rounded border border-slate-200">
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
                      <tr key={rIdx} className="hover:bg-slate-50/70">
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
            </section>
          )}

          {/* Expandable 1: How did we get this answer? */}
          <section className="rounded-lg border border-slate-200 bg-white shadow-xs">
            <button
              type="button"
              onClick={() => setShowHow((v) => !v)}
              className="flex w-full items-center justify-between px-5 py-3.5 text-left text-sm font-semibold text-slate-900"
            >
              <span>How did we get this answer?</span>
              {showHow ? (
                <ChevronDown className="h-4 w-4 text-slate-500" />
              ) : (
                <ChevronRight className="h-4 w-4 text-slate-500" />
              )}
            </button>
            {showHow && (
              <div className="border-t border-slate-100 px-5 py-4 text-xs text-slate-700 space-y-2.5">
                <div>
                  <span className="font-semibold text-teal-800">1. Schema Retrieval (Member 3): </span>
                  Matched your question deterministically using{' '}
                  <code className="rounded bg-slate-100 px-1">{result.retrieval.mode}</code>{' '}
                  (confidence {(result.retrieval.confidence * 100).toFixed(0)}%) and selected{' '}
                  <span className="font-mono font-medium">
                    {result.retrieval.tables.join(', ')}
                  </span>
                  .
                </div>
                <div>
                  <span className="font-semibold text-blue-800">2. SQL Generation &amp; Validation (Member 2): </span>
                  Gemini generated a read-only PostgreSQL query in {result.llm_calls} LLM call
                  {result.llm_calls === 1 ? '' : 's'} ({result.retries_used} retr
                  {result.retries_used === 1 ? 'y' : 'ies'}), validated by SQLGlot and PostgreSQL EXPLAIN.
                </div>
                <div>
                  <span className="font-semibold text-slate-900">3. Read-Only Database Execution: </span>
                  {result.success
                    ? `Executed safely against PostgreSQL and returned ${result.rows.length} row(s).`
                    : 'Execution did not succeed; see error details above.'}
                </div>
                <div>
                  <span className="font-semibold text-teal-800">4. Grounded Answer Formatting: </span>
                  Formatted deterministically from the returned database rows without sending query results back to Gemini.
                </div>
              </div>
            )}
          </section>

          {/* Expandable 2: Generated SQL */}
          {result.sql && (
            <section className="rounded-lg border border-slate-200 bg-white shadow-xs">
              <button
                type="button"
                onClick={() => setShowSql((v) => !v)}
                className="flex w-full items-center justify-between px-5 py-3.5 text-left text-sm font-semibold text-slate-900"
              >
                <span className="flex items-center gap-2">
                  <TerminalSquare className="h-4 w-4 text-blue-600" />
                  Generated SQL Query
                </span>
                {showSql ? (
                  <ChevronDown className="h-4 w-4 text-slate-500" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-slate-500" />
                )}
              </button>
              {showSql && (
                <div className="border-t border-slate-100 p-4">
                  <SqlCodeBlock code={result.sql} title="PostgreSQL (Read-Only)" />
                </div>
              )}
            </section>
          )}

          {/* Expandable 3: Member 3 Retrieval Context */}
          <section className="rounded-lg border border-slate-200 bg-white shadow-xs">
            <button
              type="button"
              onClick={() => setShowRetrieval((v) => !v)}
              className="flex w-full items-center justify-between px-5 py-3.5 text-left text-sm font-semibold text-slate-900"
            >
              <span className="flex items-center gap-2">
                <SearchCode className="h-4 w-4 text-teal-600" />
                Member 3 Schema Retrieval Context ({result.retrieval.tables.length} tables)
              </span>
              {showRetrieval ? (
                <ChevronDown className="h-4 w-4 text-slate-500" />
              ) : (
                <ChevronRight className="h-4 w-4 text-slate-500" />
              )}
            </button>
            {showRetrieval && (
              <div className="border-t border-slate-100 px-5 py-4 text-xs space-y-3">
                <div className="flex flex-wrap gap-3 text-slate-700">
                  <span>
                    Mode: <code className="rounded bg-slate-100 px-1.5 py-0.5">{result.retrieval.mode}</code>
                  </span>
                  <span>
                    Confidence: <strong>{(result.retrieval.confidence * 100).toFixed(0)}%</strong>
                  </span>
                  <span>
                    Full-schema escalation: <strong>{result.retrieval.escalated ? 'Yes' : 'No'}</strong>
                  </span>
                </div>

                <div>
                  <div className="font-semibold text-slate-700">Selected Tables &amp; Columns</div>
                  <div className="mt-1.5 space-y-1.5">
                    {result.retrieval.tables.map((t) => (
                      <div key={t} className="rounded bg-slate-50 p-2">
                        <span className="font-mono font-semibold text-slate-900">{t}</span>
                        {result.retrieval.columns_by_table?.[t] && (
                          <div className="mt-1 font-mono text-[11px] text-slate-600">
                            {result.retrieval.columns_by_table[t].join(', ')}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {(result.retrieval.join_hints?.length ?? 0) > 0 && (
                  <div>
                    <div className="font-semibold text-slate-700">Join Hints</div>
                    <ul className="mt-1 space-y-1 font-mono text-[11px] text-blue-800">
                      {result.retrieval.join_hints!.map((j, i) => (
                        <li key={i}>{j.on}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {(result.retrieval.rules?.length ?? 0) > 0 && (
                  <div>
                    <div className="font-semibold text-slate-700">
                      Selected Business Rules ({result.retrieval.rules!.length})
                    </div>
                    <ul className="mt-1 space-y-1 text-slate-600">
                      {result.retrieval.rules!.map((r) => (
                        <li key={r.id}>
                          <code className="font-mono font-semibold text-blue-700">{r.id}</code>: {r.text}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {(result.retrieval.value_hints?.length ?? 0) > 0 && (
                  <div>
                    <div className="font-semibold text-slate-700">Value Hints</div>
                    <ul className="mt-1 space-y-1 font-mono text-[11px] text-teal-800">
                      {result.retrieval.value_hints!.map((v, i) => (
                        <li key={i}>
                          &quot;{v.query_term}&quot; -&gt; {v.table}.{v.column} = &apos;{v.canonical_value}&apos;
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Expandable 4: Execution Diagnostics */}
          <section className="rounded-lg border border-slate-200 bg-white shadow-xs">
            <button
              type="button"
              onClick={() => setShowDiagnostics((v) => !v)}
              className="flex w-full items-center justify-between px-5 py-3.5 text-left text-sm font-semibold text-slate-900"
            >
              <span>
                Execution Diagnostics &amp; Attempts ({result.attempts.length} attempt
                {result.attempts.length === 1 ? '' : 's'})
              </span>
              {showDiagnostics ? (
                <ChevronDown className="h-4 w-4 text-slate-500" />
              ) : (
                <ChevronRight className="h-4 w-4 text-slate-500" />
              )}
            </button>
            {showDiagnostics && (
              <div className="border-t border-slate-100 px-5 py-4 text-xs space-y-3">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded bg-slate-50 p-2.5">
                    <div className="text-slate-500">Latency</div>
                    <div className="font-mono font-bold text-slate-900">
                      {result.latency_s.toFixed(2)}s
                    </div>
                  </div>
                  <div className="rounded bg-slate-50 p-2.5">
                    <div className="text-slate-500">Tokens (In / Out)</div>
                    <div className="font-mono font-bold text-slate-900">
                      {result.prompt_tokens} / {result.output_tokens}
                    </div>
                  </div>
                  <div className="rounded bg-slate-50 p-2.5">
                    <div className="text-slate-500">Retries Used</div>
                    <div className="font-mono font-bold text-slate-900">{result.retries_used}</div>
                  </div>
                  <div className="rounded bg-slate-50 p-2.5">
                    <div className="text-slate-500">LLM Calls</div>
                    <div className="font-mono font-bold text-slate-900">{result.llm_calls}</div>
                  </div>
                </div>

                <div className="space-y-2">
                  {result.attempts.map((att, idx) => (
                    <div
                      key={idx}
                      className={`rounded border p-3 ${
                        att.stage === 'ok'
                          ? 'border-teal-200 bg-teal-50/40'
                          : 'border-rose-200 bg-rose-50/40'
                      }`}
                    >
                      <div className="font-semibold text-slate-900">
                        Attempt {idx + 1} · Stage: <code className="font-mono">{att.stage}</code>
                      </div>
                      {att.error && (
                        <div className="mt-1 font-mono text-[11px] text-rose-800">{att.error}</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
