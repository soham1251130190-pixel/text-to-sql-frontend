import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { useHealth } from './hooks/useHealth';
import { Architecture } from './pages/Architecture';
import { AskDatabase } from './pages/AskDatabase';
import { DatabaseExplorer } from './pages/DatabaseExplorer';
import { Documentation } from './pages/Documentation';
import { EvaluationCenter } from './pages/EvaluationCenter';
import { Overview } from './pages/Overview';
import { RetrievalLab } from './pages/RetrievalLab';
import { SQLWorkbench } from './pages/SQLWorkbench';
import { TeamContributions } from './pages/TeamContributions';

export function App() {
  const { health, loading, offline, refresh } = useHealth();

  return (
    <BrowserRouter>
      <AppLayout
        health={health}
        healthLoading={loading}
        apiOffline={offline}
        onRefreshHealth={refresh}
      >
        <Routes>
          <Route
            path="/"
            element={<AskDatabase health={health} apiOffline={offline} />}
          />
          <Route path="/overview" element={<Overview />} />
          <Route path="/architecture" element={<Architecture />} />
          <Route path="/database" element={<DatabaseExplorer />} />
          <Route path="/retrieval" element={<RetrievalLab />} />
          <Route
            path="/sql-workbench"
            element={<SQLWorkbench health={health} apiOffline={offline} />}
          />
          <Route path="/evaluation" element={<EvaluationCenter />} />
          <Route path="/team" element={<TeamContributions />} />
          <Route path="/documentation" element={<Documentation />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppLayout>
    </BrowserRouter>
  );
}

export default App;
