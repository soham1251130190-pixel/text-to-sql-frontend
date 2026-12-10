import React from 'react';

export type DataSourceKind =
  | 'repository_artifact'
  | 'offline_retrieval'
  | 'historical_evaluation'
  | 'live_execution'
  | 'mock_test';

const SOURCE_STYLES: Record<DataSourceKind, { label: string; classes: string }> = {
  repository_artifact: {
    label: 'Repository artifact',
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  offline_retrieval: {
    label: 'Offline retrieval',
    classes: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  historical_evaluation: {
    label: 'Historical evaluation',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  live_execution: {
    label: 'Live execution',
    classes: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  mock_test: {
    label: 'Mock / unit test',
    classes: 'bg-purple-50 text-purple-800 border-purple-200',
  },
};

export const SourceBadge: React.FC<{ source: DataSourceKind; extra?: string }> = ({
  source,
  extra,
}) => {
  const cfg = SOURCE_STYLES[source];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-medium ${cfg.classes}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-75" />
      {cfg.label}
      {extra ? ` · ${extra}` : ''}
    </span>
  );
};
