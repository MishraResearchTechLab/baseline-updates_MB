/**
 * Sidebar
 *
 * The dark navigation column on the left (256px wide, below the header).
 * It has one button per page and a "Model Setup" footer.
 *
 * Navigation: clicking a button calls `setActiveTab(id)` in the scenario
 * store. App.tsx reads `activeTab` and renders the matching page. There is no
 * router and no URL per page, so a browser refresh goes back to Overview.
 *
 * Yellow dot: buttons with `requiresScenarioData: true` (Sensitivity Analysis
 * and Sensitivity Analysis Comparison) show a small yellow dot while any of
 * the five sweep files is missing from the data store (wildlife and
 * irrigation intensity, and the three prevalence files). The button still
 * works. The page itself explains which files are missing.
 *
 * Footer: region, field size and plant count come from FIELD_INFO in
 * constants/index.ts. "Simulation runs" is `baseline.summary.iterations`
 * from baseline_fin.json, or "N/A" if that file did not load.
 *
 * Used by: App.tsx.
 */
import { BookOpen, BarChart2, TrendingUp, GitCompare, Layers, Library } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useScenarioStore, type PageId } from '@/store/scenarioStore';
import { useDataStore } from '@/store/dataStore';
import { FIELD_INFO } from '@/constants';

interface NavItem {
  /** Page id written to `activeTab` in the scenario store. */
  id: PageId;
  label: string;
  icon: React.ReactNode;
  /** Small second line under the label. */
  desc: string;
  /** True when the page needs the sweep JSON files. Drives the yellow dot. */
  requiresScenarioData: boolean;
}

// Order here is the order on screen. To add a page, add a PageId in
// store/scenarioStore.ts, an entry here, and a case in App.tsx.
const navItems: NavItem[] = [
  { id: 'introduction', label: 'Overview', icon: <BookOpen size={16} />, desc: 'Model scope and structure', requiresScenarioData: false },
  { id: 'baseline', label: 'Baseline & Scenarios', icon: <BarChart2 size={16} />, desc: 'Explore farm conditions', requiresScenarioData: false },
  { id: 'sensitivity', label: 'Sensitivity Analysis', icon: <TrendingUp size={16} />, desc: 'Explore parameter effects', requiresScenarioData: true },
  { id: 'comparison', label: 'Sensitivity Analysis Comparison', icon: <GitCompare size={16} />, desc: 'Compare selected sensitivity analysis', requiresScenarioData: true },
  { id: 'scenarioComparison', label: 'Scenario Comparison', icon: <Layers size={16} />, desc: 'Compare selected scenarios', requiresScenarioData: false },
  { id: 'references', label: 'Model & Data Sources', icon: <Library size={16} />, desc: 'Assumptions and references', requiresScenarioData: false },
];

export function Sidebar() {
  const { activeTab, setActiveTab } = useScenarioStore();
  const { baseline, wildlife, irrigation, wildlifePrevalence, irrigationPrevalence, bothPrevalence } =
    useDataStore();
  // True only when all five sweep files loaded. `baseline` is not part of this check.
  const scenarioDataReady = Boolean(
    wildlife && irrigation && wildlifePrevalence && irrigationPrevalence && bothPrevalence,
  );
  const iterations = baseline?.summary.iterations;

  return (
    <aside className="fixed top-16 bottom-0 left-0 flex w-64 flex-col bg-uga-sidebar-bg">
      <nav className="flex-1 space-y-1 p-3">
        {navItems.map((item) => {
          const pending = item.requiresScenarioData && !scenarioDataReady;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={cn(
                'flex w-full items-start gap-3 rounded-md px-3 py-2.5 text-left transition-colors',
                active ? 'bg-uga-sidebar-active text-white' : 'text-uga-sidebar-text hover:bg-white/10',
              )}
            >
              <span className={cn('mt-0.5', active ? 'text-white' : 'text-white/70')}>{item.icon}</span>
              <span className="flex-1">
                <span className="flex items-center gap-1.5 text-lg font-medium">
                  {item.label}
                  {pending && (
                    <span
                      title="Awaiting Scenario_Updated.m export files"
                      className="h-1.5 w-1.5 rounded-full bg-uga-warning"
                    />
                  )}
                </span>
                <span className={cn('block text-base', active ? 'text-white/80' : 'text-white/50')}>{item.desc}</span>
              </span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        <p className="mb-2 text-sm font-medium tracking-wide text-white/40">Model Setup</p>
        <div className="space-y-1.5 text-base text-white/70">
          <p>Region: {FIELD_INFO.location}</p>
          <p>Field size: {FIELD_INFO.fieldSize}</p>
          <p>Plants: {FIELD_INFO.totalPlants.toLocaleString()}</p>
          <p>Simulation runs: {iterations ? iterations.toLocaleString() : 'N/A'}</p>
        </div>
      </div>
    </aside>
  );
}
