import { codebooks } from '../data/seedData.js';
import { Button, Card, Field, Select, Textarea, TextInput } from './ui.jsx';

export const emptyClient = {
  firstName: '',
  lastName: '',
  birthDate: '',
  gender: '',
  address: '',
  municipality: '',
  postalCode: '',
  phone: '',
  email: '',
  dataBox: '',
  labourMarketStatus: '',
  education: '',
  disadvantageType: '',
  entryDate: '',
  exitDate: '',
  status: 'Aktivní',
  caseManagementNeed: 'Ne',
  caseManagementReason: '',
  caseManagementSince: '',
  note: ''
};


export const emptyPlanGoal = {
  goalId: 'goal-1',
  goalDescription: '',
  actionSteps: '',
  targetDate: '',
  isCompleted: false,
  goalEvaluation: ''
};

export const emptyIndividualPlan = {
  klient_id: '',
  strengthsAndLimits: '',
  identifiedBarriers: '',
  goals: [{ ...emptyPlanGoal }],
  finalEvaluation: '',
  acceptedPlanText: '',
  status: 'Platný'
};

export const emptyPerformance = {
  klient_id: '',
  date: '',
  timeFrom: '',
  timeTo: '',
  hours: '',
  worker: 'test-user',
  type: 'základní sociální poradenství',
  supportArea: 'bydlení',
  specificFields: {},
  place: '',
  linkedPlanGoalId: 'one-off',
  linkedPlanGoalLabel: 'Jednorázová zakázka',
  description: '',
  result: '',
  nextStep: '',
  documentText: '',
  status: 'Platný',
  outreach: {
    helpOffered: 'Ne',
    counsellingProvided: 'Ne',
    contactsProvided: 'Ne',
    followupConsent: 'Ne'
  }
};

export const emptyCase = {
  klient_id: '',
  startDate: '',
  endDate: '',
  status: 'Aktivní',
  reason: '',
  clientConsent: 'Ano',
  institutions: '',
  institutionCount: '',
  goal: '',
  supportPlan: '',
  agreedSteps: '',
  evaluation: '',
  leadWorker: 'test-user'
};

export const emptyMeeting = {
  klient_id: '',
  case_management_id: '',
  date: '',
  timeFrom: '',
  timeTo: '',
  meetingType: 'případové setkání',
  place: '',
  clientPresent: 'Ano',
  participantNames: '',
  participantInstitutions: '',
  participantCount: '',
  goal: '',
  course: '',
  conclusions: '',
  agreements: '',
  nextSteps: '',
  note: '',
  recordCreated: 'Ano',
  attendanceSigned: 'Ne',
  status: 'Platný'
};

export const emptyPartner = {
  name: '',
  actorType: 'obec / město',
  networkOrigin: 'stávající',
  joinedDate: '',
  area: '',
  ico: '',
  contactPerson: '',
  role: '',
  phone: '',
  email: '',
  web: '',
  inNetwork: 'Ano',
  attendsMeetings: 'Ne',
  note: ''
};

export const emptyNetworkMeeting = {
  date: '',
  timeFrom: '',
  timeTo: '',
  hours: '',
  meetingType: 'skupinová',
  place: '',
  worker: 'test-user',
  selectedPartnerIds: [],
  selectedRtMembers: [],
  otherParticipants: '',
  content: '',
  outputs: '',
  nextSteps: '',
  documentText: '',
  status: 'Platný'
};

const yesNo = ['Ano', 'Ne'];

const ClientForm = ({ draft, setDraft, onSubmit, onCancel, isSaving = false, error = '' }) => (
  <Card title={draft.klient_id ? 'Upravit klienta' : 'Přidat klienta'} description="Záznam se ukládá do Google Sheetu Klienti.">
    <div className="form-grid">
      <Field label="Jméno"><TextInput value={draft.firstName} onChange={(e) => setDraft({ ...draft, firstName: e.target.value })} /></Field>
      <Field label="Příjmení"><TextInput value={draft.lastName} onChange={(e) => setDraft({ ...draft, lastName: e.target.value })} /></Field>
      <Field label="Datum narození"><TextInput type="date" value={draft.birthDate} onChange={(e) => setDraft({ ...draft, birthDate: e.target.value })} /></Field>
      <Field label="Pohlaví"><Select value={draft.gender} onChange={(e) => setDraft({ ...draft, gender: e.target.value })}><option value="">Vyberte</option>{codebooks.clientGenders.map((item) => <option key={item}>{item}</option>)}</Select></Field>
      <Field label="Ulice a číslo popisné"><TextInput value={draft.address} onChange={(e) => setDraft({ ...draft, address: e.target.value })} placeholder="např. Gen. Svobody 21" /></Field>
      <Field label="Město / obec"><TextInput value={draft.municipality} onChange={(e) => setDraft({ ...draft, municipality: e.target.value })} /></Field>
      <Field label="PSČ"><TextInput value={draft.postalCode || ''} onChange={(e) => setDraft({ ...draft, postalCode: e.target.value })} /></Field>
      <Field label="E-mail"><TextInput value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} /></Field>
      <Field label="Datová schránka"><TextInput value={draft.dataBox || ''} onChange={(e) => setDraft({ ...draft, dataBox: e.target.value })} /></Field>
      <Field label="Telefon"><TextInput value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} /></Field>
      <Field label="Postavení na trhu práce"><Select value={draft.labourMarketStatus} onChange={(e) => setDraft({ ...draft, labourMarketStatus: e.target.value })}><option value="">Vyberte</option>{codebooks.labourMarketStatuses.map((item) => <option key={item}>{item}</option>)}</Select></Field>
      <Field label="Dosažené vzdělání"><Select value={draft.education} onChange={(e) => setDraft({ ...draft, education: e.target.value })}><option value="">Vyberte</option>{codebooks.educationLevels.map((item) => <option key={item}>{item}</option>)}</Select></Field>
      <Field label="Znevýhodnění"><Select value={draft.disadvantageType} onChange={(e) => setDraft({ ...draft, disadvantageType: e.target.value })}><option value="">Vyberte</option>{codebooks.disadvantageTypes.map((item) => <option key={item}>{item}</option>)}</Select></Field>
      <Field label="Datum vstupu do projektu"><TextInput type="date" value={draft.entryDate} onChange={(e) => setDraft({ ...draft, entryDate: e.target.value })} /></Field>
      <Field label="Datum výstupu z projektu"><TextInput type="date" value={draft.exitDate} onChange={(e) => setDraft({ ...draft, exitDate: e.target.value })} /></Field>
      <Field label="Stav klienta"><Select value={draft.status || 'Aktivní'} onChange={(e) => setDraft({ ...draft, status: e.target.value })}>{codebooks.clientStatuses.map((item) => <option key={item}>{item}</option>)}</Select></Field>
      <Field label="Potřeba case managementu"><Select value={draft.caseManagementNeed || 'Ne'} onChange={(e) => setDraft({ ...draft, caseManagementNeed: e.target.value })}>{yesNo.map((item) => <option key={item}>{item}</option>)}</Select></Field>
      <Field label="Datum označení pro case management"><TextInput type="date" value={draft.caseManagementSince || ''} onChange={(e) => setDraft({ ...draft, caseManagementSince: e.target.value })} /></Field>
      <Field label="Důvod case managementu"><Textarea value={draft.caseManagementReason || ''} onChange={(e) => setDraft({ ...draft, caseManagementReason: e.target.value })} /></Field>
      <Field label="Poznámka"><Textarea value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} /></Field>
    </div>
    {error && <div className="form-error">{error}</div>}
    <div className="button-row">
      <Button onClick={onSubmit} disabled={isSaving}>{isSaving ? 'Ukládám...' : 'Uložit klienta'}</Button>
      <Button variant="secondary" onClick={onCancel} disabled={isSaving}>Zrušit</Button>
    </div>
  </Card>
);


export const IndividualPlanForm = ({ clients, selectedClientId, onClientChange, draft, setDraft, onSubmit }) => {
  const goals = draft.goals?.length ? draft.goals : [{ ...emptyPlanGoal }];
  const updateGoal = (index, patch) => {
    setDraft({
      ...draft,
      goals: goals.map((goal, goalIndex) => goalIndex === index ? { ...goal, ...patch } : goal)
    });
  };
  const addGoal = () => {
    setDraft({
      ...draft,
      goals: [...goals, { ...emptyPlanGoal, goalId: 'goal-' + (goals.length + 1) }]
    });
  };
  const removeGoal = (index) => {
    setDraft({
      ...draft,
      goals: goals.length === 1 ? [{ ...emptyPlanGoal }] : goals.filter((_, goalIndex) => goalIndex !== index)
    });
  };

  return (
    <aside className="ka-client-sidebar">
      <Card title="Klient">
        <Field label="Klient"><Select value={selectedClientId} onChange={(e) => onClientChange(e.target.value)}><option value="">Vyberte klienta</option>{clients.map((c) => <option key={c.klient_id} value={c.klient_id}>{c.klient_id} · {c.firstName} {c.lastName}</option>)}</Select></Field>
      </Card>

      {selectedClientId ? (
        <Card title="Individuální plán" description="Cíle klienta, kroky a vyhodnocení.">
          <div className="form-grid one-column">
            <Field label="Silné stránky a limity"><Textarea value={draft.strengthsAndLimits || ''} onChange={(e) => setDraft({ ...draft, strengthsAndLimits: e.target.value })} /></Field>
            <Field label="Identifikované bariéry / potřeby"><Textarea value={draft.identifiedBarriers || ''} onChange={(e) => setDraft({ ...draft, identifiedBarriers: e.target.value })} /></Field>
          </div>

          <div className="plan-goals">
            <div className="plan-goals-head">
              <strong>Cíle</strong>
              <Button variant="secondary" onClick={addGoal}>Přidat cíl</Button>
            </div>
            {goals.map((goal, index) => (
              <div key={goal.goalId || index} className="plan-goal-card">
                <div className="plan-goal-title">
                  <strong>Cíl {index + 1}</strong>
                  <button type="button" onClick={() => removeGoal(index)}>Odebrat</button>
                </div>
                <Field label="Popis cíle"><Textarea value={goal.goalDescription || ''} onChange={(e) => updateGoal(index, { goalDescription: e.target.value })} /></Field>
                <Field label="Akční kroky"><Textarea value={goal.actionSteps || ''} onChange={(e) => updateGoal(index, { actionSteps: e.target.value })} /></Field>
                <div className="inline-grid compact-plan-grid">
                  <Field label="Termín"><TextInput type="date" value={goal.targetDate || ''} onChange={(e) => updateGoal(index, { targetDate: e.target.value })} /></Field>
                  <label className="checkbox-row flat-checkbox"><input type="checkbox" checked={Boolean(goal.isCompleted)} onChange={(e) => updateGoal(index, { isCompleted: e.target.checked })} /><span><strong>Splněno</strong></span></label>
                </div>
                {goal.isCompleted && <Field label="Hodnocení cíle"><Textarea value={goal.goalEvaluation || ''} onChange={(e) => updateGoal(index, { goalEvaluation: e.target.value })} /></Field>}
              </div>
            ))}
          </div>

          <Field label="Závěrečné vyhodnocení plánu"><Textarea value={draft.finalEvaluation || ''} onChange={(e) => setDraft({ ...draft, finalEvaluation: e.target.value })} /></Field>
          <div className="document-output">
            <div className="document-output-head">
              <strong>Výstup dokumentu</strong>
              <span>{String(draft.acceptedPlanText || '').length} znaků</span>
            </div>
            <Textarea
              value={draft.acceptedPlanText || ''}
              onChange={(e) => setDraft({ ...draft, acceptedPlanText: e.target.value })}
              rows={String(draft.acceptedPlanText || '').trim() ? 12 : 2}
              placeholder="Po přijetí AI návrhu se zde zobrazí finální text individuálního plánu."
            />
          </div>
          <Button onClick={onSubmit}>{draft.plan_id ? 'Uložit úpravu plánu' : 'Uložit individuální plán'}</Button>
        </Card>
      ) : (
        <div className="empty compact-empty">Vyberte klienta pro zobrazení individuálního plánu.</div>
      )}
    </aside>
  );
};

const KA1_SPECIFIC_FIELDS = {
  'depistáž': [
    { key: 'mistoDepistaze', label: 'Místo depistáže', type: 'select', options: ['veřejný prostor', 'domácnost', 'instituce', 'služba', 'jiné'] },
    { key: 'zpusobKontaktu', label: 'Způsob kontaktu', type: 'select', options: ['aktivní oslovení', 'doporučení instituce', 'podnět veřejnosti', 'klient sám oslovil pracovníka'] },
    { key: 'zajemOSpolupraci', label: 'Zájem o další spolupráci', type: 'select', options: ['ano', 'ne', 'nerozhodnut'] },
    { key: 'nabidnutaPomoc', label: 'Nabídnutá pomoc / předané kontakty', type: 'textarea' }
  ],
  'sociální šetření / mapování situace': [
    { key: 'mapovaneOblasti', label: 'Mapované oblasti', type: 'textarea' },
    { key: 'riziko', label: 'Míra rizika', type: 'select', options: ['nízké', 'střední', 'vysoké'] },
    { key: 'zdrojeKlienta', label: 'Zdroje klienta', type: 'textarea' },
    { key: 'potrebyKlienta', label: 'Potřeby klienta', type: 'textarea' }
  ],
  'doprovod klienta': [
    { key: 'mistoDoprovodu', label: 'Kam doprovod proběhl', type: 'select', options: ['ÚP', 'ČSSZ / OSSZ', 'lékař', 'škola', 'úřad', 'sociální služba', 'bydlení', 'soud / policie', 'jiné'] },
    { key: 'ucelDoprovodu', label: 'Účel doprovodu', type: 'textarea' },
    { key: 'vysledekJednani', label: 'Výsledek jednání', type: 'select', options: ['vyřízeno', 'částečně vyřízeno', 'nevyřízeno', 'domluven další termín'] }
  ],
  'jednání s institucí ve prospěch klienta': [
    { key: 'instituce', label: 'Instituce', type: 'text' },
    { key: 'formaKontaktu', label: 'Forma kontaktu', type: 'select', options: ['osobně', 'telefonicky', 'e-mail', 'datová schránka', 'online'] },
    { key: 'klientPritomen', label: 'Klient přítomen', type: 'select', options: ['ano', 'ne'] },
    { key: 'temaJednani', label: 'Téma jednání', type: 'textarea' }
  ],
  'krizová intervence': [
    { key: 'typKrize', label: 'Typ krize', type: 'select', options: ['bydlení', 'násilí', 'zdraví', 'psychický stav', 'finance', 'ohrožení dítěte', 'ztráta příjmu', 'jiné'] },
    { key: 'akutnost', label: 'Míra akutnosti', type: 'select', options: ['nízká', 'střední', 'vysoká'] },
    { key: 'prijataOpatreni', label: 'Přijatá opatření', type: 'textarea' },
    { key: 'navaznaPomoc', label: 'Předání návazné pomoci', type: 'textarea' }
  ],
  'telefonický / online kontakt': [
    { key: 'formaKontaktu', label: 'Forma kontaktu', type: 'select', options: ['telefon', 'SMS', 'e-mail', 'videohovor', 'chat'] },
    { key: 'duvodKontaktu', label: 'Důvod kontaktu', type: 'select', options: ['domluva termínu', 'kontrola plnění', 'poradenství', 'informace', 'urgence', 'jiné'] },
    { key: 'vysledekKontaktu', label: 'Výsledek kontaktu', type: 'textarea' }
  ],
  'administrativa ve prospěch klienta': [
    { key: 'typAdministrativy', label: 'Typ administrativy', type: 'select', options: ['žádost', 'formulář', 'kopie dokumentů', 'e-mail', 'telefonát', 'objednání', 'rešerše služby', 'příprava podkladů', 'jiné'] },
    { key: 'sKlientem', label: 'Provedeno s klientem', type: 'select', options: ['ano', 'ne'] },
    { key: 'ukon', label: 'Dokument / úkon', type: 'textarea' }
  ],
  'vyhodnocení spolupráce / ukončení podpory': [
    { key: 'duvodUkonceni', label: 'Důvod vyhodnocení / ukončení', type: 'select', options: ['splnění cíle', 'částečné splnění', 'klient ukončil spolupráci', 'předání službě', 'dlouhodobá neaktivita', 'jiné'] },
    { key: 'dosazenyPosun', label: 'Dosažený posun', type: 'select', options: ['ano', 'částečně', 'ne'] },
    { key: 'doporuceni', label: 'Doporučení', type: 'textarea' }
  ]
};

const renderSpecificField = (field, draft, setDraft) => {
  const specificFields = draft.specificFields || {};
  const value = specificFields[field.key] || '';
  const update = (nextValue) => setDraft({ ...draft, specificFields: { ...specificFields, [field.key]: nextValue } });
  if (field.type === 'select') {
    return <Field key={field.key} label={field.label}><Select value={value} onChange={(e) => update(e.target.value)}><option value="">Vyberte</option>{field.options.map((item) => <option key={item}>{item}</option>)}</Select></Field>;
  }
  if (field.type === 'textarea') {
    return <Field key={field.key} label={field.label}><Textarea value={value} onChange={(e) => update(e.target.value)} /></Field>;
  }
  return <Field key={field.key} label={field.label}><TextInput value={value} onChange={(e) => update(e.target.value)} /></Field>;
};
const KA1_TIME_OPTIONS = Array.from({ length: 25 }, (_, index) => {
  const totalMinutes = 7 * 60 + index * 30;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = String(totalMinutes % 60).padStart(2, '0');
  return String(hours).padStart(2, '0') + ':' + minutes;
});

const timeOptionsWithValue = (value) => value && !KA1_TIME_OPTIONS.includes(value) ? [value, ...KA1_TIME_OPTIONS] : KA1_TIME_OPTIONS;

const parseTimeToMinutes = (value) => {
  const match = String(value || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
};

const calculateHours = (timeFrom, timeTo) => {
  const from = parseTimeToMinutes(timeFrom);
  const to = parseTimeToMinutes(timeTo);
  if (from == null || to == null) return '';
  const minutes = to >= from ? to - from : to + 24 * 60 - from;
  if (minutes <= 0) return '';
  return String(Math.round((minutes / 60) * 100) / 100);
};

const updateKa1Time = (draft, setDraft, field, value) => {
  const next = { ...draft, [field]: value };
  next.hours = calculateHours(next.timeFrom, next.timeTo);
  setDraft(next);
};

export const KA1PerformanceForm = ({ draft, setDraft, planGoalOptions = [], generatedText, setGeneratedText, onGenerate, onSaveDocument, isGenerating = false, generationError = '' }) => {
  const hasGeneratedText = Boolean(String(generatedText || '').trim());
  const ka1GoalOptions = [
    { value: 'one-off', label: 'Jednorázová zakázka' },
    ...planGoalOptions
  ];
  const selectedGoalValue = draft.linkedPlanGoalId || 'one-off';
  const specificFields = KA1_SPECIFIC_FIELDS[draft.type] || [];
  const updatePlanGoal = (value) => {
    const selected = ka1GoalOptions.find((option) => option.value === value);
    setDraft({
      ...draft,
      linkedPlanGoalId: value,
      linkedPlanGoalLabel: selected?.label || ''
    });
  };

  return (
    <Card title="Zápis výkonu" description="Vyplňte podklady, vygenerujte návrh a uložte až finální dokument.">
      <div className="form-grid ka1-document-grid">
        <Field label="Datum výkonu"><TextInput type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></Field>
        <Field label="OD"><Select value={draft.timeFrom || ''} onChange={(e) => updateKa1Time(draft, setDraft, 'timeFrom', e.target.value)}><option value="">Vyberte čas</option>{timeOptionsWithValue(draft.timeFrom || '').map((item) => <option key={item} value={item}>{item}</option>)}</Select></Field>
        <Field label="DO"><Select value={draft.timeTo || ''} onChange={(e) => updateKa1Time(draft, setDraft, 'timeTo', e.target.value)}><option value="">Vyberte čas</option>{timeOptionsWithValue(draft.timeTo || '').map((item) => <option key={item} value={item}>{item}</option>)}</Select></Field>
        <Field label="Počet hodin"><TextInput value={draft.hours || ''} readOnly placeholder="Dopočítá se z času" /></Field>
        <Field label="Typ výkonu"><Select value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value, specificFields: {} })}>{codebooks.performanceTypes.map((item) => <option key={item}>{item}</option>)}</Select></Field>
        <Field label="Téma podpory"><Select value={draft.supportArea || ''} onChange={(e) => setDraft({ ...draft, supportArea: e.target.value })}><option value="">Vyberte</option>{codebooks.supportAreas.map((item) => <option key={item}>{item}</option>)}</Select></Field>
        <Field label="Forma poskytování"><Select value={draft.place || ''} onChange={(e) => setDraft({ ...draft, place: e.target.value })}><option value="">Vyberte</option>{['ambulantní', 'terénní'].map((item) => <option key={item}>{item}</option>)}</Select></Field>
        <Field label="Cíl IP">
          <Select value={selectedGoalValue} onChange={(e) => updatePlanGoal(e.target.value)}>
            {ka1GoalOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </Select>
        </Field>
        <Field label="Popis"><Textarea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></Field>
        <Field label="Výsledek"><Textarea value={draft.result} onChange={(e) => setDraft({ ...draft, result: e.target.value })} /></Field>
        <Field label="Navazující krok"><Textarea value={draft.nextStep} onChange={(e) => setDraft({ ...draft, nextStep: e.target.value })} /></Field>
      </div>
      {specificFields.length > 0 && (
        <div className="inline-grid ka1-specific-grid">
          {specificFields.map((field) => renderSpecificField(field, draft, setDraft))}
        </div>
      )}
      <div className="button-row">
        <Button onClick={onGenerate}>Vygenerovat návrh</Button>
        <Button variant="secondary" onClick={onSaveDocument}>Ulož dokument</Button>
      </div>
      {generationError && <div className="form-error">{generationError}</div>}
      <div className="document-output">
        <div className="document-output-head">
          <strong>Výstup dokumentu</strong>
          <span>{String(generatedText || '').length} znaků</span>
        </div>
        <Textarea
          value={generatedText || ''}
          onChange={(e) => setGeneratedText(e.target.value)}
          rows={hasGeneratedText ? 14 : 2}
          placeholder="Po vygenerování nebo ručním dopsání se zde zobrazí text dokumentu."
        />
      </div>
    </Card>
  );
};


export const ReadOnlyIndividualPlanPanel = ({ clients, selectedClientId, onClientChange, plan }) => {
  const goals = plan?.goals?.filter((goal) => String(goal.goalDescription || '').trim()) || [];

  return (
    <aside className="ka-client-sidebar">
      <Card title="Klient">
        <Field label="Klient"><Select value={selectedClientId} onChange={(e) => onClientChange(e.target.value)}><option value="">Vyberte klienta</option>{clients.map((c) => <option key={c.klient_id} value={c.klient_id}>{c.klient_id} · {c.firstName} {c.lastName}</option>)}</Select></Field>
      </Card>
      {selectedClientId ? (
        <Card title="Individuální plán" description="Přebráno z KA1-Individuální podpora. Náhled v KA2 není editovatelný.">
          {plan ? (
            <div className="readonly-plan">
              <div>
                <strong>Silné stránky a limity</strong>
                <p>{plan.strengthsAndLimits || 'Nevyplněno.'}</p>
              </div>
              <div>
                <strong>Identifikované bariéry / potřeby</strong>
                <p>{plan.identifiedBarriers || 'Nevyplněno.'}</p>
              </div>
              <div>
                <strong>Cíle</strong>
                {goals.length ? goals.map((goal, index) => (
                  <div key={goal.goalId || index} className="readonly-goal">
                    <span>Cíl {index + 1}</span>
                    <p>{goal.goalDescription}</p>
                    {goal.actionSteps && <small>{goal.actionSteps}</small>}
                  </div>
                )) : <p>Není zadaný žádný cíl.</p>}
              </div>
              <div>
                <strong>Závěrečné vyhodnocení plánu</strong>
                <p>{plan.finalEvaluation || 'Nevyplněno.'}</p>
              </div>
              <div className="document-output">
                <div className="document-output-head">
                  <strong>Výstup dokumentu</strong>
                  <span>{String(plan.acceptedPlanText || '').length} znaků</span>
                </div>
                <p>{plan.acceptedPlanText || 'Zatím není přijatý žádný AI návrh individuálního plánu.'}</p>
              </div>
            </div>
          ) : (
            <div className="empty compact-empty">Klient zatím nemá uložený individuální plán v KA1.</div>
          )}
        </Card>
      ) : (
        <div className="empty compact-empty">Vyberte klienta pro zobrazení individuálního plánu.</div>
      )}
    </aside>
  );
};

export const KA2CaseManagementForm = ({ draft, setDraft, partners, planGoalOptions = [], generatedText, setGeneratedText, onGenerate, onSaveDocument, isGenerating = false, generationError = '' }) => {
  const selectedIds = draft.selectedPartnerIds || [];
  const selectedPartners = partners.filter((partner) => selectedIds.includes(partner.partner_id));
  const hasGeneratedText = Boolean(String(generatedText || '').trim());
  const ka2GoalOptions = [
    { value: 'one-off', label: 'Jednorázová zakázka' },
    ...planGoalOptions
  ];
  const selectedGoalValue = draft.linkedPlanGoalId || 'one-off';
  const updatePlanGoal = (value) => {
    const selected = ka2GoalOptions.find((option) => option.value === value);
    setDraft({
      ...draft,
      linkedPlanGoalId: value,
      linkedPlanGoalLabel: selected?.label || ''
    });
  };
  const togglePartner = (partnerId) => {
    const nextIds = selectedIds.includes(partnerId)
      ? selectedIds.filter((id) => id !== partnerId)
      : [...selectedIds, partnerId];
    const nextPartners = partners.filter((partner) => nextIds.includes(partner.partner_id));
    setDraft({
      ...draft,
      selectedPartnerIds: nextIds,
      participantCount: String(nextPartners.length),
      participantInstitutions: nextPartners.map((partner) => partner.name).join('; ')
    });
  };

  return (
    <Card title="Zápis case managementu" description="Vyplňte podklady, vygenerujte návrh a uložte až finální dokument.">
      <div className="form-grid ka1-document-grid">
        <Field label="Datum výkonu"><TextInput type="date" value={draft.date || ''} onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></Field>
        <Field label="OD"><Select value={draft.timeFrom || ''} onChange={(e) => updateKa1Time(draft, setDraft, 'timeFrom', e.target.value)}><option value="">Vyberte čas</option>{timeOptionsWithValue(draft.timeFrom || '').map((item) => <option key={item} value={item}>{item}</option>)}</Select></Field>
        <Field label="DO"><Select value={draft.timeTo || ''} onChange={(e) => updateKa1Time(draft, setDraft, 'timeTo', e.target.value)}><option value="">Vyberte čas</option>{timeOptionsWithValue(draft.timeTo || '').map((item) => <option key={item} value={item}>{item}</option>)}</Select></Field>
        <Field label="Počet hodin"><TextInput value={draft.hours || ''} readOnly placeholder="Dopočítá se z času" /></Field>
        <Field label="Typ podpory"><Select value={draft.meetingType || ''} onChange={(e) => setDraft({ ...draft, meetingType: e.target.value })}>{codebooks.caseManagementSupportTypes.map((item) => <option key={item}>{item}</option>)}</Select></Field>
        <Field label="Počet aktérů"><TextInput value={selectedPartners.length} readOnly /></Field>
        <Field label="Cíl IP">
          <Select value={selectedGoalValue} onChange={(e) => updatePlanGoal(e.target.value)}>
            {ka2GoalOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </Select>
        </Field>
        <Field label="Zapojení aktéři">
          <div className="partner-checklist compact-partner-checklist">
            <div className="partner-checklist-grid">
              {partners.map((partner) => (
                <label key={partner.partner_id} className="checkbox-row">
                  <input type="checkbox" checked={selectedIds.includes(partner.partner_id)} onChange={() => togglePartner(partner.partner_id)} />
                  <span>
                    <strong>{partner.name}</strong>
                    <small>{[partner.actorType, partner.contactPerson].filter(Boolean).join(' · ')}</small>
                  </span>
                </label>
              ))}
            </div>
            {partners.length === 0 && <p className="muted">Nejdřív uložte aktéry v kartě KA2-Tvorba sítě.</p>}
          </div>
        </Field>
        <Field label="Popis"><Textarea value={draft.course || ''} onChange={(e) => setDraft({ ...draft, course: e.target.value })} /></Field>
        <Field label="Výsledek"><Textarea value={draft.conclusions || ''} onChange={(e) => setDraft({ ...draft, conclusions: e.target.value })} /></Field>
        <Field label="Navazující krok"><Textarea value={draft.nextSteps || ''} onChange={(e) => setDraft({ ...draft, nextSteps: e.target.value })} /></Field>
      </div>
      <div className="button-row">
        <Button onClick={onGenerate}>Vygenerovat návrh</Button>
        <Button variant="secondary" onClick={onSaveDocument}>Ulož dokument</Button>
      </div>
      {generationError && <div className="form-error">{generationError}</div>}
      <div className="document-output">
        <div className="document-output-head">
          <strong>Výstup dokumentu</strong>
          <span>{String(generatedText || '').length} znaků</span>
        </div>
        <Textarea
          value={generatedText || ''}
          onChange={(e) => setGeneratedText(e.target.value)}
          rows={hasGeneratedText ? 14 : 2}
          placeholder="Po vygenerování nebo ručním dopsání se zde zobrazí text dokumentu."
        />
      </div>
    </Card>
  );
};

export const KA2CaseForm = ({ clients, draft, setDraft, onSubmit }) => (
  <Card title="KA2-Case management">
    <div className="form-grid">
      <Field label="Klient"><Select value={draft.klient_id} onChange={(e) => setDraft({ ...draft, klient_id: e.target.value })}><option value="">Vyberte klienta</option>{clients.map((c) => <option key={c.klient_id} value={c.klient_id}>{c.klient_id} · {c.firstName} {c.lastName}</option>)}</Select></Field>
      <Field label="Datum zahájení"><TextInput type="date" value={draft.startDate} onChange={(e) => setDraft({ ...draft, startDate: e.target.value })} /></Field>
      <Field label="Datum ukončení"><TextInput type="date" value={draft.endDate} onChange={(e) => setDraft({ ...draft, endDate: e.target.value })} /></Field>
      <Field label="Stav case managementu"><Select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })}>{['Aktivní', 'Ukončený', 'Rozpracovaný', 'Stornovaný'].map((item) => <option key={item}>{item}</option>)}</Select></Field>
      <Field label="Souhlas klienta"><Select value={draft.clientConsent} onChange={(e) => setDraft({ ...draft, clientConsent: e.target.value })}>{yesNo.map((item) => <option key={item}>{item}</option>)}</Select></Field>
      <Field label="Zapojené instituce"><TextInput value={draft.institutions} onChange={(e) => setDraft({ ...draft, institutions: e.target.value })} /></Field>
      <Field label="Počet institucí"><TextInput type="number" value={draft.institutionCount} onChange={(e) => setDraft({ ...draft, institutionCount: e.target.value })} /></Field>
      <Field label="Garantovaný pracovník"><Select value={draft.leadWorker} onChange={(e) => setDraft({ ...draft, leadWorker: e.target.value })}>{codebooks.workers.map((item) => <option key={item}>{item}</option>)}</Select></Field>
      <Field label="Důvod zařazení"><Textarea value={draft.reason} onChange={(e) => setDraft({ ...draft, reason: e.target.value })} /></Field>
      <Field label="Cíl case managementu"><Textarea value={draft.goal} onChange={(e) => setDraft({ ...draft, goal: e.target.value })} /></Field>
      <Field label="Plán podpory"><Textarea value={draft.supportPlan} onChange={(e) => setDraft({ ...draft, supportPlan: e.target.value })} /></Field>
      <Field label="Dohodnuté kroky"><Textarea value={draft.agreedSteps} onChange={(e) => setDraft({ ...draft, agreedSteps: e.target.value })} /></Field>
      <Field label="Vyhodnocení"><Textarea value={draft.evaluation} onChange={(e) => setDraft({ ...draft, evaluation: e.target.value })} /></Field>
    </div>
    <Button onClick={onSubmit}>{draft.case_management_id ? 'Uložit úpravu případu' : 'Založit případ'}</Button>
  </Card>
);

export const KA2MeetingForm = ({ clients, cases, draft, setDraft, onSubmit }) => {
  const availableCases = cases.filter((item) => !draft.klient_id || item.klient_id === draft.klient_id);

  return (
    <Card title="Případové / multioborové setkání" description="Zápis vzniká přímo v aplikaci a následně se tiskne nebo exportuje.">
      <div className="form-grid">
        <Field label="Klient"><Select value={draft.klient_id} onChange={(e) => setDraft({ ...draft, klient_id: e.target.value, case_management_id: '' })}><option value="">Vyberte klienta</option>{clients.map((c) => <option key={c.klient_id} value={c.klient_id}>{c.klient_id} · {c.firstName} {c.lastName}</option>)}</Select></Field>
        <Field label="Vazba na case_management_id"><Select value={draft.case_management_id} onChange={(e) => setDraft({ ...draft, case_management_id: e.target.value })}><option value="">Bez vazby</option>{availableCases.map((item) => <option key={item.case_management_id}>{item.case_management_id}</option>)}</Select></Field>
        <Field label="Datum setkání"><TextInput type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></Field>
        <Field label="Čas od"><TextInput type="time" value={draft.timeFrom} onChange={(e) => setDraft({ ...draft, timeFrom: e.target.value })} /></Field>
        <Field label="Čas do"><TextInput type="time" value={draft.timeTo} onChange={(e) => setDraft({ ...draft, timeTo: e.target.value })} /></Field>
        <Field label="Typ setkání"><TextInput value={draft.meetingType} onChange={(e) => setDraft({ ...draft, meetingType: e.target.value })} /></Field>
        <Field label="Místo setkání"><TextInput value={draft.place} onChange={(e) => setDraft({ ...draft, place: e.target.value })} /></Field>
        <Field label="Účast klienta"><Select value={draft.clientPresent} onChange={(e) => setDraft({ ...draft, clientPresent: e.target.value })}>{yesNo.map((item) => <option key={item}>{item}</option>)}</Select></Field>
        <Field label="Účastníci - jména"><Textarea value={draft.participantNames} onChange={(e) => setDraft({ ...draft, participantNames: e.target.value })} /></Field>
        <Field label="Účastníci - instituce"><Textarea value={draft.participantInstitutions} onChange={(e) => setDraft({ ...draft, participantInstitutions: e.target.value })} /></Field>
        <Field label="Počet účastníků"><TextInput type="number" value={draft.participantCount} onChange={(e) => setDraft({ ...draft, participantCount: e.target.value })} /></Field>
        <Field label="Zápis vytvořen"><Select value={draft.recordCreated} onChange={(e) => setDraft({ ...draft, recordCreated: e.target.value })}>{yesNo.map((item) => <option key={item}>{item}</option>)}</Select></Field>
        <Field label="Prezenční listina vytištěna/podepsána/založena"><Select value={draft.attendanceSigned} onChange={(e) => setDraft({ ...draft, attendanceSigned: e.target.value })}>{yesNo.map((item) => <option key={item}>{item}</option>)}</Select></Field>

        <Field label="Cíl setkání"><Textarea value={draft.goal} onChange={(e) => setDraft({ ...draft, goal: e.target.value })} /></Field>
        <Field label="Průběh setkání"><Textarea value={draft.course} onChange={(e) => setDraft({ ...draft, course: e.target.value })} /></Field>
        <Field label="Závěry"><Textarea value={draft.conclusions} onChange={(e) => setDraft({ ...draft, conclusions: e.target.value })} /></Field>
        <Field label="Dohody a odpovědnosti"><Textarea value={draft.agreements} onChange={(e) => setDraft({ ...draft, agreements: e.target.value })} /></Field>
        <Field label="Další postup"><Textarea value={draft.nextSteps} onChange={(e) => setDraft({ ...draft, nextSteps: e.target.value })} /></Field>
        <Field label="Poznámka"><Textarea value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} /></Field>
      </div>
      <Button onClick={onSubmit}>{draft.meeting_id ? 'Uložit úpravu setkání' : 'Uložit setkání'}</Button>
    </Card>
  );
};

export const PartnerNetworkForm = ({ draft, setDraft, onSubmit }) => (
  <Card title="KA2-Tvorba sítě - Síť aktérů" description="Registr aktérů zapojených do partnerské sítě.">
    <div className="form-grid">
      <Field label="Název subjektu"><TextInput value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></Field>
      <Field label="Typ aktéra"><Select value={draft.actorType} onChange={(e) => setDraft({ ...draft, actorType: e.target.value })}>{codebooks.actorTypes.map((item) => <option key={item}>{item}</option>)}</Select></Field>
      <Field label="Původ sítě"><Select value={draft.networkOrigin} onChange={(e) => setDraft({ ...draft, networkOrigin: e.target.value, joinedDate: e.target.value === 'nově zapojený' ? draft.joinedDate : '' })}>{['stávající', 'nově zapojený'].map((item) => <option key={item}>{item}</option>)}</Select></Field>
      {draft.networkOrigin === 'nově zapojený' && <Field label="Datum zapojení"><TextInput type="date" value={draft.joinedDate || ''} onChange={(e) => setDraft({ ...draft, joinedDate: e.target.value })} /></Field>}
      <Field label="Kontaktní osoba"><TextInput value={draft.contactPerson} onChange={(e) => setDraft({ ...draft, contactPerson: e.target.value })} /></Field>
      <Field label="Funkce"><TextInput value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value })} /></Field>
      <Field label="Telefon"><TextInput value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} /></Field>
      <Field label="E-mail"><TextInput value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} /></Field>
    </div>
    <Button onClick={onSubmit}>{draft.partner_id ? 'Uložit úpravu aktéra' : 'Uložit aktéra do registru'}</Button>
  </Card>
);


export const NetworkMeetingForm = ({ partners, draft, setDraft, onSubmit, generatedText = '', setGeneratedText, onGenerate, isGenerating = false, generationError = '' }) => {
  const selectedIds = draft.selectedPartnerIds || [];
  const selectedRtMembers = draft.selectedRtMembers || [];
  const otherParticipants = String(draft.otherParticipants || '').split(/[,;\n]/).map((item) => item.trim()).filter(Boolean);
  const selectedCount = selectedIds.length + selectedRtMembers.length + otherParticipants.length;
  const isTeamMeeting = String(draft.meetingType || '').toLowerCase() === 'porada';
  const hasGeneratedText = Boolean(String(generatedText || '').trim());
  const togglePartner = (partnerId) => {
    const nextIds = selectedIds.includes(partnerId)
      ? selectedIds.filter((id) => id !== partnerId)
      : [...selectedIds, partnerId];
    setDraft({ ...draft, selectedPartnerIds: nextIds });
  };

  const toggleRtMember = (worker) => {
    const nextMembers = selectedRtMembers.includes(worker)
      ? selectedRtMembers.filter((item) => item !== worker)
      : [...selectedRtMembers, worker];
    setDraft({ ...draft, selectedRtMembers: nextMembers });
  };

  return (
    <Card title="KA2-Tvorba sítě - Zápis aktivit" description="Jednotná evidence síťování, schůzek aktérů a porad k rozvoji sítě.">
      <div className="form-grid network-activity-grid">
        <Field label="Datum"><TextInput type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></Field>

        <Field label="Typ aktivity"><Select value={draft.meetingType} onChange={(e) => setDraft({ ...draft, meetingType: e.target.value })}>{['koordinační setkání', 'Porada', 'rozšíření nebo udržení sítě', 'skupinová', 'individuální'].map((item) => <option key={item}>{item}</option>)}</Select></Field>
        <Field label="Počet účastníků"><TextInput value={selectedCount} readOnly /></Field>
        <Field label="OD"><Select value={draft.timeFrom || ''} onChange={(e) => updateKa1Time(draft, setDraft, 'timeFrom', e.target.value)}><option value="">Vyberte čas</option>{timeOptionsWithValue(draft.timeFrom || '').map((item) => <option key={item} value={item}>{item}</option>)}</Select></Field>
        <Field label="DO"><Select value={draft.timeTo || ''} onChange={(e) => updateKa1Time(draft, setDraft, 'timeTo', e.target.value)}><option value="">Vyberte čas</option>{timeOptionsWithValue(draft.timeTo || '').map((item) => <option key={item} value={item}>{item}</option>)}</Select></Field>
        <Field label="Trvání"><TextInput value={draft.hours || ''} readOnly placeholder="Dopočítá se z času" /></Field>
        <Field label="Místo setkání"><TextInput value={draft.place} onChange={(e) => setDraft({ ...draft, place: e.target.value })} /></Field>

        <Field label="Obsah a výsledek aktivity"><Textarea value={draft.content} onChange={(e) => setDraft({ ...draft, content: e.target.value })} /></Field>
        <Field label="Výstup / domluvené kroky"><Textarea value={draft.outputs} onChange={(e) => setDraft({ ...draft, outputs: e.target.value })} /></Field>
        <Field label="Další postup"><Textarea value={draft.nextSteps} onChange={(e) => setDraft({ ...draft, nextSteps: e.target.value })} /></Field>
      </div>

      {isTeamMeeting && (
        <div className="partner-checklist">
          <div>
            <strong>Přítomní členové RT</strong>
            <p className="muted">U porady vyberte členy realizačního týmu a případně doplňte další osoby.</p>
          </div>
          <div className="partner-checklist-grid">
            {codebooks.workers.map((worker) => (
              <label key={worker} className="checkbox-row">
                <input type="checkbox" checked={selectedRtMembers.includes(worker)} onChange={() => toggleRtMember(worker)} />
                <span><strong>{worker}</strong></span>
              </label>
            ))}
          </div>
          <Field label="Další osoby"><Textarea value={draft.otherParticipants || ''} onChange={(e) => setDraft({ ...draft, otherParticipants: e.target.value })} placeholder="Každou osobu uveďte na samostatný řádek nebo oddělte středníkem." /></Field>
        </div>
      )}
      <div className="partner-checklist">
        <div>
          <strong>Zapojení aktéři</strong>
          <p className="muted">Vyberte účastníky aktivity. Ze stejného výběru lze před schůzkou vytisknout prezenční listinu.</p>
        </div>
        <div className="partner-checklist-grid">
          {partners.map((partner) => (
            <label key={partner.partner_id} className="checkbox-row">
              <input type="checkbox" checked={selectedIds.includes(partner.partner_id)} onChange={() => togglePartner(partner.partner_id)} />
              <span>
                <strong>{partner.name}</strong>
                <small>{[partner.actorType, partner.contactPerson].filter(Boolean).join(' · ')}</small>
              </span>
            </label>
          ))}
        </div>
        {partners.length === 0 && <p className="muted">Nejdřív uložte alespoň jeden subjekt do sítě.</p>}
      </div>

      <div className="button-row">
        <Button onClick={onGenerate} disabled={isGenerating}>{isGenerating ? 'Generuji...' : 'Vygenerovat návrh'}</Button>
        <Button onClick={onSubmit}>{draft.network_meeting_id ? 'Uložit úpravu aktivity' : 'Uložit aktivitu sítě'}</Button>
      </div>
      {generationError && <div className="form-error">{generationError}</div>}
      <div className="document-output">
        <div className="document-output-head">
          <strong>Výstup dokumentu</strong>
          <span>{String(generatedText || '').length} znaků</span>
        </div>
        <Textarea
          value={generatedText || ''}
          onChange={(e) => setGeneratedText?.(e.target.value)}
          rows={hasGeneratedText ? 12 : 2}
          placeholder="Po vygenerování nebo ručním dopsání se zde zobrazí text zápisu aktivity sítě."
        />
      </div>
    </Card>
  );
};

export { ClientForm };

















