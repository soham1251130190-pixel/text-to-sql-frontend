import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface SqlCodeBlockProps {
  code: string;
  language?: 'sql' | 'json';
  title?: string;
  maxHeight?: string;
}

const SQL_KEYWORDS = new Set([
  'SELECT',
  'FROM',
  'WHERE',
  'AND',
  'OR',
  'NOT',
  'IN',
  'IS',
  'NULL',
  'AS',
  'ON',
  'JOIN',
  'LEFT',
  'RIGHT',
  'INNER',
  'OUTER',
  'GROUP',
  'BY',
  'ORDER',
  'HAVING',
  'LIMIT',
  'UNION',
  'ALL',
  'DISTINCT',
  'CASE',
  'WHEN',
  'THEN',
  'ELSE',
  'END',
  'WITH',
  'DESC',
  'ASC',
  'COUNT',
  'SUM',
  'AVG',
  'MIN',
  'MAX',
  'COALESCE',
  'ROUND',
  'DATE_TRUNC',
  'NULLIF',
  'TIMESTAMP',
  'DATE',
  'INTERVAL',
  'CAST',
  'OVER',
  'PARTITION',
]);

function highlightSqlLine(line: string): React.ReactNode[] {
  const tokens = line.split(/(\s+|'[^']*'|[(),.;=<>+-/*]+)/g);
  return tokens.map((tok, idx) => {
    if (!tok) return null;
    if (tok.startsWith("'") && tok.endsWith("'")) {
      return (
        <span key={idx} className="text-emerald-300">
          {tok}
        </span>
      );
    }
    if (/^\d+(\.\d+)?$/.test(tok)) {
      return (
        <span key={idx} className="text-amber-300">
          {tok}
        </span>
      );
    }
    if (SQL_KEYWORDS.has(tok.toUpperCase())) {
      return (
        <span key={idx} className="font-semibold text-sky-300">
          {tok}
        </span>
      );
    }
    return <span key={idx}>{tok}</span>;
  });
}

export const SqlCodeBlock: React.FC<SqlCodeBlockProps> = ({
  code,
  language = 'sql',
  title,
  maxHeight = '360px',
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const lines = code.split('\n');

  return (
    <div className="overflow-hidden rounded-lg border border-slate-800 bg-slate-950 text-slate-100">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-3 py-2">
        <span className="font-mono text-xs font-medium text-slate-300">
          {title ?? language.toUpperCase()}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-teal-400" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre
        className="overflow-auto p-3.5 font-mono text-xs leading-relaxed"
        style={{ maxHeight }}
      >
        <code>
          {language === 'sql'
            ? lines.map((line, i) => (
                <div key={i} className="table-row">
                  <span className="table-cell select-none pr-4 text-right text-slate-600">
                    {i + 1}
                  </span>
                  <span className="table-cell whitespace-pre">{highlightSqlLine(line)}</span>
                </div>
              ))
            : code}
        </code>
      </pre>
    </div>
  );
};
