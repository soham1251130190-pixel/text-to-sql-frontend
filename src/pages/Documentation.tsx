import React, { useMemo, useState } from 'react';
import { BookOpen, ChevronDown, ChevronRight, Search } from 'lucide-react';

interface DocSection {
  id: string;
  title: string;
  body: string;
}

const METHODOLOGY_SECTIONS: DocSection[] = [
  {
    id: 'objective',
    title: '1. Project Objective',
    body: 'Build a reliable, auditable Retrieval-Augmented Text-to-SQL system for microfinance lending operations over the lending_sample PostgreSQL database, enabling analysts to ask business questions in natural language and receive validated, executed SQL results.',
  },
  {
    id: 'problem',
    title: '2. Problem Statement',
    body: 'Operational microfinance schemas contain subtle semantic traps: undeclared foreign keys, inconsistent join column names (outlet_id vs outlet_code), mixed currency units (rupees vs crores), daily stock snapshots that cannot be summed, and case-sensitive categorical values.',
  },
  {
    id: 'why-text-to-sql',
    title: '3. Why Text-to-SQL?',
    body: 'Non-technical operations managers and auditors need ad-hoc answers across loans, targets, attendance, and overdue metrics without waiting for custom BI dashboards or writing multi-table PostgreSQL queries manually.',
  },
  {
    id: 'why-retrieval',
    title: '4. Why Schema Retrieval?',
    body: 'Passing all 7 tables, 86 columns, 15 rules, and all examples into every prompt inflates token cost (~11.6k approx chars/4 tokens) and increases distractor noise. Pruning to only relevant tables and triggered rules cuts context by ~68% while improving SQL accuracy.',
  },
  {
    id: 'why-deterministic',
    title: '5. Why Deterministic Retrieval?',
    body: 'Member 3 uses deterministic weighted glossary matching, column matching, conservative fuzzy matching, value linking, and join-graph traversal over local JSON artifacts. It runs in ~5 ms with zero LLM cost, zero network dependency, and 100% reproducible behavior.',
  },
  {
    id: 'why-gemini',
    title: '6. Why Gemini?',
    body: 'Google Gemini (gemini-3.6-flash by default via GEMINI_MODEL) provides fast, low-temperature PostgreSQL SQL synthesis and supports multi-turn error-feedback repair when SQLGlot or PostgreSQL EXPLAIN flags an issue.',
  },
  {
    id: 'sql-safety',
    title: '7. SQL Safety & Guardrails',
    body: 'Every generated query is parsed by SQLGlot (single statement, SELECT/UNION-only, forbidding INSERT/UPDATE/DELETE/DROP/ALTER/CREATE/MERGE), dry-run with PostgreSQL EXPLAIN, and executed on a read-only SSL session with a 30-second statement_timeout and 1,000-row cap.',
  },
  {
    id: 'db-semantics',
    title: '8. Database Semantics',
    body: 'lending_sample has 7 tables in public schema with no declared PK/FK constraints. Loan amounts are in rupees, targets/portfolios are in crores, and categorical casing differs across tables (e.g. individual_loans.zone is UPPERCASE while group_loans.zone_name is Title Case).',
  },
  {
    id: 'business-rules',
    title: '9. Business Rules',
    body: '15 domain rules in rules.json encode payout stage/status filters, timestamp usage, rupee-to-crore conversion (1e7), UNION ALL cross-loan aggregation, overdue stock single-date filtering, and grain-aligned attainment ratios.',
  },
  {
    id: 'eval-methodology',
    title: '10. Evaluation Methodology',
    body: 'Evaluation separates offline deterministic retrieval (46 questions across sample, dev, and held_out + 7 ablations), historical live Gemini/PostgreSQL SQL runs (10 sample questions), and unit/mock integration tests.',
  },
  {
    id: 'limitations',
    title: '11. Limitations',
    body: 'Retrieval benchmark questions were domain-authored (optimism caveat). Historical SQL reference comparison uses +/-0.1 numeric tolerance, ignores row ordering, and does not verify column aliases; execution success alone does not guarantee financial correctness.',
  },
  {
    id: 'future',
    title: '12. Future Improvements',
    body: 'Expand independent blind-authored evaluation sets, add semantic column-alias verification, support conversational follow-up queries, and add query-plan cost guardrails.',
  },
  {
    id: 'setup',
    title: '13. Installation & Setup',
    body: 'Run the FastAPI backend in UI/web_api (uvicorn UI.web_api.main:app --reload) and the Vite React frontend in UI/frontend (npm run dev). Offline Retrieval Lab and Evaluation Center work immediately; add GEMINI_API_KEY and schema_retrieval/.env for live SQL execution.',
  },
];

const TECHNICAL_DECISIONS = [
  {
    q: 'Why combine group_loans and individual_loans with UNION ALL instead of joining them?',
    a: 'Each table represents independent loan applications at different grains. Joining them directly would create a Cartesian explosion by outlet or officer; UNION ALL stacks normalized (month/outlet, payout_amt) rows before aggregating.',
  },
  {
    q: 'Why must payout queries filter on event timestamps instead of current workflow status alone?',
    a: 'Period-based metrics (e.g., "paid out in June 2026") depend on when the payout occurred (paid_at / payout_at), not when the application was created or last updated.',
  },
  {
    q: 'Why is rupee-to-crore conversion needed?',
    a: 'group_loans.paid_amt and individual_loans.payout_amt are stored in rupees, whereas outlet_targets and overdue_daily portfolio amounts are stored in crores (1 crore = 10,000,000 rupees).',
  },
  {
    q: 'Why must daily overdue stock (overdue_accounts) be restricted to one date?',
    a: 'overdue_daily records a daily snapshot stock measure. Summing overdue_accounts across multiple dates double-counts the same overdue loans.',
  },
  {
    q: 'Why must target and payout aggregation happen at the same reporting grain before division?',
    a: 'Joining monthly outlet_targets directly to loan-level rows duplicates target amounts per loan. Both sides must be pre-aggregated to the reporting grain (e.g., zone or outlet) before computing attainment.',
  },
  {
    q: 'Why is individual_loans.summary_status ignored?',
    a: 'Member 1 documented that summary_status is unreliable/deprecated for payout filtering; individual payouts must use stage = \'PAYOUT\' AND file_status = \'DONE\'.',
  },
  {
    q: 'Why is LEFT JOIN required when retaining staff with NULL outlet assignments?',
    a: 'Member 1 confirmed that 27 staff.outlet_code records and 1 staff.manager_id record are NULL. Both cases were investigated with no reliable replacement values found, so NULLs are preserved unchanged rather than guessed. An INNER JOIN to outlets would drop those valid staff records.',
  },
  {
    q: 'Why does schema retrieval use a recall-oriented approach?',
    a: 'Missing a required table guarantees SQL generation failure, whereas including 1 extra table only slightly increases prompt tokens. Hence retrieval targets ~99%+ table recall.',
  },
  {
    q: 'Why does confidence fallback exist?',
    a: 'On vague or out-of-vocabulary questions, falling back to all 7 tables (fallback_full_schema) prevents silent omission of critical tables.',
  },
  {
    q: 'Why must execution success and semantic correctness be measured separately?',
    a: 'A syntactically valid SQL query can execute cleanly (100% execution success) while using the wrong unit, date column, or aggregation grain.',
  },
];

const GLOSSARY = [
  { term: 'Retrieval-Augmented Generation', def: 'Augmenting an LLM prompt with retrieved domain context (schema cards, rules, examples) rather than relying on model memory.' },
  { term: 'Text-to-SQL', def: 'Translating natural-language business questions into executable SQL queries.' },
  { term: 'Schema Linking', def: 'Mapping natural-language phrases to specific database tables and columns.' },
  { term: 'Value Linking', def: 'Resolving literal entity names in a question (e.g., "Deccan") to exact database column values and casing.' },
  { term: 'Fuzzy Matching', def: 'Conservative edit-distance matching to tolerate minor user typos (e.g., "indivdual") without false positives.' },
  { term: 'Join Graph', def: 'Graph of logical table relationships used to add minimal bridge tables connecting selected tables.' },
  { term: 'Intent Detection', def: 'Rule-based detection of query patterns such as cross-loan comparison, target attainment, or attendance.' },
  { term: 'SQL Validation', def: 'Static AST checking via SQLGlot to enforce single-statement, read-only SELECT/UNION queries.' },
  { term: 'Dry Run', def: 'Running PostgreSQL EXPLAIN on validated SQL to catch missing columns/tables before execution.' },
  { term: 'Query Correction', def: 'Feeding validation, dry-run, or execution errors back to Gemini to repair SQL (up to 3 retries).' },
  { term: 'Table Recall', def: 'Fraction of gold-standard required tables that were included in the retrieved context.' },
  { term: 'Table Precision', def: 'Fraction of retrieved tables that were actually required by the gold-standard query.' },
  { term: 'Exact Set Match', def: 'Percentage of questions where the retrieved table set equals the gold table set exactly.' },
  { term: 'Ablation Study', def: 'Systematically enabling/disabling retrieval components to measure each component’s contribution.' },
];

export const Documentation: React.FC = () => {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    objective: true,
    'sql-safety': true,
  });
  const [glossarySearch, setGlossarySearch] = useState('');

  const filteredGlossary = useMemo(() => {
    const q = glossarySearch.trim().toLowerCase();
    return GLOSSARY.filter(
      (g) => !q || g.term.toLowerCase().includes(q) || g.def.toLowerCase().includes(q),
    );
  }, [glossarySearch]);

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-blue-600" />
          <h2 className="text-lg font-bold text-slate-900">
            Documentation &amp; Technical Methodology
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-600">
          Comprehensive guide to system design, microfinance database semantics, SQL safety, and evaluation methodology.
        </p>
      </section>

      {/* Expandable Methodology Sections */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="text-sm font-semibold text-slate-900">Methodology &amp; Architecture Notes</h3>
        <div className="mt-3 space-y-2">
          {METHODOLOGY_SECTIONS.map((sec) => {
            const isOpen = !!openSections[sec.id];
            return (
              <div key={sec.id} className="rounded-md border border-slate-200 bg-slate-50/50">
                <button
                  type="button"
                  onClick={() =>
                    setOpenSections((prev) => ({ ...prev, [sec.id]: !prev[sec.id] }))
                  }
                  className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-slate-900"
                >
                  <span>{sec.title}</span>
                  {isOpen ? (
                    <ChevronDown className="h-4 w-4 text-slate-500" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-slate-500" />
                  )}
                </button>
                {isOpen && (
                  <div className="border-t border-slate-200 bg-white px-4 py-3 text-xs leading-relaxed text-slate-700">
                    {sec.body}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Key Technical Explanations */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="text-sm font-semibold text-slate-900">
          Domain &amp; Design Rationale (10 Key Decisions)
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {TECHNICAL_DECISIONS.map((item, idx) => (
            <div
              key={idx}
              className="rounded-md border border-slate-200 bg-slate-50/60 p-3.5 text-xs"
            >
              <div className="font-semibold text-slate-900">{item.q}</div>
              <p className="mt-1 leading-relaxed text-slate-600">{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Technical Glossary */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Technical Glossary ({filteredGlossary.length})
          </h3>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={glossarySearch}
              onChange={(e) => setGlossarySearch(e.target.value)}
              placeholder="Filter glossary terms..."
              className="w-full rounded-md border border-slate-300 py-1.5 pl-8 pr-3 text-xs focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {filteredGlossary.map((g) => (
            <div key={g.term} className="rounded-md border border-slate-200 p-3 text-xs">
              <div className="font-semibold text-blue-800">{g.term}</div>
              <p className="mt-1 text-slate-600">{g.def}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
