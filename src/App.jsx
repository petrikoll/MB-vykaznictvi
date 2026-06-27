import { useEffect, useMemo, useState } from 'react';

import ClientDetail from './components/ClientDetail.jsx';
import ClientList from './components/ClientList.jsx';
import Layout from './components/Layout.jsx';
import {
  ClientForm,
  IndividualPlanForm,
  KA1PerformanceForm,
  KA2CaseManagementForm,
  KA2CaseForm,
  KA2MeetingForm,
  NetworkMeetingForm,
  PartnerNetworkForm,
  ReadOnlyIndividualPlanPanel,
  emptyCase,
  emptyClient,
  emptyIndividualPlan,
  emptyMeeting,
  emptyNetworkMeeting,
  emptyPartner,
  emptyPerformance
} from './components/forms.jsx';
import { Badge, Button, Card, EmptyState } from './components/ui.jsx';
import { repository } from './data/repository.js';
import { calculateDashboard, clientName, formatHours } from './lib/calculations.js';
import { generateAiDocument } from './lib/ai.js';
import { printAttendanceSheet, printMeetingRecord, printNetworkAttendanceSheet } from './lib/print.js';

const clientById = (clients, id) => clients.find((client) => client.klient_id === id);
const todayIso = () => new Date().toISOString().slice(0, 10);
const KA1_ONE_OFF_GOAL = 'Jednorázová zakázka';
const KA2_DEFAULT_TYPE = 'case management - individuální práce s klientem';

const parseKa1TimeToMinutes = (value) => {
  const match = String(value || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
};

const escapeRegExp = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const redactSensitiveClientData = (text, client) => {
  if (!client) return text;
  const values = [
    client.firstName,
    client.lastName,
    [client.firstName, client.lastName].filter(Boolean).join(' '),
    [client.lastName, client.firstName].filter(Boolean).join(' '),
    client.birthDate
  ].map((value) => String(value || '').trim()).filter((value) => value.length >= 2);

  return values.reduce((current, value) => current.replace(new RegExp(escapeRegExp(value), 'gi'), '[anonymizovano]'), text);
};


const DOCUMENT_SECTION_HEADINGS = [
  'prubeh / popis podpory', 'popis podpory', 'prubeh', 'popis', 'vysledek', 'zaver', 'zavery',
  'navazujici krok', 'dalsi postup', 'dohody', 'datum', 'typ podpory', 'forma poskytovani', 'cil ip', 'zapojeni akteri'
];

const normalizeHeading = (value) => String(value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .trim()
  .replace(/:$/, '')
  .toLowerCase();

const extractDocumentSection = (text, labels) => {
  const wanted = labels.map(normalizeHeading);
  const known = DOCUMENT_SECTION_HEADINGS.map(normalizeHeading);
  const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
  const collected = [];
  let collecting = false;

  for (const line of lines) {
    const heading = normalizeHeading(line);
    if (wanted.includes(heading)) {
      collecting = true;
      continue;
    }
    if (collecting && known.includes(heading)) break;
    if (collecting) collected.push(line);
  }

  return collected.join('\n').trim();
};

const formatSpecificFieldsForDocument = (specificFields = {}) => Object.entries(specificFields || {})
  .filter(([, value]) => String(value || '').trim())
  .map(([key, value]) => `${key}: ${value}`)
  .join('\n');
const mergePerformanceWithDocumentText = (draft, documentText) => ({
  ...draft,
  description: draft.description || extractDocumentSection(documentText, ['prubeh / popis podpory', 'popis podpory', 'prubeh', 'popis']),
  result: draft.result || extractDocumentSection(documentText, ['vysledek', 'zaver', 'zavery']),
  nextStep: draft.nextStep || extractDocumentSection(documentText, ['navazujici krok', 'dalsi postup'])
});

const mergeMeetingWithDocumentText = (draft, documentText) => ({
  ...draft,
  course: draft.course || extractDocumentSection(documentText, ['prubeh / popis podpory', 'popis podpory', 'prubeh', 'popis']),
  conclusions: draft.conclusions || extractDocumentSection(documentText, ['vysledek', 'zaver', 'zavery']),
  nextSteps: draft.nextSteps || extractDocumentSection(documentText, ['navazujici krok', 'dalsi postup'])
});

const calculateKa1Hours = (timeFrom, timeTo) => {
  const from = parseKa1TimeToMinutes(timeFrom);
  const to = parseKa1TimeToMinutes(timeTo);
  if (from == null || to == null) return 0;
  const minutes = to >= from ? to - from : to + 24 * 60 - from;
  return minutes > 0 ? Math.round((minutes / 60) * 100) / 100 : 0;
};

const stripJsonFence = (value) => String(value || '')
  .trim()
  .replace(/^```(?:json)?\s*/i, '')
  .replace(/```$/i, '')
  .trim();

const parseAiJsonObject = (value) => {
  const text = stripJsonFence(value);
  try {
    return JSON.parse(text);
  } catch {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start !== -1 && end > start) return JSON.parse(text.slice(start, end + 1));
    throw new Error('AI nevratila strukturovany JSON navrh individualniho planu.');
  }
};

const normalizeAiTextValue = (value) => Array.isArray(value)
  ? value.map((item) => String(item || '').trim()).filter(Boolean).join('\n')
  : String(value || '').trim();

const sanitizeAcceptedPlanText = (value) => {
  const text = String(value || '').trim();
  if (!text) return '';
  const plain = stripJsonFence(text);
  if (/^\s*[\[{]/.test(plain) && /(strengthsAndLimits|identifiedBarriers|goalDescription|acceptedPlanText)/.test(plain)) return '';
  return text;
};

const normalizePlanGoalDraft = (goal, fallbackGoal, index) => ({
  goalId: fallbackGoal?.goalId || goal?.goalId || `goal-${index + 1}`,
  goalDescription: normalizeAiTextValue(goal?.goalDescription || fallbackGoal?.goalDescription),
  actionSteps: normalizeAiTextValue(goal?.actionSteps || goal?.steps || fallbackGoal?.actionSteps),
  targetDate: fallbackGoal?.targetDate || goal?.targetDate || goal?.deadline || goal?.term || '',
  isCompleted: Boolean(fallbackGoal?.isCompleted || goal?.isCompleted),
  goalEvaluation: normalizeAiTextValue(goal?.goalEvaluation || fallbackGoal?.goalEvaluation)
});

const normalizeStructuredPlanDraft = (sourcePlan, parsed, acceptedText = '') => {
  const sourceGoals = sourcePlan.goals || [];
  const parsedGoals = Array.isArray(parsed?.goals) ? parsed.goals : [];
  return {
    strengthsAndLimits: normalizeAiTextValue(parsed?.strengthsAndLimits || sourcePlan.strengthsAndLimits),
    identifiedBarriers: normalizeAiTextValue(parsed?.identifiedBarriers || sourcePlan.identifiedBarriers),
    goals: sourceGoals.length
      ? sourceGoals.map((goal, index) => normalizePlanGoalDraft(parsedGoals[index], goal, index))
      : parsedGoals.map((goal, index) => normalizePlanGoalDraft(goal, null, index)),
    finalEvaluation: normalizeAiTextValue(parsed?.finalEvaluation || sourcePlan.finalEvaluation),
    acceptedPlanText: sanitizeAcceptedPlanText(acceptedText || parsed?.acceptedPlanText || sourcePlan.acceptedPlanText)
  };
};

const buildStructuredPlanText = (plan) => {
  const goals = (plan.goals || [])
    .map((goal, index) => [
      `Cíl ${index + 1}: ${goal.goalDescription || 'neuvedeno'}`,
      goal.actionSteps ? `Akční kroky: ${goal.actionSteps}` : '',
      goal.targetDate ? `Termín: ${goal.targetDate}` : '',
      goal.goalEvaluation ? `Vyhodnocení: ${goal.goalEvaluation}` : ''
    ].filter(Boolean).join('\n'))
    .join('\n\n');
  const structuredText = [
    'Individu\u00e1ln\u00ed pl\u00e1n',
    plan.strengthsAndLimits ? `Silné stránky a limity:
${plan.strengthsAndLimits}` : '',
    plan.identifiedBarriers ? `Identifikované bariéry / potřeby:
${plan.identifiedBarriers}` : '',
    goals ? `Cíle:
${goals}` : '',
    plan.finalEvaluation ? `Závěrečné vyhodnocení:
${plan.finalEvaluation}` : ''
  ].filter(Boolean).join('\n\n');
  const acceptedText = String(plan.acceptedPlanText || '').trim();
  return [
    structuredText,
    acceptedText ? `Výstup dokumentu:
${acceptedText}` : ''
  ].filter(Boolean).join('\n\n');
};
const defaultKa2MeetingDraft = (clientId = '') => ({
  ...emptyMeeting,
  klient_id: clientId,
  date: todayIso(),
  meetingType: KA2_DEFAULT_TYPE,
  place: 'ambulantní',
  participantCount: '0',
  selectedPartnerIds: []
});

function RecordsTable({ title, records, columns, onEdit, extraActions }) {
  return (
    <Card title={title}>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {columns.map((column) => <th key={column.key}>{column.label}</th>)}
              <th>Akce</th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr key={record.vykon_id || record.case_management_id || record.meeting_id || record.partner_id || record.network_meeting_id}>
                {columns.map((column) => <td key={column.key}>{column.render ? column.render(record) : record[column.key]}</td>)}
                <td>
                  <div className="button-row compact">
                    <Button variant="secondary" onClick={() => onEdit(record)}>Upravit</Button>
                    {extraActions?.(record)}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {records.length === 0 && <EmptyState>Zatím nejsou uložené žádné záznamy.</EmptyState>}
      </div>
    </Card>
  );
}

function splitContactName(value) {
  const parts = String(value || '').trim().split(/\s+/).filter(Boolean);
  const titleIndex = parts.findIndex((part) => /^(bc\.?|mgr\.?|ing\.?|mudr\.?|judr\.?|phdr\.?)$/i.test(part));
  const title = titleIndex === 0 ? parts.shift() : '-';
  const firstName = parts.length > 1 ? parts[0] : '-';
  const lastName = parts.length > 1 ? parts.slice(1).join(' ') : (parts[0] || '-');
  return { title, firstName, lastName };
}

function PartnerRegistryTable({ partners, selectedIds, onToggle, onEdit, onPrint }) {
  return (
    <Card
      className="actor-registry-card"
      title="Uložený registr aktérů"
      action={<Button variant="secondary" onClick={onPrint} disabled={selectedIds.length === 0}>Vytvořit prezenční listinu</Button>}
    >
      {partners.length === 0 ? (
        <EmptyState>Zatím není uložený žádný aktér v síti.</EmptyState>
      ) : (
        <div className="actor-register-table-wrap">
          <table className="actor-register-table">
            <thead>
              <tr>
                <th>Titul</th>
                <th>Jméno</th>
                <th>Příjmení</th>
                <th>Subjekt</th>
                <th>Původ</th>
                <th>Prezenční listina</th>
                <th>Akce</th>
              </tr>
            </thead>
            <tbody>
              {partners.map((partner) => {
                const person = splitContactName(partner.contactPerson);
                const isSelected = selectedIds.includes(partner.partner_id);
                const roleLine = [partner.actorType, partner.role].filter(Boolean).join(', ');
                const contactLine = [partner.phone, partner.email].filter(Boolean).join(' / ');
                return (
                  <tr key={partner.partner_id}>
                    <td>{person.title}</td>
                    <td>{person.firstName}</td>
                    <td>{person.lastName}</td>
                    <td>
                      <strong>{partner.name || 'Neznámý subjekt'}</strong>
                      <small>{roleLine || '-'}</small>
                      {contactLine && <small>{contactLine}</small>}
                    </td>
                    <td>{partner.networkOrigin || 'stávající síť'}</td>
                    <td>
                      <label className="actor-register-check">
                        <input type="checkbox" checked={isSelected} onChange={(event) => onToggle(partner.partner_id, event.target.checked)} />
                        <span>Ano</span>
                      </label>
                    </td>
                    <td>
                      <div className="actor-register-actions">
                        <Button variant="ghost" onClick={() => onEdit(partner)}>Podrobnosti</Button>
                        <Button variant="secondary" onClick={() => onEdit(partner)}>Upravit</Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
function IndicatorIssueTable({ title, rows }) {
  return (
    <div className="indicator-check-section">
      <div className="indicator-check-head">
        <strong>{title}</strong>
        <span>{rows.length}</span>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>klient_id</th>
              <th>Jméno</th>
              <th>Příjmení</th>
              <th>Celkem hodin</th>
              <th>Chybějící údaj</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.klient_id}>
                <td>{row.klient_id}</td>
                <td>{row.firstName || '-'}</td>
                <td>{row.lastName || '-'}</td>
                <td>{formatHours(row.hours)}</td>
                <td>{(row.missingFields || []).join(', ') || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <EmptyState>Bez chybových záznamů.</EmptyState>}
      </div>
    </div>
  );
}

function IndicatorReadyList({ title, rows }) {
  return (
    <div className="indicator-ready-list">
      <div className="indicator-check-head">
        <strong>{title}</strong>
        <span>{rows.length}</span>
      </div>
      {rows.length ? (
        <div className="indicator-client-chips">
          {rows.map((row) => <span key={row.klient_id}>{row.klient_id} · {row.firstName} {row.lastName} · {formatHours(row.hours)} h</span>)}
        </div>
      ) : <EmptyState>Zatím žádný klient.</EmptyState>}
    </div>
  );
}
function SimpleClientCheckTable({ title, rows, emptyText }) {
  return (
    <div className="indicator-check-section">
      <div className="indicator-check-head">
        <strong>{title}</strong>
        <span>{rows.length}</span>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>klient_id</th><th>Jméno</th><th>Příjmení</th><th>Hodiny</th></tr></thead>
          <tbody>
            {rows.map((row) => <tr key={row.klient_id}><td>{row.klient_id}</td><td>{row.firstName || '-'}</td><td>{row.lastName || '-'}</td><td>{formatHours(row.hours)} h</td></tr>)}
          </tbody>
        </table>
        {rows.length === 0 && <EmptyState>{emptyText || 'Bez kontrolních záznamů.'}</EmptyState>}
      </div>
    </div>
  );
}

function GoalLinkCheckTable({ title, rows }) {
  return (
    <div className="indicator-check-section">
      <div className="indicator-check-head">
        <strong>{title}</strong>
        <span>{rows.length}</span>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Klient</th><th>Cíl IP</th><th>Výkony</th><th>Hodiny</th></tr></thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={`${row.klient_id}-${index}`}>
                <td>{row.klient_id} · {row.firstName} {row.lastName}</td>
                <td>{row.goal || '-'}</td>
                <td>{row.linkedCount || 0}</td>
                <td>{formatHours(row.linkedHours)} h</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <EmptyState>Všechny cíle IP mají navázaný výkon nebo zatím nejsou založené.</EmptyState>}
      </div>
    </div>
  );
}

function SupportAreaTable({ rows }) {
  return (
    <div className="indicator-check-section">
      <div className="indicator-check-head">
        <strong>Hodiny podle oblastí podpory</strong>
        <span>{rows.length}</span>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Oblast podpory</th><th>Výkony</th><th>Klienti</th><th>Hodiny</th></tr></thead>
          <tbody>
            {rows.map((row) => <tr key={row.area}><td>{row.area}</td><td>{row.count}</td><td>{row.clients}</td><td>{formatHours(row.hours)} h</td></tr>)}
          </tbody>
        </table>
        {rows.length === 0 && <EmptyState>Zatím nejsou uložené výkony s oblastí podpory.</EmptyState>}
      </div>
    </div>
  );
}
function Dashboard({ data }) {
  const dashboard = calculateDashboard(data);
  const meetingPercent = Math.min(100, Math.round((dashboard.meetingCount / dashboard.meetingGoal) * 100));
  const indicators = dashboard.indicators;
  const ip = dashboard.ipFulfillment;
  const items = [
    ['Účastníci projektu nad 40 hodin', `${indicators.participant600000.count} / ${indicators.participant600000.target}`],
    ['Osoby s podporou pod 40 hodin', `${indicators.serviceUse670102.count} / ${indicators.serviceUse670102.target}`],
    ['Počet klientů celkem', dashboard.clientsTotal],
    ['Počet aktivních klientů', dashboard.activeClients],
    ['Počet výkonů KA1-Individuální podpora', dashboard.performanceCount],
    ['Počet hodin KA1-Individuální podpora', formatHours(dashboard.performanceHours)],
    ['Počet depistáží', dashboard.outreachCount],
    ['Klienti v case managementu', dashboard.caseClients],
    ['Případová/multioborová setkání', dashboard.meetingCount],
    ['Zapojení aktéři sítě', dashboard.partnersInNetwork],
    ['Chybějící monitorovací údaje', dashboard.missingMonitoring]
  ];

  return (
    <div className="detail-stack">
      <Card title="Dashboard" description="Základní projektové souhrny bez zbytečných kontrolních upozornění.">
        <div className="dashboard-grid">
          {items.map(([label, value]) => (
            <div className="dashboard-card" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
      </Card>
      <Card title="Postup vůči cíli 15 setkání">
        <div className="progress-line">
          <div style={{ width: `${meetingPercent}%` }} />
        </div>
        <p className="muted">{dashboard.meetingCount} / {dashboard.meetingGoal} setkání, tedy {meetingPercent} % cíle.</p>
      </Card>
      <Card title="Kontrola započtení do indikátorů" description="Kontrola klientů podle hranice 40 hodin a povinných monitorovacích údajů.">
        <div className="indicator-summary-grid">
          <div className="summary-box"><span>Indikátor 600 000</span><strong>{indicators.participant600000.count} / {indicators.participant600000.target}</strong><p>Účastníci projektu nad 40 hodin.</p></div>
          <div className="summary-box"><span>Indikátor 670 102</span><strong>{indicators.serviceUse670102.count} / {indicators.serviceUse670102.target}</strong><p>Osoby s podporou pod 40 hodin.</p></div>
        </div>
        <div className="indicator-check-grid">
          <IndicatorIssueTable title="Klienti pod 40 hodin s chybějícími údaji" rows={indicators.serviceUse670102.missing} />
          <IndicatorIssueTable title="Klienti nad 40 hodin s chybějícími údaji" rows={indicators.participant600000.missing} />
          <IndicatorReadyList title="Klienti připravení k započtení do 600 000" rows={indicators.participant600000.ready} />
          <IndicatorReadyList title="Klienti připravení k započtení do 670 102" rows={indicators.serviceUse670102.ready} />
        </div>
      </Card>
      <Card title="Plnění IP a projektových oblastí" description="Bez samostatných checkboxů: vychází z individuálních plánů, vyhodnocení cílů a výkonů navázaných na Cíl IP.">
        <div className="indicator-summary-grid ip-summary-grid">
          <div className="summary-box"><span>Klienti s IP</span><strong>{ip.clientsWithPlan}</strong><p>Počet klientů s uloženým individuálním plánem.</p></div>
          <div className="summary-box"><span>Cíle IP celkem</span><strong>{ip.goalsTotal}</strong><p>Vyplněné cíle napříč individuálními plány.</p></div>
          <div className="summary-box"><span>Cíle splněné</span><strong>{ip.completedGoals}</strong><p>Cíle označené v IP jako splněné.</p></div>
          <div className="summary-box"><span>Výkony navázané na cíle</span><strong>{ip.linkedRecordCount}</strong><p>{formatHours(ip.linkedHours)} h podpory s vazbou na konkrétní cíl IP.</p></div>
        </div>
        <div className="indicator-check-grid">
          <SupportAreaTable rows={ip.supportAreas} />
          <GoalLinkCheckTable title="Cíle IP bez navázaného výkonu" rows={ip.goalsWithoutLinkedRecords} />
          <SimpleClientCheckTable title="Klienti nad 40 h bez IP" rows={ip.over40WithoutPlan} emptyText="Všichni klienti nad 40 hodin mají založený IP." />
          <SimpleClientCheckTable title="Klienti nad 40 h bez vyhodnocení IP" rows={ip.over40WithoutEvaluation} emptyText="Všichni klienti nad 40 hodin mají IP vyhodnocený nebo vyhodnocený alespoň jeden cíl." />
        </div>
      </Card>
    </div>
  );
}

export default function App() {
  const [data, setData] = useState(null);
  const [activeView, setActiveView] = useState('clients');
  const [selectedClientId, setSelectedClientId] = useState('');
  const [clientQuery, setClientQuery] = useState('');
  const [clientDraft, setClientDraft] = useState(null);
  const [ka1SelectedClientId, setKa1SelectedClientId] = useState('');
  const [ka2SelectedClientId, setKa2SelectedClientId] = useState('');
  const [individualPlanDraft, setIndividualPlanDraft] = useState(emptyIndividualPlan);
  const [performanceDraft, setPerformanceDraft] = useState({ ...emptyPerformance, date: todayIso() });
  const [ka1GeneratedText, setKa1GeneratedText] = useState('');
  const [ka2GeneratedText, setKa2GeneratedText] = useState('');
  const [aiBusy, setAiBusy] = useState('');
  const [aiError, setAiError] = useState('');
  const [caseDraft, setCaseDraft] = useState(emptyCase);
  const [meetingDraft, setMeetingDraft] = useState(defaultKa2MeetingDraft());
  const [partnerDraft, setPartnerDraft] = useState(emptyPartner);
  const [networkMeetingDraft, setNetworkMeetingDraft] = useState({ ...emptyNetworkMeeting, date: todayIso() });
    const [networkGeneratedText, setNetworkGeneratedText] = useState('');
const [networkAttendancePartnerIds, setNetworkAttendancePartnerIds] = useState([]);
  const [clientsSource, setClientsSource] = useState('local');
  const [clientsError, setClientsError] = useState('');
  const [clientSaving, setClientSaving] = useState(false);
  const [clientSaveError, setClientSaveError] = useState('');
  const [folderBusyClientId, setFolderBusyClientId] = useState('');
  const [folderError, setFolderError] = useState('');
  const [partnerSaveError, setPartnerSaveError] = useState('');
  const [networkMeetingSaveError, setNetworkMeetingSaveError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [individualPlanAiStructuredDrafts, setIndividualPlanAiStructuredDrafts] = useState({});

  useEffect(() => {
    let isMounted = true;
    repository.load().then(({ data: loaded, clientsSource: source, clientsError: error }) => {
      if (!isMounted) return;
      setData(loaded);
      setClientsSource(source);
      setClientsError(error || '');
      const firstClientId = loaded.clients[0]?.klient_id || '';
      setSelectedClientId(firstClientId);
      setKa1SelectedClientId(firstClientId);
      setKa2SelectedClientId(firstClientId);
      const firstPlan = (loaded.individualPlans || []).find((plan) => plan.klient_id === firstClientId);
      setIndividualPlanDraft(firstPlan || { ...emptyIndividualPlan, klient_id: firstClientId });
      setPerformanceDraft((current) => ({ ...current, date: current.date || todayIso(), klient_id: firstClientId }));
      setMeetingDraft(defaultKa2MeetingDraft(firstClientId));
      setKa1GeneratedText('');
      setKa2GeneratedText('');
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const selectedClient = useMemo(() => {
    if (!data) return <EmptyState>Načítám aplikaci...</EmptyState>;
    return clientById(data.clients, selectedClientId);
  }, [data, selectedClientId]);

  useEffect(() => {
    if (!data || !selectedClientId) return;
    setKa1SelectedClientId(selectedClientId);
    setKa2SelectedClientId(selectedClientId);
    const existingPlan = (data.individualPlans || []).find((plan) => plan.klient_id === selectedClientId);
    setIndividualPlanDraft(existingPlan || { ...emptyIndividualPlan, klient_id: selectedClientId });
    setPerformanceDraft((current) => ({ ...current, date: current.date || todayIso(), klient_id: selectedClientId, linkedPlanGoalId: current.linkedPlanGoalId || 'one-off', linkedPlanGoalLabel: current.linkedPlanGoalLabel || KA1_ONE_OFF_GOAL }));
    setMeetingDraft((current) => ({ ...current, date: current.date || todayIso(), klient_id: selectedClientId, place: 'ambulantní' }));
    setKa1GeneratedText('');
    setKa2GeneratedText('');
  }, [selectedClientId]);

  if (!data) return <EmptyState>Načítám aplikaci...</EmptyState>;

  const saveData = (next) => setData(next);

  const selectKa1Client = (clientId) => {
    setSelectedClientId(clientId);
    setKa1SelectedClientId(clientId);
    const existingPlan = (data.individualPlans || []).find((plan) => plan.klient_id === clientId);
    setIndividualPlanDraft(existingPlan || { ...emptyIndividualPlan, klient_id: clientId });
    setPerformanceDraft((current) => ({ ...current, date: current.date || todayIso(), klient_id: clientId, linkedPlanGoalId: 'one-off', linkedPlanGoalLabel: KA1_ONE_OFF_GOAL }));
    setKa1GeneratedText('');
  };

  const selectKa2Client = (clientId) => {
    setSelectedClientId(clientId);
    setKa2SelectedClientId(clientId);
    setMeetingDraft((current) => ({ ...current, date: current.date || todayIso(), klient_id: clientId, place: 'ambulantní' }));
    setKa2GeneratedText('');
  };

  const ka1PlanGoalOptions = (individualPlanDraft.goals || [])
    .map((goal, index) => {
      const description = String(goal.goalDescription || '').trim();
      if (!description) return null;
      return {
        value: goal.goalId || `goal-${index + 1}`,
        label: `Cíl ${index + 1}: ${description}`
      };
    })
    .filter(Boolean);

  const ka2ReadOnlyPlan = (data.individualPlans || []).find((plan) => plan.klient_id === ka2SelectedClientId);
  const ka2PlanGoalOptions = (ka2ReadOnlyPlan?.goals || [])
    .map((goal, index) => {
      const description = String(goal.goalDescription || '').trim();
      if (!description) return null;
      return {
        value: goal.goalId || `goal-${index + 1}`,
        label: `Cíl ${index + 1}: ${description}`
      };
    })
    .filter(Boolean);
  const getSelectedKa2GoalLabel = () => {
    const selectedValue = meetingDraft.linkedPlanGoalId || 'one-off';
    if (selectedValue === 'one-off') return KA1_ONE_OFF_GOAL;
    return ka2PlanGoalOptions.find((option) => option.value === selectedValue)?.label || meetingDraft.linkedPlanGoalLabel || '';
  };
  const ka2ClientMeetings = data.meetings.filter((record) => !ka2SelectedClientId || record.klient_id === ka2SelectedClientId);

  const getSelectedKa1GoalLabel = () => {
    const selectedValue = performanceDraft.linkedPlanGoalId || 'one-off';
    if (selectedValue === 'one-off') return KA1_ONE_OFF_GOAL;
    return ka1PlanGoalOptions.find((option) => option.value === selectedValue)?.label || performanceDraft.linkedPlanGoalLabel || '';
  };

  const saveIndividualPlan = async () => {
    if (!ka1SelectedClientId) return;
    const next = await repository.upsertIndividualPlan(data, {
      ...individualPlanDraft,
      klient_id: ka1SelectedClientId,
      status: individualPlanDraft.status || 'Platný'
    });
    saveData(next);
    const savedPlan = (next.individualPlans || []).find((plan) => plan.klient_id === ka1SelectedClientId);
    setIndividualPlanDraft(savedPlan || { ...emptyIndividualPlan, klient_id: ka1SelectedClientId });
  };


  const saveClient = async () => {
    if (!clientDraft?.firstName || !clientDraft?.lastName) {
      setClientSaveError('Vyplňte alespoň jméno a příjmení klienta.');
      return;
    }

    setClientSaving(true);
    setClientSaveError('');
    try {
      const next = await repository.upsertClient(data, clientDraft);
      saveData(next);
      const savedClientId = clientDraft.klient_id || next.clients.find((client) => client.firstName === clientDraft.firstName && client.lastName === clientDraft.lastName)?.klient_id || next.clients[0]?.klient_id;
      setSelectedClientId(savedClientId);
      setClientDraft(null);
    } catch (error) {
      setClientSaveError(error.message || String(error));
    } finally {
      setClientSaving(false);
    }
  };


  const ensureClientFolder = async (client) => {
    if (!client?.klient_id) return;
    setFolderBusyClientId(client.klient_id);
    setFolderError('');
    try {
      const next = await repository.ensureClientFolder(data, client);
      saveData(next);
    } catch (error) {
      const message = error.message || String(error);
      setFolderError(message === 'Unknown action'
        ? 'Google Apps Script ještě není znovu nasazený s podporou vytváření složek.'
        : message);
    } finally {
      setFolderBusyClientId('');
    }
  };
  const buildKa1DocumentDraft = ({ anonymized = false } = {}) => {
    const client = clientById(data.clients, ka1SelectedClientId);
    const clientLabel = anonymized ? 'anonymizovaný klient' : (client ? clientName(client) : 'neuvedený klient');
    const time = [performanceDraft.timeFrom, performanceDraft.timeTo].filter(Boolean).join('-');
    const dateLine = 'Datum: ' + (performanceDraft.date || 'neuvedeno') + (time ? ', čas: ' + time : '');
    const linkedGoalLabel = getSelectedKa1GoalLabel();
    const specificFieldsText = formatSpecificFieldsForDocument(performanceDraft.specificFields || {});
    return [
      'Zápis z individuální podpory',
      '',
      'Klient: ' + clientLabel,
      dateLine,
      'Typ výkonu: ' + (performanceDraft.type || 'neuvedeno'),
      performanceDraft.supportArea ? 'Téma podpory: ' + performanceDraft.supportArea : '',
      performanceDraft.place ? 'Forma poskytování: ' + performanceDraft.place : '',
      linkedGoalLabel ? 'Cíl IP: ' + linkedGoalLabel : '',
      specificFieldsText ? '\nSpecifické údaje výkonu:\n' + specificFieldsText : '',
      '',
      'Průběh / popis podpory:',
      performanceDraft.description || 'Doplňte popis průběhu podpory.',
      '',
      'Výsledek:',
      performanceDraft.result || 'Doplňte výsledek podpory.',
      '',
      'Navazující krok:',
      performanceDraft.nextStep || 'Doplňte navazující krok.'
    ].filter((line) => line !== '').join('\n');
  };

  const generateAiDraft = async ({ kind, fallbackText, aiInputText, setGeneratedText }) => {
    setAiError('');
    setAiBusy(kind);
    try {
      const text = await generateAiDocument({
        system: [
          'Vytvoř profesionální český zápis pro projektové výkaznictví sociální práce.',
          'Použij pouze informace ze vstupních podkladů, nevymýšlej nová fakta, osoby ani závěry.',
          'Do výstupu nepiš jméno, příjmení ani datum narození klienta. Klienta označuj pouze jako klient.',
          'Text má být věcný, stručný, vhodný do dokumentace a rozdělený podle nadpisů z podkladů.',
          'Vrať pouze finální text dokumentu bez komentáře k tvorbě.'
        ].join('\n'),
        draft: aiInputText
      });
      setGeneratedText(text);
    } catch (error) {
      setGeneratedText(fallbackText);
      setAiError((error.message || String(error)) + ' Použil se lokální návrh bez AI.');
    } finally {
      setAiBusy('');
    }
  };

  const generateKa1Draft = async () => {
    if (!ka1SelectedClientId) return;
    await generateAiDraft({
      kind: 'ka1',
      fallbackText: buildKa1DocumentDraft(),
      aiInputText: redactSensitiveClientData(buildKa1DocumentDraft({ anonymized: true }), clientById(data.clients, ka1SelectedClientId)),
      setGeneratedText: setKa1GeneratedText
    });
  };

  const savePerformance = async () => {
    if (!ka1SelectedClientId || !performanceDraft.date) return;
    setAiError('');
    try {
      const documentText = String(ka1GeneratedText || '').trim() || buildKa1DocumentDraft();
      const linkedPlanGoalLabel = getSelectedKa1GoalLabel();
      const normalizedDraft = mergePerformanceWithDocumentText(performanceDraft, documentText);
      const next = await repository.upsertPerformance(data, {
        ...normalizedDraft,
        klient_id: ka1SelectedClientId,
        linkedPlanGoalId: performanceDraft.linkedPlanGoalId || 'one-off',
        linkedPlanGoalLabel,
        documentText,
        hours: Number(performanceDraft.hours || calculateKa1Hours(performanceDraft.timeFrom, performanceDraft.timeTo) || 0)
      });
      saveData(next);
      setPerformanceDraft({ ...emptyPerformance, date: todayIso(), klient_id: ka1SelectedClientId });
      setKa1GeneratedText('');
    } catch (error) {
      setAiError(error.message || String(error));
    }
  };

  const selectedKa2Partners = (draft = meetingDraft) => data.partners.filter((partner) => (draft.selectedPartnerIds || []).includes(partner.partner_id));

  const buildKa2DocumentDraft = ({ anonymized = false } = {}) => {
    const client = clientById(data.clients, ka2SelectedClientId);
    const clientLabel = anonymized ? 'anonymizovaný klient' : (client ? clientName(client) : 'neuvedený klient');
    const partners = selectedKa2Partners();
    const linkedGoalLabel = getSelectedKa2GoalLabel();
    const time = [meetingDraft.timeFrom, meetingDraft.timeTo].filter(Boolean).join('-');
    const dateLine = 'Datum: ' + (meetingDraft.date || 'neuvedeno') + (time ? ', čas: ' + time : '');
    return [
      'Zápis z case managementu',
      '',
      'Klient: ' + clientLabel,
      dateLine,
      'Typ podpory: ' + (meetingDraft.meetingType || 'neuvedeno'),
      'Forma poskytování: ambulantní',
      linkedGoalLabel ? 'Cíl IP: ' + linkedGoalLabel : '',
      'Zapojení aktéři (' + partners.length + '): ' + (partners.length ? partners.map((partner) => partner.name).join('; ') : 'bez zapojených aktérů'),
      '',
      'Průběh / popis podpory:',
      meetingDraft.course || 'Doplňte popis průběhu podpory.',
      '',
      'Výsledek:',
      meetingDraft.conclusions || 'Doplňte výsledek podpory.',
      '',
      'Navazující krok:',
      meetingDraft.nextSteps || 'Doplňte navazující krok.'
    ].filter((line) => line !== '').join('\n');
  };

  const generateKa2Draft = async () => {
    if (!ka2SelectedClientId) return;
    await generateAiDraft({
      kind: 'ka2',
      fallbackText: buildKa2DocumentDraft(),
      aiInputText: redactSensitiveClientData(buildKa2DocumentDraft({ anonymized: true }), clientById(data.clients, ka2SelectedClientId)),
      setGeneratedText: setKa2GeneratedText
    });
  };

  const saveKa2CaseManagementRecord = async () => {
    if (!ka2SelectedClientId || !meetingDraft.date) return;
    setAiError('');
    try {
      const partners = selectedKa2Partners();
      const linkedPlanGoalLabel = getSelectedKa2GoalLabel();
      const documentText = String(ka2GeneratedText || '').trim() || buildKa2DocumentDraft();
      const normalizedDraft = mergeMeetingWithDocumentText(meetingDraft, documentText);
      const next = await repository.upsertMeeting(data, {
        ...normalizedDraft,
        klient_id: ka2SelectedClientId,
        place: 'ambulantn?',
        linkedPlanGoalId: meetingDraft.linkedPlanGoalId || 'one-off',
        linkedPlanGoalLabel,
        participantCount: partners.length,
        participantInstitutions: partners.map((partner) => partner.name).join('; '),
        participantNames: partners.map((partner) => [partner.contactPerson, partner.name].filter(Boolean).join(' - ')).join('; '),
        documentText,
        hours: Number(meetingDraft.hours || calculateKa1Hours(meetingDraft.timeFrom, meetingDraft.timeTo) || 0),
        status: meetingDraft.status || 'Platn?'
      });
      saveData(next);
      setMeetingDraft(defaultKa2MeetingDraft(ka2SelectedClientId));
      setKa2GeneratedText('');
    } catch (error) {
      setAiError(error.message || String(error));
    }
  };

  const saveCase = () => {
    if (!caseDraft.klient_id || !caseDraft.startDate) return;
    const next = repository.upsert(data, 'caseManagement', 'case_management_id', 'CASE', {
      ...caseDraft,
      institutionCount: Number(caseDraft.institutionCount || 0)
    });
    saveData(next);
    setCaseDraft(emptyCase);
  };

  const saveMeeting = async () => {
    if (!meetingDraft.klient_id || !meetingDraft.date) return;
    const next = await repository.upsertMeeting(data, {
      ...meetingDraft,
      participantCount: Number(meetingDraft.participantCount || 0)
    });
    saveData(next);
    setMeetingDraft(emptyMeeting);
  };

  const savePartner = async () => {
    if (!partnerDraft.name) return;
    setPartnerSaveError('');
    try {
      const next = await repository.upsertPartner(data, {
        ...partnerDraft,
        joinedDate: partnerDraft.networkOrigin === 'nově zapojený' ? partnerDraft.joinedDate : '',
        inNetwork: 'Ano',
        attendsMeetings: ''
      });
      saveData(next);
      setPartnerDraft(emptyPartner);
    } catch (error) {
      const message = error.message || String(error);
      setPartnerSaveError(message === 'Unknown action'
        ? 'Google Apps Script ještě není znovu nasazený s podporou ukládání aktérů sítě.'
        : message);
    }
  };


  const selectedNetworkPartners = (draft = networkMeetingDraft) => data.partners.filter((partner) => (draft.selectedPartnerIds || []).includes(partner.partner_id));

  const buildNetworkMeetingDocumentDraft = () => {
    const partners = selectedNetworkPartners();
    const rtMembers = networkMeetingDraft.selectedRtMembers || [];
    const otherPeople = String(networkMeetingDraft.otherParticipants || '').split(/[,;\n]/).map((item) => item.trim()).filter(Boolean);
    const time = [networkMeetingDraft.timeFrom, networkMeetingDraft.timeTo].filter(Boolean).join('-');
    return [
      'Zápis z aktivity sítě',
      '',
      'Datum: ' + (networkMeetingDraft.date || 'neuvedeno') + (time ? ', čas: ' + time : ''),
      'Typ aktivity: ' + (networkMeetingDraft.meetingType || 'neuvedeno'),
      networkMeetingDraft.place ? 'Místo: ' + networkMeetingDraft.place : '',
      'Zapojení aktéři: ' + (partners.length ? partners.map((partner) => partner.name).join('; ') : 'neuvedeno'),
      rtMembers.length ? 'Přítomní členové RT: ' + rtMembers.join('; ') : '',
      otherPeople.length ? 'Další osoby: ' + otherPeople.join('; ') : '',
      '',
      'Průběh / obsah aktivity:',
      networkMeetingDraft.content || 'Doplňte obsah a průběh aktivity.',
      '',
      'Výsledek / domluvené kroky:',
      networkMeetingDraft.outputs || 'Doplňte výstup nebo domluvené kroky.',
      '',
      'Navazující krok:',
      networkMeetingDraft.nextSteps || 'Doplňte další postup.'
    ].filter((line) => line !== '').join('\n');
  };

  const generateNetworkMeetingDraft = async () => {
    await generateAiDraft({
      kind: 'ka2network',
      fallbackText: buildNetworkMeetingDocumentDraft(),
      aiInputText: buildNetworkMeetingDocumentDraft(),
      setGeneratedText: setNetworkGeneratedText
    });
  };
  const networkParticipantCount = (record) => {
    const partnerCount = (record.selectedPartnerIds || []).length;
    const rtCount = (record.selectedRtMembers || []).length;
    const otherCount = String(record.otherParticipants || '').split(/[,;\n]/).map((item) => item.trim()).filter(Boolean).length;
    return partnerCount + rtCount + otherCount;
  };
  const networkAttendanceParticipants = (record) => [
    ...selectedNetworkPartners(record),
    ...(record.selectedRtMembers || []).map((member) => ({ name: 'Realizační tým', contactPerson: member, role: 'člen RT' })),
    ...String(record.otherParticipants || '').split(/[,;\n]/).map((item) => item.trim()).filter(Boolean).map((name) => ({ name: '', contactPerson: name, role: 'další osoba' }))
  ];

  const saveNetworkMeeting = async () => {
    if (!networkMeetingDraft.date || !networkMeetingDraft.meetingType) return;
    setNetworkMeetingSaveError('');
    try {
      const selectedPartners = selectedNetworkPartners();
      const documentText = String(networkGeneratedText || '').trim() || buildNetworkMeetingDocumentDraft();
      const next = await repository.upsertNetworkMeeting(data, {
        ...networkMeetingDraft,
        partnerNames: selectedPartners.map((partner) => partner.name).join('; '),
        documentText
      });
      saveData(next);
      setNetworkMeetingDraft({ ...emptyNetworkMeeting, date: todayIso() });
      setNetworkGeneratedText('');
    } catch (error) {
      const message = error.message || String(error);
      setNetworkMeetingSaveError(message === 'Unknown action'
        ? 'Google Apps Script ještě není znovu nasazený s podporou ukládání schůzek sítě.'
        : message);
    }
  };


  const toggleNetworkAttendancePartner = (partnerId, checked) => {
    setNetworkAttendancePartnerIds((current) => checked
      ? [...new Set([...current, partnerId])]
      : current.filter((id) => id !== partnerId));
  };

  const printNetworkAttendanceFromRegistry = () => {
    const selectedPartners = data.partners.filter((partner) => networkAttendancePartnerIds.includes(partner.partner_id));
    printNetworkAttendanceSheet({ date: networkMeetingDraft.date || todayIso(), meetingType: 'skupinová', place: networkMeetingDraft.place || '' }, selectedPartners);
  };

  const buildIndividualPlanAiInput = (plan) => {
    const goals = (plan.goals || []).map((goal, index) => [
      'goalId: ' + (goal.goalId || `goal-${index + 1}`),
      'Cil ' + (index + 1) + ': ' + (goal.goalDescription || 'neuvedeno'),
      goal.actionSteps ? 'Kroky: ' + goal.actionSteps : '',
      goal.targetDate ? 'Termin: ' + goal.targetDate : '',
      goal.goalEvaluation ? 'Vyhodnoceni: ' + goal.goalEvaluation : ''
    ].filter(Boolean).join('\n')).join('\n\n');

    return [
      'Individalni plan klienta - podklady bez osobnich udaju',
      '',
      'Silne stranky a limity:',
      plan.strengthsAndLimits || 'neuvedeno',
      '',
      'Identifikovane bariery / potreby:',
      plan.identifiedBarriers || 'neuvedeno',
      '',
      'Cile:',
      goals || 'neuvedeno',
      '',
      'Zaverecne vyhodnoceni:',
      plan.finalEvaluation || 'neuvedeno'
    ].join('\n');
  };

  const generateIndividualPlanAiDraft = async (item) => {
    const plan = (data.individualPlans || []).find((savedPlan) => savedPlan.plan_id === item.id);
    if (!plan) return item.documentText || '';
    const responseText = await generateAiDocument({
      system: [
        'Vylepsi individualni plan klienta ve stejne strukture, jakou pouziva formular KA1.',
        'Nepouzivej jmeno, prijmeni ani datum narozeni klienta. Pis pouze klient.',
        'Pouzij jen dodane podklady, nic si nevymyslej.',
        'Vrat pouze validni JSON bez Markdownu a bez komentare.',
        'JSON musi mit klice: strengthsAndLimits, identifiedBarriers, goals, finalEvaluation, acceptedPlanText.',
        'Pole goals musi byt pole objektu se stejnymi goalId jako ve vstupu. Nemen goalId, nemaz cile, nepridavej nove cile a nemen terminy.',
        'V goals pouzij presne klice goalId, goalDescription, actionSteps, targetDate, isCompleted, goalEvaluation. Nepouzivej deadline ani steps.',
        'Hodnota goals[].actionSteps musi byt jeden textovy retezec, ne pole odrazek.',
        'Smis zlepsit a rozvest formulace v polich strengthsAndLimits, identifiedBarriers, goals[].goalDescription a goals[].actionSteps. Zachovej puvodni vyznam.',
        'acceptedPlanText vytvor jako citelny souvisly individualni plan pro klientskou slozku podle techto stejnych poli.'
      ].join('\n'),
      draft: buildIndividualPlanAiInput(plan)
    });
    let structuredDraft;
    try {
      structuredDraft = normalizeStructuredPlanDraft(plan, parseAiJsonObject(responseText));
    } catch {
      structuredDraft = normalizeStructuredPlanDraft(plan, {}, '');
    }
    setIndividualPlanAiStructuredDrafts((current) => ({ ...current, [plan.plan_id]: structuredDraft }));
    return buildStructuredPlanText(structuredDraft);
  };

  const acceptIndividualPlanAiDraft = async (item, text) => {
    const cleanText = String(text || '').trim();
    if (!cleanText) throw new Error('Nejdrive vygenerujte nebo doplnte navrh planu.');
    const plan = (data.individualPlans || []).find((savedPlan) => savedPlan.plan_id === item.id);
    if (!plan) throw new Error('Individualni plan nebyl nalezen.');
    const structuredDraft = normalizeStructuredPlanDraft(
      plan,
      individualPlanAiStructuredDrafts[plan.plan_id] || {},
      cleanText
    );
    const next = await repository.upsertIndividualPlan(data, {
      ...plan,
      strengthsAndLimits: structuredDraft.strengthsAndLimits,
      identifiedBarriers: structuredDraft.identifiedBarriers,
      goals: structuredDraft.goals,
      finalEvaluation: structuredDraft.finalEvaluation,
      acceptedPlanText: cleanText,
      status: plan.status || 'Platn\u00fd'
    });
    saveData(next);
    const savedPlan = (next.individualPlans || []).find((saved) => saved.plan_id === plan.plan_id);
    if (savedPlan?.klient_id === ka1SelectedClientId) setIndividualPlanDraft(savedPlan);
    setIndividualPlanAiStructuredDrafts((current) => ({ ...current, [plan.plan_id]: savedPlan || { ...plan, ...structuredDraft, acceptedPlanText: cleanText } }));
    return cleanText;
  };

  const deleteTimelineRecord = async (item) => {
    if (!item?.id) return;
    const confirmed = window.confirm('Opravdu smazat tento zaznam?');
    if (!confirmed) return;
    if (item.source === 'performance') {
      const next = await repository.deletePerformance(data, item.id);
      saveData(next);
    }
    if (item.source === 'meeting') {
      const next = await repository.deleteMeeting(data, item.id);
      saveData(next);
    }
  };

  const handleEditTimelineRecord = (item) => {
    if (item.source === 'individualPlan') {
      const record = data.individualPlans.find((savedRecord) => savedRecord.plan_id === item.id);
      setActiveView('ka1');
      if (record?.klient_id) {
        setKa1SelectedClientId(record.klient_id);
        setIndividualPlanDraft(record);
        setPerformanceDraft((current) => ({ ...current, date: current.date || todayIso(), klient_id: record.klient_id, linkedPlanGoalId: 'one-off', linkedPlanGoalLabel: KA1_ONE_OFF_GOAL }));
      }
    }
    if (item.source === 'performance') {
      const record = data.performances.find((savedRecord) => savedRecord.vykon_id === item.id);
      setActiveView('ka1');
      if (record?.klient_id) {
        setKa1SelectedClientId(record.klient_id);
        const existingPlan = (data.individualPlans || []).find((plan) => plan.klient_id === record.klient_id);
        setIndividualPlanDraft(existingPlan || { ...emptyIndividualPlan, klient_id: record.klient_id });
      }
      setPerformanceDraft(record || emptyPerformance);
      setKa1GeneratedText(record?.documentText || '');
    }
    if (item.source === 'case') {
      setActiveView('ka2');
      setCaseDraft(data.caseManagement.find((record) => record.case_management_id === item.id));
    }
    if (item.source === 'meeting') {
      setActiveView('ka2');
      const record = data.meetings.find((savedRecord) => savedRecord.meeting_id === item.id);
      setMeetingDraft(record || defaultKa2MeetingDraft());
      if (record?.klient_id) setKa2SelectedClientId(record.klient_id);
      setKa2GeneratedText(record?.documentText || '');
    }
  };

  const ka1ClientPerformances = data.performances.filter((record) => !ka1SelectedClientId || record.klient_id === ka1SelectedClientId);
  const networkMeetings = data.networkMeetings || [];
  const networkPartners = data.partners || [];
  const networkNewPartners = networkPartners.filter((partner) => partner.networkOrigin === 'nově zapojený').length;
  const networkExistingPartners = networkPartners.filter((partner) => partner.networkOrigin !== 'nově zapojený').length;

  return (
    <Layout activeView={activeView} setActiveView={setActiveView} data={data} topSearch={clientQuery} setTopSearch={setClientQuery}>
      {activeView === 'clients' && (
        <div className="clients-layout">
          <ClientList
            clients={data.clients}
            data={data}
            clientsSource={clientsSource}
            clientsError={clientsError}
            selectedId={selectedClientId}
            setSelectedId={setSelectedClientId}
            query={clientQuery}
            setQuery={setClientQuery}
            onAddClient={() => { setClientDraft(emptyClient); setClientSaveError(''); }}
          />
          <ClientDetail
            client={selectedClient}
            data={data}
            onEditClient={(client) => setClientDraft(client)}
            onEditRecord={handleEditTimelineRecord}
            onDeleteRecord={deleteTimelineRecord}
            onGeneratePlanAi={generateIndividualPlanAiDraft}
            onAcceptPlanAi={acceptIndividualPlanAiDraft}
            onEnsureClientFolder={ensureClientFolder}
            folderBusy={folderBusyClientId === selectedClient?.klient_id}
            folderError={folderError}
          />
        </div>
      )}

      {clientDraft && (
        <div className="modal-backdrop">
          <div className="modal">
            <ClientForm
              draft={clientDraft}
              setDraft={setClientDraft}
              onSubmit={saveClient}
              onCancel={() => { setClientDraft(null); setClientSaveError(''); }}
              isSaving={clientSaving}
              error={clientSaveError}
            />
          </div>
        </div>
      )}

      {activeView === 'ka1' && (
        <div className="detail-stack">
          <div className="ka-progress-strip">
            <span>KA1 plnění:</span>
            <span>Individuální plány <strong>{(data.individualPlans || []).filter((plan) => plan.status !== 'Stornovaný').length}</strong></span>
            <span>Výkony <strong>{data.performances.length}</strong></span>
            <span>Klientské výkony <strong>{ka1ClientPerformances.length}</strong></span>
            <span>Hodiny <strong>{formatHours(ka1ClientPerformances.reduce((sum, record) => sum + Number(record.hours || 0), 0))}</strong></span>
          </div>

          <div className="ka-two-column">
            <IndividualPlanForm
              clients={data.clients}
              selectedClientId={ka1SelectedClientId}
              onClientChange={selectKa1Client}
              draft={individualPlanDraft}
              setDraft={setIndividualPlanDraft}
              onSubmit={saveIndividualPlan}
            />

            <div className="detail-stack min-width-zero">
              <KA1PerformanceForm draft={{ ...performanceDraft, klient_id: ka1SelectedClientId }} setDraft={setPerformanceDraft} planGoalOptions={ka1PlanGoalOptions} generatedText={ka1GeneratedText} setGeneratedText={setKa1GeneratedText} onGenerate={generateKa1Draft} onSaveDocument={savePerformance} isGenerating={aiBusy === 'ka1'} generationError={aiError} />
            </div>
          </div>
        </div>
      )}

      {activeView === 'ka2' && (
        <div className="detail-stack">
          <div className="ka-progress-strip">
            <span>KA2 plnění:</span>
            <span>Klientské záznamy <strong>{ka2ClientMeetings.length}</strong></span>
            <span>Hodiny <strong>{formatHours(ka2ClientMeetings.reduce((sum, record) => sum + Number(record.hours || 0), 0))}</strong></span>
            <span>Zapojení aktéři <strong>{data.partners.length}</strong></span>
          </div>

          <div className="ka-two-column">
            <ReadOnlyIndividualPlanPanel
              clients={data.clients}
              selectedClientId={ka2SelectedClientId}
              onClientChange={selectKa2Client}
              plan={ka2ReadOnlyPlan}
            />

            <div className="detail-stack min-width-zero">
              <KA2CaseManagementForm
                draft={{ ...meetingDraft, klient_id: ka2SelectedClientId }}
                setDraft={setMeetingDraft}
                partners={data.partners}
                planGoalOptions={ka2PlanGoalOptions}
                generatedText={ka2GeneratedText}
                setGeneratedText={setKa2GeneratedText}
                onGenerate={generateKa2Draft}
                onSaveDocument={saveKa2CaseManagementRecord}
                isGenerating={aiBusy === 'ka2'}
                generationError={aiError}
              />
            </div>
          </div>
        </div>
      )}

      {activeView === 'ka2network' && (
        <div className="detail-stack">
          <div className="ka-progress-strip">
            <span>KA2 síť:</span>
            <span>Aktivity sítě <strong>{networkMeetings.length}</strong></span>
            <span>Aktéři celkem <strong>{networkPartners.length}</strong></span>
            <span>Stávající <strong>{networkExistingPartners}</strong></span>
            <span>Nově zapojení <strong>{networkNewPartners}</strong></span>
            <span>V prezenční listině <strong>{networkAttendancePartnerIds.length}</strong></span>
          </div>

          <NetworkMeetingForm
            partners={networkPartners}
            draft={networkMeetingDraft}
            setDraft={setNetworkMeetingDraft}
            onSubmit={saveNetworkMeeting}
            generatedText={networkGeneratedText}
            setGeneratedText={setNetworkGeneratedText}
            onGenerate={generateNetworkMeetingDraft}
            isGenerating={aiBusy === 'ka2network'}
            generationError={aiError}
          />
          {networkMeetingSaveError && <div className="form-error">{networkMeetingSaveError}</div>}
          <RecordsTable
            title="Uložené aktivity sítě"
            records={networkMeetings}
            onEdit={setNetworkMeetingDraft}
            columns={[
              { key: 'date', label: 'Datum' },
              { key: 'time', label: 'Čas', render: (record) => [record.timeFrom, record.timeTo].filter(Boolean).join('-') || '-' },
              { key: 'meetingType', label: 'Typ aktivity' },
              { key: 'count', label: 'Počet', render: (record) => networkParticipantCount(record) },
              { key: 'partnerNames', label: 'Účastníci', render: (record) => [record.partnerNames, (record.selectedRtMembers || []).join('; '), record.otherParticipants].filter(Boolean).join(' | ') || '-' },
              { key: 'outputs', label: 'Výstup' },

            ]}
            extraActions={(record) => (
              <Button variant="ghost" onClick={() => printNetworkAttendanceSheet(record, networkAttendanceParticipants(record))}>Prezenční listina</Button>
            )}
          />

          <PartnerNetworkForm draft={partnerDraft} setDraft={setPartnerDraft} onSubmit={savePartner} />
          {partnerSaveError && <div className="form-error">{partnerSaveError}</div>}
          <PartnerRegistryTable
            partners={networkPartners}
            selectedIds={networkAttendancePartnerIds}
            onToggle={toggleNetworkAttendancePartner}
            onEdit={setPartnerDraft}
            onPrint={printNetworkAttendanceFromRegistry}
          />
        </div>
      )}

      {activeView === 'dashboard' && <Dashboard data={data} />}

    </Layout>
  );
}





























