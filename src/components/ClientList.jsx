import { ChevronRight, Clock3, FileText, Plus, Search, UserRound, UsersRound } from 'lucide-react';

import { calculateClientSummary, clientName, formatHours } from '../lib/calculations.js';
import { Button, Card, TextInput } from './ui.jsx';

export default function ClientList({ clients, data, clientsSource, clientsError, selectedId, setSelectedId, query, setQuery, onAddClient }) {
  const normalized = query.toLowerCase();
  const filtered = clients.filter((client) => {
    const haystack = [
      client.klient_id,
      clientName(client),
      client.birthDate,
      client.gender,
      client.address,
      client.municipality,
      client.postalCode,
      client.phone,
      client.email,
      client.labourMarketStatus,
      client.education,
      client.disadvantageType,
      client.caseManagementNeed,
      client.caseManagementReason,
      client.note
    ].filter(Boolean).join(' ').toLowerCase();
    return haystack.includes(normalized);
  });

  return (
    <Card
      className="client-registry-panel"
    >
      <div className="registry-heading">
        <div className="section-icon"><UsersRound size={18} /></div>
        <div>
          <h2>Klientský registr</h2>
          <p>{filtered.length} klientů v aktuálním výběru · {clientsSource === 'google-sheet' ? 'Google Sheet' : 'lokální data'}</p>
        </div>
      </div>
      <Button onClick={onAddClient}><Plus size={15} /> Přidat klienta</Button>
      {clientsSource === 'local-error' && (
        <div className="source-warning">
          Google Sheet se nepodařilo načíst. Aplikace zatím používá lokální data.
          <span>{clientsError}</span>
        </div>
      )}
      <div className="search-row">
        <Search size={18} />
        <TextInput value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Hledat klienta, kontakt, obec, profil..." />
      </div>
      <div className="client-list">
        {filtered.map((client) => {
          const summary = calculateClientSummary(client.klient_id, data);
          return (
            <button
              key={client.klient_id}
              type="button"
              className={`client-item ${selectedId === client.klient_id ? 'selected' : ''}`}
              onClick={() => setSelectedId(client.klient_id)}
            >
              <div className="client-main">
                <strong>{clientName(client)}</strong>
                <span>{client.municipality || 'Bez obce'} · {client.status || 'Bez stavu'}</span>
              </div>
              <ChevronRight className="client-arrow" size={16} />
              <div className="client-pills">
                <span><UserRound size={12} /> ID {client.klient_id}</span>
                <span><Clock3 size={12} /> {formatHours(summary.hours)} h</span>
                <span><FileText size={12} /> {summary.performanceCount} aktivit</span>
                <span className="docs-pill">{summary.outreachCount + (summary.inCaseManagement ? 1 : 0)} dokumentů</span>
              </div>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

