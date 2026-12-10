import React from 'react';
import { SourceBadge, type DataSourceKind } from './SourceBadge';

interface MetricCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  source?: DataSourceKind;
  accent?: 'blue' | 'teal' | 'slate' | 'amber';
}

const ACCENT_BORDER: Record<NonNullable<MetricCardProps['accent']>, string> = {
  blue: 'border-t-blue-600',
  teal: 'border-t-teal-600',
  slate: 'border-t-slate-600',
  amber: 'border-t-amber-500',
};

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  subtext,
  source,
  accent = 'blue',
}) => {
  return (
    <div
      className={`rounded-lg border border-slate-200 border-t-2 ${ACCENT_BORDER[accent]} bg-white p-4 shadow-xs`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {label}
        </span>
      </div>
      <div className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{value}</div>
      {subtext && <p className="mt-1 text-xs text-slate-600">{subtext}</p>}
      {source && (
        <div className="mt-3">
          <SourceBadge source={source} />
        </div>
      )}
    </div>
  );
};
