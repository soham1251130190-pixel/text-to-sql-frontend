import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Database,
  ExternalLink,
  GitBranch,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  RefreshCw,
  SearchCode,
  TerminalSquare,
  Users,
  X,
} from 'lucide-react';
import type { HealthStatus } from '../../types/api';

interface NavItem {
  path: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  section: string;
}

const NAV_ITEMS: NavItem[] = [
  { path: '/', label: 'Ask Your Database', icon: MessageSquareText, section: 'Query' },
  { path: '/overview', label: 'Overview', icon: LayoutDashboard, section: 'Platform' },
  { path: '/architecture', label: 'System Architecture', icon: GitBranch, section: 'Platform' },
  { path: '/database', label: 'Database Explorer', icon: Database, section: 'Data & Retrieval' },
  { path: '/retrieval', label: 'Retrieval Lab', icon: SearchCode, section: 'Data & Retrieval' },
  { path: '/sql-workbench', label: 'SQL Workbench', icon: TerminalSquare, section: 'Execution' },
  { path: '/evaluation', label: 'Evaluation Center', icon: BarChart3, section: 'Research' },
  { path: '/team', label: 'Team Contributions', icon: Users, section: 'Research' },
  { path: '/documentation', label: 'Documentation', icon: BookOpen, section: 'Research' },
];

interface AppLayoutProps {
  health: HealthStatus | null;
  healthLoading: boolean;
  apiOffline: boolean;
  onRefreshHealth: () => void;
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  health,
  healthLoading,
  apiOffline,
  onRefreshHealth,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const currentNav = NAV_ITEMS.find((item) => item.path === location.pathname) ?? NAV_ITEMS[0];

  const renderStatusPill = () => {
    if (healthLoading) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
          <span className="h-2 w-2 animate-pulse rounded-full bg-slate-400" />
          Checking API...
        </span>
      );
    }
    if (apiOffline || !health) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700">
          <span className="h-2 w-2 rounded-full bg-rose-500" />
          API Offline
        </span>
      );
    }
    if (health.query_execution_available) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800">
          <span className="h-2 w-2 rounded-full bg-teal-500" />
          Live SQL + Retrieval Ready
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
        <span className="h-2 w-2 rounded-full bg-amber-500" />
        Offline Retrieval Ready (No Live DB/LLM)
      </span>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-200">
      <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
        <div>
          <div className="text-sm font-bold tracking-tight text-white">Text-to-SQL</div>
          <div className="text-[11px] font-medium text-teal-400">Microfinance Analytics</div>
        </div>
        <button
          type="button"
          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-blue-600/20 text-white ring-1 ring-inset ring-blue-500/40'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0 text-teal-400" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-4 text-xs text-slate-400">
        <div className="font-medium text-slate-300">lending_sample</div>
        <div className="mt-0.5">7 tables · 86 columns · 15 rules</div>
        <a
          href="https://github.com/swaraliisalunkhe/text_to_sql"
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 text-blue-400 hover:text-blue-300"
        >
          <span>GitHub Repository</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <span>Platform</span>
                <span>/</span>
                <span className="font-medium text-slate-700">{currentNav.section}</span>
              </div>
              <h1 className="text-base font-semibold text-slate-900 sm:text-lg">
                {currentNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {renderStatusPill()}
            <button
              type="button"
              onClick={onRefreshHealth}
              title="Refresh backend connection status"
              className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <RefreshCw className={`h-4 w-4 ${healthLoading ? 'animate-spin' : ''}`} />
            </button>
            <a
              href="https://github.com/swaraliisalunkhe/text_to_sql"
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 sm:inline-flex"
            >
              <span>GitHub</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
};
