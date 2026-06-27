import { useState } from 'react';

import {
  Bot,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Check,
  Clock3,
  Download,
  FileText,
  FolderOpen,
  GraduationCap,
  Home,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Printer,
  ShieldAlert,
  UserRound
} from 'lucide-react';

import { Badge, Button, Card, EmptyState } from './ui.jsx';
import {
  buildClientTimeline,
  calculateClientSummary,
  clientName,
  formatHours,
  getClientSupportByType
} from '../lib/calculations.js';

const InfoTile = ({ icon: Icon, label, value }) => (
  <div className="client-info-tile">
    <span><Icon size={13} /> {label}</span>
    <strong>{value || 'Neuvedeno'}</strong>
  </div>
);

const DetailRow = ({ label, value }) => (
  <div className="detail-row"><span>{label}</span><strong>{value || 'Neuvedeno'}</strong></div>
);

const escapeHtml = (value) => String(value || '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');

const formatDate = (value) => value || 'Neuvedeno';

const recordBody = (item) => String(item.documentText || item.description || item.result || 'Bez textu zapisu.');

const printRecords = (client, records) => {
  const printable = records.filter(Boolean);
  if (!printable.length) return;
  const win = window.open('', '_blank', 'width=900,height=700');
  if (!win) return;
  const rows = printable.map((item) => `
    <section class="record">
      <h2>${escapeHtml(item.type || 'Zapis')}</h2>
      <div class="meta">
        <strong>Klient:</strong> ${escapeHtml(client?.klient_id)}<br />
        <strong>Datum:</strong> ${escapeHtml(item.date || 'bez data')}<br />
        <strong>Aktivita:</strong> ${escapeHtml(item.ka || '')}<br />
        <strong>Pracovnik:</strong> ${escapeHtml(item.worker || '')}
      </div>
      <pre>${escapeHtml(recordBody(item))}</pre>
    </section>
  `).join('');
  win.document.write(`<!doctype html><html lang="cs"><head><meta charset="utf-8" /><title>Zapis klienta</title><style>
    body{font-family:Arial,sans-serif;margin:32px;color:#111827}h1{font-size:22px;margin:0 0 18px}.record{page-break-after:always;border-bottom:1px solid #d1d5db;margin-bottom:24px;padding-bottom:24px}h2{font-size:17px;margin:0 0 8px}.meta{font-size:13px;color:#374151;margin:0 0 14px;line-height:1.5}pre{white-space:pre-wrap;font-family:Arial,sans-serif;font-size:14px;line-height:1.55} .signature{margin-top:48px;display:grid;grid-template-columns:1fr 1fr;gap:48px}.line{border-top:1px solid #111827;padding-top:8px;font-size:12px;text-align:center}
  </style></head><body><h1>Klientska osa - ${escapeHtml(clientName(client))}</h1>${rows}<div class="signature"><div class="line">podpis pracovnika</div><div class="line">podpis klienta</div></div></body></html>`);
  win.document.close();
  win.focus();
  win.print();
};

export default function ClientDetail({ client, data, onEditClient, onEditRecord, onDeleteRecord, onGeneratePlanAi, onAcceptPlanAi, onEnsureClientFolder, folderBusy = false, folderError = '' }) {
  const [selectedPrintIds, setSelectedPrintIds] = useState([]);
  const [expandedIds, setExpandedIds] = useState([]);
  const [planAiDrafts, setPlanAiDrafts] = useState({});
  const [planAiBusyId, setPlanAiBusyId] = useState('');
  const [planAiError, setPlanAiError] = useState('');
  const [planAiSavedIds, setPlanAiSavedIds] = useState([]);

  if (!client) return <EmptyState>Vyberte klienta ze seznamu vlevo.</EmptyState>;

  const summary = calculateClientSummary(client.klient_id, data);
  const timeline = buildClientTimeline(client.klient_id, data);
  const supportByType = getClientSupportByType(client.klient_id, data);
  const currentPlan = (data.individualPlans || []).find((plan) => plan.klient_id === client.klient_id);
  const printableTimeline = timeline.filter((item) => item.printable);
  const documentCount = printableTimeline.length + Number(Boolean(client.monitoring_list_url));
  const selectedRecords = printableTimeline
    .filter((item) => selectedPrintIds.includes(`${item.source}-${item.id}`))
    .map((item) => ({ ...item, documentText: planAiDrafts[`${item.source}-${item.id}`] || item.documentText }));
  const selectedPrintableCount = selectedRecords.length;

  const togglePrintSelection = (id) => {
    setSelectedPrintIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };

  const toggleExpanded = (id) => {
    setExpandedIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };

  const copySummary = () => {
    const text = `${clientName(client)} (${client.klient_id}) - ${summary.performanceCount + summary.meetingCount} aktivit, ${formatHours(summary.hours)} hodin, stav: ${client.status || 'neuvedeno'}. Zakazka: ${client.note || 'neuvedeno'}`;
    navigator.clipboard?.writeText(text);
  };

  const generatePlanAi = async (item, itemKey) => {
    if (!onGeneratePlanAi) return;
    setPlanAiBusyId(itemKey);
    setPlanAiError('');
    try {
      const text = await onGeneratePlanAi(item);
      setPlanAiDrafts((current) => ({ ...current, [itemKey]: text || '' }));
      setExpandedIds((current) => current.includes(itemKey) ? current : [...current, itemKey]);
    } catch (error) {
      setPlanAiError(error.message || String(error));
    } finally {
      setPlanAiBusyId('');
    }
  };

  const acceptPlanAi = async (item, itemKey) => {
    if (!onAcceptPlanAi) return;
    const text = String(planAiDrafts[itemKey] || '').trim();
    setPlanAiBusyId(itemKey);
    setPlanAiError('');
    try {
      const acceptedText = await onAcceptPlanAi(item, text);
      setPlanAiDrafts((current) => ({ ...current, [itemKey]: acceptedText || text }));
      setPlanAiSavedIds((current) => current.includes(itemKey) ? current : [...current, itemKey]);
    } catch (error) {
      setPlanAiError(error.message || String(error));
    } finally {
      setPlanAiBusyId('');
    }
  };

  return (
    <div className="client-detail-shell">
      <Card className="client-profile-panel">
        <div className="client-profile-head">
          <div className="profile-title">
            <div className="section-icon"><UserRound size={18} /></div>
            <div><h2>{clientName(client)}</h2></div>
          </div>
          <div className="profile-actions">
            <Button variant="ghost" onClick={copySummary}><Bot size={15} /> Shrnout zakázku AI</Button>
            <Button variant="secondary" onClick={() => onEditClient(client)}><Pencil size={15} /> Upravit klienta</Button>
          </div>
        </div>

        <div className="client-profile-grid">
          <InfoTile icon={Home} label="Adresa" value={client.address} />
          <InfoTile icon={Phone} label="Kontakt" value={client.phone || client.email} />
          <InfoTile icon={MapPin} label="Spádové město" value={client.municipality} />
          <div className="project-state-card">
            <span>Projektový stav</span>
            <dl>
              <div><dt>Interní ID</dt><dd>{client.klient_id}</dd></div>
              <div><dt>Status klienta</dt><dd>{client.status || 'Neuvedeno'}</dd></div>
              <div><dt>Datum vstupu</dt><dd>{client.entryDate || 'Neuvedeno'}</dd></div>
              <div><dt>Datum výstupu</dt><dd>{client.exitDate || 'Neuvedeno'}</dd></div>
            </dl>
          </div>
          <InfoTile icon={GraduationCap} label="Vzdělání" value={client.education} />
          <InfoTile icon={BriefcaseBusiness} label="Postavení na trhu práce" value={client.labourMarketStatus} />
          <InfoTile icon={ShieldAlert} label="Znevýhodnění" value={client.disadvantageType} />
          <InfoTile icon={Mail} label="E-mail" value={client.email} />
        </div>

        <div className="drive-panel">
          <div>
            <strong>Google Drive klienta</strong>
            <p>Akce vytvoří složku klienta a vyplněný monitorovací list.</p>
          </div>
          <div className="drive-actions">
            <Button variant="ghost" disabled={!client.drive_folder_url} onClick={() => client.drive_folder_url && window.open(client.drive_folder_url, '_blank', 'noopener,noreferrer')}><FolderOpen size={15} /> Otevřít složku</Button>
            <Button variant="ghost" disabled={!client.monitoring_list_url} onClick={() => client.monitoring_list_url && window.open(client.monitoring_list_url, '_blank', 'noopener,noreferrer')}><FileText size={15} /> Otevřít MON list</Button>
            <Button variant="ghost" disabled={folderBusy} onClick={() => onEnsureClientFolder?.(client)}><FolderOpen size={15} /> {client.drive_folder_url ? 'Aktualizovat MON list' : 'Vytvořit složku a MON list'}</Button>
          </div>
          {folderError && <div className="form-error drive-error">{folderError}</div>}
        </div>
      </Card>

      <Card className="support-panel">
        <div className="card-head compact-head">
          <div className="profile-title">
            <div className="section-icon violet"><BriefcaseBusiness size={18} /></div>
            <div>
              <h2>Podpory podle typu</h2>
              <p>Počet podpor a čas podpory za jednotlivé typy klientských aktivit.</p>
            </div>
          </div>
        </div>
        <table className="support-table">
          <thead><tr><th>Typ podpory</th><th>Počet</th><th>Hodiny</th></tr></thead>
          <tbody>
            {supportByType.map((row) => <tr key={row.type}><td>{row.type}</td><td>{row.count}</td><td>{formatHours(row.hours)} h</td></tr>)}
            <tr><td><strong>Celkem</strong></td><td><strong>{summary.performanceCount + summary.meetingCount}</strong></td><td><strong>{formatHours(summary.hours)} h</strong></td></tr>
          </tbody>
        </table>
      </Card>

      <Card className="client-axis-panel">
        <div className="card-head compact-head">
          <div className="profile-title">
            <div className="section-icon"><Clock3 size={18} /></div>
            <div>
              <h2>Klientská osa</h2>
              <p>Přehled klientské cesty od zařazení přes KA1-Individuální podporu, KA2-Case management a dokumenty.</p>
            </div>
          </div>
          <Button variant="secondary" disabled={selectedPrintableCount === 0} onClick={() => printRecords(client, selectedRecords)}><Printer size={15} /> Tisk vybraných záznamů ({selectedPrintableCount})</Button>
        </div>

        <div className="axis-stats">
          <div><span>Položky na ose</span><strong>{timeline.length}</strong></div>
          <div><span>Čas podpory</span><strong>{formatHours(summary.hours)} h</strong></div>
          <div><span>Dokumenty</span><strong>{documentCount}</strong></div>
          <div><span>Aktuální stav</span><strong>{client.status || 'Neuvedeno'}</strong></div>
        </div>

        <div className="client-axis">
          {timeline.length === 0 && <EmptyState>Klient zatím nemá žádné uložené záznamy.</EmptyState>}
          {timeline.map((item) => {
            const itemKey = `${item.source}-${item.id}`;
            const isExpanded = expandedIds.includes(itemKey);
            const aiPlanText = planAiDrafts[itemKey] || item.acceptedPlanText || '';
            const planAiAccepted = planAiSavedIds.includes(itemKey) || Boolean(item.acceptedPlanText);
            const body = aiPlanText || recordBody(item);
            return (
              <article key={itemKey} className="axis-row">
                <div className="axis-date">
                  <label><span>Tisk</span><input type="checkbox" disabled={!item.printable} checked={selectedPrintIds.includes(itemKey)} onChange={() => togglePrintSelection(itemKey)} /></label>
                  <strong>{item.date || 'bez data'}</strong>
                  <span className="axis-dot" />
                </div>
                <div className="axis-card">
                  <div className="axis-card-head">
                    <div>
                      <Badge tone={item.ka === 'KA1' ? 'blue' : 'green'}>{item.ka === 'KA1' ? 'KA1-Individuální podpora' : item.ka === 'KA2' ? 'KA2-Case management' : item.ka}</Badge>
                      <Badge tone="slate">{item.type}</Badge>
                    </div>
                    <div className="timeline-actions">
                      <Button variant="secondary" onClick={() => toggleExpanded(itemKey)}>{isExpanded ? 'Skrýt' : 'Detail'}</Button>
                      {item.source === 'individualPlan' && <Button variant="secondary" disabled={planAiBusyId === itemKey} onClick={() => generatePlanAi(item, itemKey)}><Bot size={14} /> {planAiBusyId === itemKey ? 'Generuji...' : 'Generovat AI'}</Button>}
                      <Button variant="ghost" onClick={() => onEditRecord(item)}><Pencil size={14} /> Upravit</Button>
                      {(item.source === 'performance' || item.source === 'meeting') && <Button variant="ghost" onClick={() => onDeleteRecord?.(item)}>Smazat</Button>}
                      {item.documentUrl && <Button variant="ghost" onClick={() => window.open(item.documentUrl, '_blank', 'noopener,noreferrer')}><FileText size={14} /> Otevřít dokument</Button>}
                      {item.printable && <Button variant="ghost" onClick={() => printRecords(client, [{ ...item, documentText: aiPlanText || item.documentText }])}><Download size={14} /> Tisk zápisu</Button>}
                    </div>
                  </div>
                  <h3><FileText size={17} /> {item.type} - {clientName(client)}</h3>
                  <p>{item.description || body.slice(0, 420) || 'Bez popisu.'}</p>
                  <p className="muted">Výsledek / závěr: {item.result || 'neuvedeno'}</p>
                  {isExpanded && (
                    <div className="axis-detail-box">
                      <DetailRow label="Datum" value={item.date || 'bez data'} />
                      <DetailRow label="Klíčová aktivita" value={item.ka} />
                      <DetailRow label="Typ" value={item.type} />
                      <DetailRow label="Pracovník" value={item.worker || item.created_by} />
                      <DetailRow label="Čas podpory" value={item.hours ? `${formatHours(item.hours)} h` : ''} />
                      <DetailRow label="Stav" value={item.status || 'Platný'} />
                      {item.source === 'individualPlan' && (
                        <div className="axis-ai-panel">
                          <div className="axis-ai-head">
                            <strong>AI návrh individuálního plánu</strong>
                            <Button variant="secondary" disabled={planAiBusyId === itemKey} onClick={() => generatePlanAi(item, itemKey)}><Bot size={14} /> {planAiBusyId === itemKey ? 'Generuji...' : 'Generovat AI'}</Button>
                            <Button variant="secondary" disabled={planAiBusyId === itemKey || !String(aiPlanText || '').trim()} onClick={() => acceptPlanAi(item, itemKey)}>{planAiAccepted ? 'Návrh přijat' : 'Přijmout návrh'}</Button>
                          </div>
                          <textarea
                            value={aiPlanText}
                            onChange={(event) => setPlanAiDrafts((current) => ({ ...current, [itemKey]: event.target.value }))}
                            rows={aiPlanText ? 12 : 3}
                            placeholder="Klikněte na Generovat AI. Návrh se zobrazí zde a po přijetí se uloží do detailu i tisku."
                          />
                          {planAiError && <div className="form-error">{planAiError}</div>}
                        </div>
                      )}
                      <div className="axis-document-text">
                        <strong>{aiPlanText ? 'Text použitý pro detail a tisk' : 'Uložený text dokumentu'}</strong>
                        <p>{body}</p>
                      </div>
                    </div>
                  )}
                  <div className="axis-footer">
                    <span><CalendarDays size={13} /> {item.date || 'bez data'}</span>
                    {item.hours ? <span><Clock3 size={13} /> {formatHours(item.hours)} h</span> : null}
                    <span><Building2 size={13} /> {item.worker || 'test-user'}</span>
                    <span><Check size={13} /> {item.status || 'Platný'}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </Card>
    </div>
  );
}


