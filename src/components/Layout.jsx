import { BarChart3, BriefcaseBusiness, ClipboardList, Network, Search, Users } from 'lucide-react';

import { Metric } from './ui.jsx';
import { calculateDashboard } from '../lib/calculations.js';

const navItems = [
  { id: 'clients', label: 'Klienti', icon: Users },
  { id: 'ka1', label: 'KA1-Individuální podpora', icon: ClipboardList },
  { id: 'ka2', label: 'KA2-Case management', icon: BriefcaseBusiness },
  { id: 'ka2network', label: 'KA2-Tvorba sítě', icon: Network },
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 }
];

export default function Layout({ activeView, setActiveView, data, topSearch = '', setTopSearch, children }) {
  const dashboard = calculateDashboard(data);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="title-block">
          <div className="eyebrow">Interní pracovní aplikace</div>
          <h1>PROJEKTOVÉ VÝKAZNICTVÍ - SOCIÁLNÍ PRÁCE MORAVSKÝ BEROUN</h1>
        </div>
        <div className="top-metrics">
          <Metric label="Klienti v registru" value={dashboard.clientsTotal} />
          <Metric label="Uložené aktivity" value={dashboard.performanceCount + dashboard.meetingCount + data.caseManagement.length} />
          <label className="top-search">
            <Search size={16} />
            <input
              value={topSearch}
              onChange={(event) => setTopSearch?.(event.target.value)}
              placeholder="Hledat klienta nebo profil..."
            />
          </label>
        </div>
      </header>

      <nav className="nav-tabs" aria-label="Hlavní navigace">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={activeView === item.id ? 'active' : ''}
              onClick={() => setActiveView(item.id)}
            >
              <Icon size={17} />
              {item.label}
            </button>
          );
        })}
      </nav>

      <main>{children}</main>
    </div>
  );
}




