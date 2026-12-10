import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Database,
  KeyRound,
  Search,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SourceBadge } from '../components/common/SourceBadge';
import { ErDiagram } from '../components/database/ErDiagram';
import { api } from '../services/api';
import type {
  DatabaseSchemaResponse,
  RelationshipsResponse,
  RulesResponse,
} from '../types/api';

export const DatabaseExplorer: React.FC = () => {
  const [schema, setSchema] = useState<DatabaseSchemaResponse | null>(null);
  const [rels, setRels] = useState<RelationshipsResponse | null>(null);
  const [rulesData, setRulesData] = useState<RulesResponse | null>(null);
  const [selectedTable, setSelectedTable] = useState<string>('group_loans');
  const [tableSearch, setTableSearch] = useState('');
  const [ruleSearch, setRuleSearch] = useState('');
  const [ruleCategory, setRuleCategory] = useState('all');
  const [expandedRules, setExpandedRules] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.getDatabaseSchema(),
      api.getDatabaseRelationships(),
      api.getBusinessRules(),
    ])
      .then(([s, r, ru]) => {
        if (!active) return;
        setSchema(s);
        setRels(r);
        setRulesData(ru);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load database metadata');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const tableList = useMemo(() => {
    if (!schema) return [];
    const q = tableSearch.trim().toLowerCase();
    return Object.values(schema.tables).filter(
      (t) =>
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.columns.some((c) => c.name.toLowerCase().includes(q)),
    );
  }, [schema, tableSearch]);

  const activeTable = schema?.tables[selectedTable] ?? null;

  const rowChartData = useMemo(() => {
    if (!schema) return [];
    return Object.values(schema.tables)
      .map((t) => ({
        name: t.name,
        estimated_rows: t.estimated_rows ?? 0,
        columns: t.column_count,
      }))
      .sort((a, b) => b.estimated_rows - a.estimated_rows);
  }, [schema]);

  const filteredRules = useMemo(() => {
    if (!rulesData) return [];
    const q = ruleSearch.trim().toLowerCase();
    return rulesData.rules.filter((r) => {
      const catOk = ruleCategory === 'all' || r.category === ruleCategory;
      const textOk =
        !q ||
        r.id.toLowerCase().includes(q) ||
        r.text.toLowerCase().includes(q) ||
        r.trigger_keywords.some((k) => k.toLowerCase().includes(q)) ||
        r.related_tables.some((t) => t.toLowerCase().includes(q));
      return catOk && textOk;
    });
  }, [rulesData, ruleCategory, ruleSearch]);

  if (loading) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Loading database schema, logical relationships, and business rules...
      </div>
    );
  }

  if (error || !schema || !rels || !rulesData) {
    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        {error ?? 'Unable to load database metadata from API.'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-blue-600" />
              <h2 className="text-lg font-bold text-slate-900">
                Database Explorer — {schema.database_name}.{schema.schema_name}
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              {schema.table_count} tables · {schema.column_count} documented columns ·{' '}
              {rels.relationship_count} logical join edges ·{' '}
              {schema.total_estimated_rows.toLocaleString()} total estimated rows (CSV estimate, not live DB count)
            </p>
          </div>
          <SourceBadge source="repository_artifact" extra="schema_cards.json + table_row_counts.csv" />
        </div>

        {(schema.data_quality_findings?.length ?? 0) > 0 && (
          <div className="mt-4 rounded-md border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950">
            <div className="flex items-center gap-1.5 font-semibold text-amber-900">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Member 1 Confirmed Data Quality Findings (Preserved Unchanged)
            </div>
            <ul className="mt-2 space-y-1.5">
              {schema.data_quality_findings!.map((item) => (
                <li key={`${item.table}.${item.column}`} className="flex flex-wrap items-baseline gap-1.5">
                  <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-amber-900">
                    {item.table}.{item.column}
                  </code>
                  <span className="text-amber-900">{item.summary}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Interactive ER Diagram */}
      <ErDiagram
        tables={schema.tables}
        edges={rels.edges}
        selectedTable={selectedTable}
        onSelectTable={setSelectedTable}
      />

      {/* Table Explorer */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-xs lg:col-span-1">
          <h3 className="text-sm font-semibold text-slate-900">Tables ({tableList.length})</h3>
          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={tableSearch}
              onChange={(e) => setTableSearch(e.target.value)}
              placeholder="Search tables or columns..."
              className="w-full rounded-md border border-slate-300 py-1.5 pl-8 pr-3 text-xs focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="mt-3 space-y-1.5">
            {tableList.map((t) => {
              const active = t.name === selectedTable;
              return (
                <button
                  key={t.name}
                  type="button"
                  onClick={() => setSelectedTable(t.name)}
                  className={`flex w-full items-center justify-between rounded-md border px-3 py-2 text-left text-xs transition ${
                    active
                      ? 'border-blue-600 bg-blue-50 text-blue-900'
                      : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-white'
                  }`}
                >
                  <div>
                    <div className="font-mono font-semibold">{t.name}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {t.estimated_rows !== null
                        ? `~${t.estimated_rows.toLocaleString()} rows`
                        : 'Row estimate N/A'}
                    </div>
                  </div>
                  <span className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-700">
                    {t.column_count} cols
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Table Details */}
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          {activeTable ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-mono text-base font-bold text-slate-900">
                    {activeTable.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {activeTable.description}
                  </p>
                </div>
                <div className="text-right text-xs">
                  <div className="font-semibold text-slate-900">
                    ~{activeTable.estimated_rows?.toLocaleString() ?? 'N/A'} est. rows
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {activeTable.column_count} columns
                  </div>
                </div>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-medium">Column</th>
                      <th className="py-2 pr-3 font-medium">Type</th>
                      <th className="py-2 pr-3 font-medium">Null</th>
                      <th className="py-2 pr-3 font-medium">Unit</th>
                      <th className="py-2 font-medium">Meaning &amp; Gotchas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeTable.columns.map((col) => (
                      <tr key={col.name} className="align-top">
                        <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900">
                          <div className="flex items-center gap-1">
                            {col.is_key && <KeyRound className="h-3.5 w-3.5 text-amber-500" />}
                            <span>{col.name}</span>
                          </div>
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-600">
                          {col.type}
                        </td>
                        <td className="py-2.5 pr-3 text-[11px] text-slate-600">
                          {col.nullable ? 'YES' : 'NO'}
                        </td>
                        <td className="py-2.5 pr-3 text-[11px] text-slate-600">
                          {col.unit ? (
                            <span className="rounded bg-teal-50 px-1.5 py-0.5 font-medium text-teal-800">
                              {col.unit}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-2.5 text-slate-700">
                          <div>{col.meaning}</div>
                          {col.gotchas.length > 0 && (
                            <div className="mt-1 space-y-1">
                              {col.gotchas.map((g, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-start gap-1 rounded bg-amber-50 px-2 py-1 text-[11px] text-amber-900"
                                >
                                  <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber-600" />
                                  <span>{g}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}
        </div>
      </section>

      {/* Database Statistics */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Estimated Row Counts by Table
            </h3>
            <SourceBadge source="repository_artifact" extra="table_row_counts.csv" />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Repository-exported row-count estimates (not fresh live database measurements).
          </p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rowChartData} layout="vertical" margin={{ left: 20, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={120}
                  tick={{ fontSize: 11, fontFamily: 'JetBrains Mono' }}
                />
                <Tooltip
                  formatter={(value) => [Number(value).toLocaleString(), 'Estimated rows']}
                />
                <Bar dataKey="estimated_rows" fill="#2563eb" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Relationships Table */}
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Logical Join Relationships ({rels.relationship_count})
            </h3>
            <SourceBadge source="repository_artifact" extra="join_graph.json" />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Note: <code className="rounded bg-slate-100 px-1">individual_loans.outlet_id</code> joins to{' '}
            <code className="rounded bg-slate-100 px-1">outlets.outlet_code</code>, whereas other tables use <code className="rounded bg-slate-100 px-1">outlet_code</code>.
          </p>
          <div className="mt-3 max-h-64 overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-white text-slate-500">
                <tr className="border-b border-slate-200">
                  <th className="py-2 pr-2 font-medium">Join Condition</th>
                  <th className="py-2 pr-2 font-medium">Type</th>
                  <th className="py-2 font-medium">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rels.edges.map((e, i) => (
                  <tr key={i} className="align-top">
                    <td className="py-2 pr-2 font-mono text-[11px] text-slate-900">{e.on}</td>
                    <td className="py-2 pr-2 text-[11px] text-slate-600">{e.relationship}</td>
                    <td className="py-2 text-[11px] text-slate-600">{e.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Business Rules Explorer */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Business Rules Explorer ({filteredRules.length} of {rulesData.rule_count})
            </h3>
            <p className="text-xs text-slate-500">
              Domain rules, workflow definitions, unit conversions, and SQL formula templates from <code className="rounded bg-slate-100 px-1">rules.json</code>.
            </p>
          </div>
          <SourceBadge source="repository_artifact" extra="rules.json" />
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={ruleSearch}
              onChange={(e) => setRuleSearch(e.target.value)}
              placeholder="Filter rules by keyword, ID, table, or text..."
              className="w-full rounded-md border border-slate-300 py-1.5 pl-8 pr-3 text-xs focus:border-blue-500 focus:outline-none"
            />
          </div>
          <select
            value={ruleCategory}
            onChange={(e) => setRuleCategory(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="all">All categories ({rulesData.rule_count})</option>
            {rulesData.categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 space-y-2">
          {filteredRules.map((rule) => {
            const isOpen = !!expandedRules[rule.id];
            return (
              <div
                key={rule.id}
                className="rounded-md border border-slate-200 bg-slate-50/50"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedRules((prev) => ({ ...prev, [rule.id]: !prev[rule.id] }))
                  }
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 text-slate-500" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-slate-500" />
                    )}
                    <code className="font-mono text-xs font-semibold text-blue-700">
                      {rule.id}
                    </code>
                    <span className="rounded bg-slate-200 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-700">
                      {rule.category}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {rule.related_tables.map((t) => (
                      <span
                        key={t}
                        className="rounded border border-teal-200 bg-teal-50 px-1.5 py-0.5 font-mono text-[10px] text-teal-800"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </button>
                {isOpen && (
                  <div className="border-t border-slate-200 bg-white px-4 py-3 text-xs space-y-2.5">
                    <p className="leading-relaxed text-slate-700">{rule.text}</p>
                    {rule.formula_template && (
                      <div>
                        <div className="text-[11px] font-semibold text-slate-500">
                          Formula Template
                        </div>
                        <pre className="mt-1 overflow-x-auto rounded bg-slate-900 p-2.5 font-mono text-[11px] text-teal-300">
                          {rule.formula_template}
                        </pre>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-medium text-slate-500">
                        Triggers:
                      </span>
                      {rule.trigger_keywords.map((kw) => (
                        <span
                          key={kw}
                          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-700"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
