/**
 * Root component of the dashboard. Imported by main.tsx.
 *
 * On mount it calls loadData() from store/dataStore.ts, which fetches every JSON
 * file the app uses from public/data/ (full list in docs/HOW_DATA_MOVES.md).
 *   - While the requests run, it shows LoadingScreen.
 *   - If baseline_fin.json is missing or is not valid JSON, it shows ErrorScreen
 *     and no page mounts. Other missing files do not block startup; the page that
 *     needs one shows its own empty state.
 *   - Otherwise it draws the fixed Header, the Sidebar, and one page chosen by
 *     activeTab in store/scenarioStore.ts.
 *
 * There is no router. The URL never changes, and a browser refresh goes back to
 * the Overview page ('introduction').
 */
import { useEffect } from 'react';
import { Header } from '@/components/layout/Header';
import { Sidebar } from '@/components/layout/Sidebar';
import { useDataStore } from '@/store/dataStore';
import { useScenarioStore } from '@/store/scenarioStore';
import { BaselinePage } from '@/pages/BaselinePage';
import { IntroductionPage } from '@/pages/IntroductionPage';
import { ComparisonPage } from '@/pages/ComparisonPage';
import { ScenarioComparisonPage } from '@/pages/ScenarioComparisonPage';
import { SensitivityPage } from '@/pages/SensitivityPage';
import { ReferencesPage } from '@/pages/ReferencesPage';

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-uga-light-gray">
      <div className="text-center">
        <div className="mx-auto mb-4 h-16 w-16 animate-spin rounded-full border-4 border-uga-red border-t-transparent" />
        <p className="font-semibold text-uga-black">Loading QMRA Data</p>
        <p className="mt-1 text-base text-uga-dark-gray">Preparing Monte Carlo simulation results...</p>
      </div>
    </div>
  );
}

function ErrorScreen({ message }: { message: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-uga-light-gray px-6">
      <div className="max-w-md rounded-md border border-uga-danger/40 bg-white p-6 text-center shadow-sm">
        <p className="font-semibold text-uga-danger">Failed to load simulation data</p>
        <p className="mt-2 text-base text-uga-dark-gray">{message}</p>
      </div>
    </div>
  );
}

function App() {
  const { baseline, loading, error, loadData } = useDataStore();
  const { activeTab } = useScenarioStore();

  // loadData is a stable Zustand action, so this runs once per mount. In `npm run dev`,
  // React StrictMode mounts twice, so the browser shows each request twice there.
  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <LoadingScreen />;
  // loadData sets `error` whenever baseline_fin.json is missing, so !baseline is a backstop.
  if (error || !baseline) return <ErrorScreen message={error ?? 'Unknown error'} />;

  return (
    <div className="min-h-screen bg-uga-light-gray">
      <Header />
      <Sidebar />
      {/* pt-16 clears the fixed header (h-16); pl-64 clears the fixed sidebar (w-64). */}
      <main className="min-h-screen pt-16 pl-64">
        <div className="p-6">
          {/* activeTab values are the PageId union in store/scenarioStore.ts. Sidebar sets it. */}
          {activeTab === 'introduction' && <IntroductionPage />}
          {activeTab === 'baseline' && <BaselinePage />}
          {activeTab === 'sensitivity' && <SensitivityPage />}
          {activeTab === 'comparison' && <ComparisonPage />}
          {activeTab === 'scenarioComparison' && <ScenarioComparisonPage />}
          {activeTab === 'references' && <ReferencesPage />}
        </div>
      </main>
    </div>
  );
}

export default App;
