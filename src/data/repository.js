import { seedData } from './seedData.js';

const STORAGE_KEY = 'moravsky-beroun-vykaznictvi-v1';
const USER = 'test-user';
const CLIENTS_API_URL = import.meta.env.VITE_CLIENTS_API_URL || '';
const CLIENTS_API_TOKEN = import.meta.env.VITE_CLIENTS_API_TOKEN || '';

const clone = (value) => JSON.parse(JSON.stringify(value));

const ensureDataShape = (data) => ({
  ...clone(seedData),
  ...(data || {}),
  clients: data?.clients || [],
  performances: data?.performances || [],
  individualPlans: data?.individualPlans || [],
  caseManagement: data?.caseManagement || [],
  meetings: data?.meetings || [],
  partners: data?.partners || [],
  networkMeetings: data?.networkMeetings || [],
  documents: data?.documents || []
});

const withAudit = (record, existing) => {
  const now = new Date().toISOString();
  return {
    ...record,
    created_at: existing?.created_at || now,
    created_by: existing?.created_by || USER,
    updated_at: now,
    updated_by: USER
  };
};

const nextId = (prefix, collection, field) => {
  const max = collection.reduce((highest, item) => {
    const numeric = Number(String(item[field] || '').replace(`${prefix}-`, ''));
    return Number.isFinite(numeric) ? Math.max(highest, numeric) : highest;
  }, 0);
  return `${prefix}-${String(max + 1).padStart(4, '0')}`;
};

const isClientsApiEnabled = () => CLIENTS_API_URL.trim().length > 0;

const toIsoDate = (value) => {
  if (!value) return '';
  if (typeof value === 'string') return value.slice(0, 10);
  return value;
};

const firstValue = (...values) => values.find((value) => value !== undefined && value !== null && value !== '') || '';

const joinAddress = (street, number) => [street, number].filter(Boolean).join(' ');

const normalizeGender = (value) => {
  const normalized = String(value || '').trim().toLowerCase();
  if (normalized === 'muž' || normalized === 'muz') return 'muž';
  if (normalized === 'žena' || normalized === 'zena') return 'žena';
  return value || '';
};

const sheetClientToApp = (row) => ({
  klient_id: row.klient_id || '',
  firstName: row.jmeno || '',
  lastName: row.prijmeni || '',
  birthDate: toIsoDate(row.datum_narozeni),
  gender: normalizeGender(row.pohlavi),
  address: joinAddress(firstValue(row.ulice, row.trvale_bydliste_ulice), row.cislo_popisne),
  municipality: firstValue(row.mesto, row.obec_cast),
  postalCode: row.psc || '',
  phone: row.telefon || '',
  email: row.email || '',
  dataBox: row.datova_schranka || '',
  labourMarketStatus: row.postaveni_na_trhu_prace || '',
  education: firstValue(row.dosazene_vzdelani, row.nejvyssi_dosazene_vzdelani),
  disadvantageType: firstValue(row.znevyhodneni, row.typ_znevyhodneni),
  entryDate: toIsoDate(row.datum_vstupu_do_projektu),
  exitDate: toIsoDate(row.datum_vystupu_z_projektu),
  status: row.stav_klienta || '',
  caseManagementNeed: row.case_management_potreba || 'Ne',
  caseManagementReason: row.case_management_duvod || '',
  caseManagementSince: toIsoDate(row.case_management_od),
  note: row.poznamka || '',
  drive_folder_url: row.drive_folder_url || '',
  monitoring_list_url: row.monitoring_list_url || '',
  created_at: row.created_at || '',
  created_by: row.created_by || USER,
  updated_at: row.updated_at || '',
  updated_by: row.updated_by || USER
});

const splitAddress = (address = '') => {
  const trimmed = String(address || '').trim();
  const match = trimmed.match(/^(.*?)[,\s]+(\d+[a-zA-Z]?)$/);
  return {
    street: match ? match[1].trim() : trimmed,
    number: match ? match[2].trim() : ''
  };
};

const appClientToSheet = (client) => {
  const address = splitAddress(client.address);
  return {
    klient_id: client.klient_id || '',
    jmeno: client.firstName || '',
    prijmeni: client.lastName || '',
    datum_narozeni: client.birthDate || '',
    ulice: address.street,
    cislo_popisne: address.number,
    mesto: client.municipality || '',
    psc: client.postalCode || '',
    email: client.email || '',
    datova_schranka: client.dataBox || '',
    telefon: client.phone || '',
    pohlavi: client.gender || '',
    postaveni_na_trhu_prace: client.labourMarketStatus || '',
    dosazene_vzdelani: client.education || '',
    znevyhodneni: client.disadvantageType || '',
    datum_vstupu_do_projektu: client.entryDate || '',
    datum_vystupu_z_projektu: client.exitDate || '',
    stav_klienta: client.status || '',
    case_management_potreba: client.caseManagementNeed || 'Ne',
    case_management_duvod: client.caseManagementReason || '',
    case_management_od: client.caseManagementSince || '',
    poznamka: client.note || '',
    created_at: client.created_at || '',
    created_by: client.created_by || USER,
    updated_at: client.updated_at || '',
    updated_by: client.updated_by || USER
  };
};
const sheetPartnerToApp = (row) => ({
  partner_id: row.partner_id || '',
  name: row.nazev_subjektu || '',
  actorType: row.typ_aktera || '',
  networkOrigin: row.puvod_site || 'stávající',
  joinedDate: toIsoDate(row.datum_zapojeni),
  contactPerson: row.kontaktni_osoba || '',
  role: row.funkce || '',
  phone: row.telefon || '',
  email: row.email || '',
  inNetwork: 'Ano',
  attendsMeetings: '',
  status: row.status || 'Platný',
  created_at: row.created_at || '',
  created_by: row.created_by || USER,
  updated_at: row.updated_at || '',
  updated_by: row.updated_by || USER
});

const appPartnerToSheet = (partner) => ({
  partner_id: partner.partner_id || '',
  nazev_subjektu: partner.name || '',
  typ_aktera: partner.actorType || '',
  puvod_site: partner.networkOrigin || 'stávající',
  datum_zapojeni: partner.networkOrigin === 'nově zapojený' ? partner.joinedDate || '' : '',
  kontaktni_osoba: partner.contactPerson || '',
  funkce: partner.role || '',
  telefon: partner.phone || '',
  email: partner.email || '',
  created_at: partner.created_at || '',
  created_by: partner.created_by || USER,
  updated_at: partner.updated_at || '',
  updated_by: partner.updated_by || USER
});


const parseJsonField = (value, fallback) => {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    return fallback;
  }
};

const sheetIndividualPlanToApp = (row) => ({
  plan_id: row.plan_id || '',
  klient_id: row.klient_id || '',
  strengthsAndLimits: row.silne_stranky_limity || '',
  identifiedBarriers: row.identifikovane_bariery_potreby || '',
  goals: parseJsonField(row.cile_json, []),
  finalEvaluation: row.zaverecne_vyhodnoceni || '',
  acceptedPlanText: row.accepted_plan_text || '',
  status: row.status || 'Platný',
  created_at: row.created_at || '',
  created_by: row.created_by || USER,
  updated_at: row.updated_at || '',
  updated_by: row.updated_by || USER
});

const appIndividualPlanToSheet = (plan) => ({
  plan_id: plan.plan_id || '',
  klient_id: plan.klient_id || '',
  silne_stranky_limity: plan.strengthsAndLimits || '',
  identifikovane_bariery_potreby: plan.identifiedBarriers || '',
  cile_json: JSON.stringify(plan.goals || []),
  zaverecne_vyhodnoceni: plan.finalEvaluation || '',
  accepted_plan_text: plan.acceptedPlanText || '',
  status: plan.status || 'Platný',
  created_at: plan.created_at || '',
  created_by: plan.created_by || USER,
  updated_at: plan.updated_at || '',
  updated_by: plan.updated_by || USER
});

const splitIds = (value) => String(value || '').split(';').map((item) => item.trim()).filter(Boolean);

const sheetPerformanceToApp = (row) => ({
  vykon_id: row.vykon_id || '',
  klient_id: row.klient_id || '',
  date: toIsoDate(row.datum),
  timeFrom: row.cas_od || '',
  timeTo: row.cas_do || '',
  hours: row.pocet_hodin || '',
  worker: row.pracovnik || USER,
  type: row.typ_podpory || '',
  supportArea: row.tema_podpory || row.oblast_podpory || '',
  specificFields: parseJsonField(row.specificka_pole_json, {}),
  place: row.forma_poskytovani || '',
  linkedPlanGoalId: row.cil_ip_id || '',
  linkedPlanGoalLabel: row.cil_ip || '',
  description: row.popis || '',
  result: row.vysledek || '',
  nextStep: row.dalsi_krok || '',
  documentText: row.dokument_text || '',
  documentUrl: row.document_url || '',
  status: row.status || 'Platný',
  outreach: {},
  created_at: row.created_at || '',
  created_by: row.created_by || USER,
  updated_at: row.updated_at || '',
  updated_by: row.updated_by || USER
});

const appPerformanceToSheet = (performance) => ({
  vykon_id: performance.vykon_id || '',
  klient_id: performance.klient_id || '',
  datum: performance.date || '',
  cas_od: performance.timeFrom || '',
  cas_do: performance.timeTo || '',
  pocet_hodin: performance.hours || '',
  pracovnik: performance.worker || USER,
  typ_podpory: performance.type || '',
  tema_podpory: performance.supportArea || '',
  specificka_pole_json: JSON.stringify(performance.specificFields || {}),
  forma_poskytovani: performance.place || '',
  cil_ip_id: performance.linkedPlanGoalId || '',
  cil_ip: performance.linkedPlanGoalLabel || '',
  popis: performance.description || '',
  vysledek: performance.result || '',
  dalsi_krok: performance.nextStep || '',
  dokument_text: performance.documentText || '',
  document_url: performance.documentUrl || '',
  status: performance.status || 'Platný',
  created_at: performance.created_at || '',
  created_by: performance.created_by || USER,
  updated_at: performance.updated_at || '',
  updated_by: performance.updated_by || USER
});

const sheetMeetingToApp = (row) => ({
  meeting_id: row.meeting_id || '',
  klient_id: row.klient_id || '',
  case_management_id: row.case_management_id || '',
  date: toIsoDate(row.datum),
  timeFrom: row.cas_od || '',
  timeTo: row.cas_do || '',
  hours: row.pocet_hodin || '',
  meetingType: row.typ_podpory || row.typ_setkani || '',
  place: row.forma_poskytovani || 'ambulantní',
  linkedPlanGoalId: row.cil_ip_id || '',
  linkedPlanGoalLabel: row.cil_ip || '',
  selectedPartnerIds: splitIds(row.partner_ids),
  participantInstitutions: row.partneri || '',
  participantNames: row.ucastnici || '',
  participantCount: row.pocet_akteru || row.pocet_ucastniku || '',
  goal: row.cil || '',
  course: row.popis || row.prubeh || '',
  conclusions: row.vysledek || row.zavery || '',
  agreements: row.dohody || '',
  nextSteps: row.dalsi_krok || row.dalsi_postup || '',
  note: row.poznamka || '',
  documentText: row.dokument_text || '',
  documentUrl: row.document_url || '',
  status: row.status || 'Platný',
  created_at: row.created_at || '',
  created_by: row.created_by || USER,
  updated_at: row.updated_at || '',
  updated_by: row.updated_by || USER
});

const appMeetingToSheet = (meeting) => ({
  meeting_id: meeting.meeting_id || '',
  klient_id: meeting.klient_id || '',
  case_management_id: meeting.case_management_id || '',
  datum: meeting.date || '',
  cas_od: meeting.timeFrom || '',
  cas_do: meeting.timeTo || '',
  pocet_hodin: meeting.hours || '',
  typ_podpory: meeting.meetingType || '',
  forma_poskytovani: meeting.place || 'ambulantní',
  cil_ip_id: meeting.linkedPlanGoalId || '',
  cil_ip: meeting.linkedPlanGoalLabel || '',
  partner_ids: (meeting.selectedPartnerIds || []).join(';'),
  partneri: meeting.participantInstitutions || meeting.partnerNames || '',
  ucastnici: meeting.participantNames || '',
  pocet_akteru: meeting.participantCount || '',
  popis: meeting.course || '',
  vysledek: meeting.conclusions || '',
  dalsi_krok: meeting.nextSteps || '',
  dokument_text: meeting.documentText || '',
  document_url: meeting.documentUrl || '',
  status: meeting.status || 'Platný',
  created_at: meeting.created_at || '',
  created_by: meeting.created_by || USER,
  updated_at: meeting.updated_at || '',
  updated_by: meeting.updated_by || USER
});

const sheetNetworkMeetingToApp = (row) => ({
  network_meeting_id: row.schuzka_site_id || '',
  date: toIsoDate(row.datum),
  timeFrom: row.cas_od || '',
  timeTo: row.cas_do || '',
  meetingType: row.typ_schuzky || 'skupinová',
  place: row.misto || '',
  worker: row.pracovnik || USER,
  selectedPartnerIds: String(row.partner_ids || '').split(';').map((item) => item.trim()).filter(Boolean),
  selectedRtMembers: String(row.rt_clenove || '').split(';').map((item) => item.trim()).filter(Boolean),
  otherParticipants: row.dalsi_osoby || '',
  partnerNames: row.partneri || '',
  content: row.obsah_jednani || '',
  outputs: row.vystup || '',
  nextSteps: row.dalsi_kroky || '',
  documentText: row.dokument_text || '',
  status: row.status || 'Platný',
  created_at: row.created_at || '',
  created_by: row.created_by || USER,
  updated_at: row.updated_at || '',
  updated_by: row.updated_by || USER
});

const appNetworkMeetingToSheet = (meeting) => ({
  schuzka_site_id: meeting.network_meeting_id || '',
  datum: meeting.date || '',
  cas_od: meeting.timeFrom || '',
  cas_do: meeting.timeTo || '',
  typ_schuzky: meeting.meetingType || 'skupinová',
  misto: meeting.place || '',
  pracovnik: meeting.worker || USER,
  partner_ids: (meeting.selectedPartnerIds || []).join(';'),
  rt_clenove: (meeting.selectedRtMembers || []).join(';'),
  dalsi_osoby: meeting.otherParticipants || '',
  partneri: meeting.partnerNames || '',
  obsah_jednani: meeting.content || '',
  vystup: meeting.outputs || '',
  dalsi_kroky: meeting.nextSteps || '',
  dokument_text: meeting.documentText || '',
  status: meeting.status || 'Platný',
  created_at: meeting.created_at || '',
  created_by: meeting.created_by || USER,
  updated_at: meeting.updated_at || '',
  updated_by: meeting.updated_by || USER
});

const fetchSheetClients = async () => {
  const url = new URL(CLIENTS_API_URL);
  url.searchParams.set('action', 'listClients');
  if (CLIENTS_API_TOKEN) url.searchParams.set('token', CLIENTS_API_TOKEN);

  const response = await fetch(url.toString());
  if (!response.ok) throw new Error(`Google Sheet klienti: ${response.status}`);
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Google Sheet klienti: endpoint nevracĂ­ JSON. Zkontrolujte nasazenĂ­ Apps Scriptu a pĹ™Ă­stup pro web app.');
  }
  const payload = await response.json();
  if (payload.ok === false) throw new Error(payload.error || 'Google Sheet klienti: neznĂˇmĂˇ chyba');
  return (payload.clients || []).map(sheetClientToApp);
};
const fetchSheetPartners = async () => {
  const url = new URL(CLIENTS_API_URL);
  url.searchParams.set('action', 'listPartners');
  if (CLIENTS_API_TOKEN) url.searchParams.set('token', CLIENTS_API_TOKEN);

  const response = await fetch(url.toString());
  if (!response.ok) throw new Error(`Google Sheet aktéři: ${response.status}`);
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Google Sheet aktéři: endpoint nevrací JSON.');
  }
  const payload = await response.json();
  if (payload.ok === false) throw new Error(payload.error || 'Google Sheet aktéři: neznámá chyba');
  return (payload.partners || []).map(sheetPartnerToApp);
};


const fetchSheetIndividualPlans = async () => {
  const url = new URL(CLIENTS_API_URL);
  url.searchParams.set('action', 'listIndividualPlans');
  if (CLIENTS_API_TOKEN) url.searchParams.set('token', CLIENTS_API_TOKEN);

  const response = await fetch(url.toString());
  if (!response.ok) throw new Error(`Google Sheet individu?ln? pl?ny: ${response.status}`);
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Google Sheet individu?ln? pl?ny: endpoint nevrac? JSON.');
  }
  const payload = await response.json();
  if (payload.ok === false) throw new Error(payload.error || 'Google Sheet individu?ln? pl?ny: nezn?m? chyba');
  return (payload.individualPlans || []).map(sheetIndividualPlanToApp);
};

const fetchSheetPerformances = async () => {
  const url = new URL(CLIENTS_API_URL);
  url.searchParams.set('action', 'listPerformances');
  if (CLIENTS_API_TOKEN) url.searchParams.set('token', CLIENTS_API_TOKEN);

  const response = await fetch(url.toString());
  if (!response.ok) throw new Error(`Google Sheet KA1 v?kony: ${response.status}`);
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) throw new Error('Google Sheet KA1 v?kony: endpoint nevrac? JSON.');
  const payload = await response.json();
  if (payload.ok === false) throw new Error(payload.error || 'Google Sheet KA1 v?kony: nezn?m? chyba');
  return (payload.performances || []).map(sheetPerformanceToApp);
};

const fetchSheetMeetings = async () => {
  const url = new URL(CLIENTS_API_URL);
  url.searchParams.set('action', 'listMeetings');
  if (CLIENTS_API_TOKEN) url.searchParams.set('token', CLIENTS_API_TOKEN);

  const response = await fetch(url.toString());
  if (!response.ok) throw new Error(`Google Sheet KA2 z?pisy: ${response.status}`);
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) throw new Error('Google Sheet KA2 z?pisy: endpoint nevrac? JSON.');
  const payload = await response.json();
  if (payload.ok === false) throw new Error(payload.error || 'Google Sheet KA2 z?pisy: nezn?m? chyba');
  return (payload.meetings || []).map(sheetMeetingToApp);
};

const fetchSheetNetworkMeetings = async () => {
  const url = new URL(CLIENTS_API_URL);
  url.searchParams.set('action', 'listNetworkMeetings');
  if (CLIENTS_API_TOKEN) url.searchParams.set('token', CLIENTS_API_TOKEN);

  const response = await fetch(url.toString());
  if (!response.ok) throw new Error(`Google Sheet schůzky sítě: ${response.status}`);
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Google Sheet schůzky sítě: endpoint nevrací JSON.');
  }
  const payload = await response.json();
  if (payload.ok === false) throw new Error(payload.error || 'Google Sheet schůzky sítě: neznámá chyba');
  return (payload.networkMeetings || []).map(sheetNetworkMeetingToApp);
};

const postClientAction = async (payload) => {
  const response = await fetch(CLIENTS_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ token: CLIENTS_API_TOKEN, ...payload })
  });
  if (!response.ok) throw new Error(`Google Sheet akce: ${response.status}`);
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Google Sheet akce: endpoint nevrací JSON.');
  }
  const result = await response.json();
  if (result.ok === false) throw new Error(result.error || 'Google Sheet akce: neznámá chyba');
  return result;
};
const saveSheetClient = async (client) => {
  const result = await postClientAction({
    action: 'saveClient',
    client: appClientToSheet(client)
  });
  return sheetClientToApp(result.client || appClientToSheet(client));
};
const saveSheetPartner = async (partner) => {
  const result = await postClientAction({
    action: 'savePartner',
    partner: appPartnerToSheet(partner)
  });
  return sheetPartnerToApp(result.partner || appPartnerToSheet(partner));
};


const saveSheetIndividualPlan = async (plan) => {
  const result = await postClientAction({
    action: 'saveIndividualPlan',
    individualPlan: appIndividualPlanToSheet(plan)
  });
  return sheetIndividualPlanToApp(result.individualPlan || appIndividualPlanToSheet(plan));
};

const saveSheetPerformance = async (performance) => {
  const result = await postClientAction({
    action: 'savePerformance',
    performance: appPerformanceToSheet(performance)
  });
  return sheetPerformanceToApp(result.performance || appPerformanceToSheet(performance));
};

const saveSheetMeeting = async (meeting) => {
  const result = await postClientAction({
    action: 'saveMeeting',
    meeting: appMeetingToSheet(meeting)
  });
  return sheetMeetingToApp(result.meeting || appMeetingToSheet(meeting));
};

const mergeIndividualPlansFromSources = (localPlans = [], remotePlans = []) => {
  const localByKey = new Map(localPlans.map((plan) => [plan.plan_id || plan.klient_id, plan]));
  const merged = remotePlans.map((remotePlan) => {
    const localPlan = localByKey.get(remotePlan.plan_id || remotePlan.klient_id) || localPlans.find((plan) => plan.klient_id === remotePlan.klient_id);
    if (!localPlan) return remotePlan;
    return {
      ...remotePlan,
      acceptedPlanText: String(remotePlan.acceptedPlanText || '').trim()
        ? remotePlan.acceptedPlanText
        : localPlan.acceptedPlanText || '',
      documentText: String(remotePlan.documentText || '').trim()
        ? remotePlan.documentText
        : localPlan.documentText || ''
    };
  });

  localPlans.forEach((localPlan) => {
    const exists = merged.some((plan) => (plan.plan_id && plan.plan_id === localPlan.plan_id) || (plan.klient_id && plan.klient_id === localPlan.klient_id));
    if (!exists) merged.push(localPlan);
  });

  return merged;
};
const mergeRemoteRecord = (localRecord, remoteRecord) => {
  const remote = remoteRecord || {};
  return Object.fromEntries(
    Object.entries({ ...localRecord, ...remote }).map(([key, value]) => [key, value === '' || value == null ? localRecord[key] ?? value : value])
  );
};

const saveSheetNetworkMeeting = async (meeting) => {
  const result = await postClientAction({
    action: 'saveNetworkMeeting',
    networkMeeting: appNetworkMeetingToSheet(meeting)
  });
  return sheetNetworkMeetingToApp(result.networkMeeting || appNetworkMeetingToSheet(meeting));
};

const deleteSheetRecord = async (action, id) => {
  await postClientAction({ action, id });
};

export const repository = {
  loadLocal() {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      const initial = ensureDataShape(clone(seedData));
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    try {
      return ensureDataShape(JSON.parse(stored));
    } catch (error) {
      const initial = ensureDataShape(clone(seedData));
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
  },

  async load() {
    const local = this.loadLocal();
    if (!isClientsApiEnabled()) return { data: local, clientsSource: 'local' };

    try {
      const clients = await fetchSheetClients();
      const partners = await fetchSheetPartners().catch((error) => {
        console.warn(error);
        return local.partners || [];
      });
      const individualPlans = await fetchSheetIndividualPlans().catch((error) => {
        console.warn(error);
        return local.individualPlans || [];
      });
      const performances = await fetchSheetPerformances().catch((error) => {
        console.warn(error);
        return local.performances || [];
      });
      const meetings = await fetchSheetMeetings().catch((error) => {
        console.warn(error);
        return local.meetings || [];
      });
      const networkMeetings = await fetchSheetNetworkMeetings().catch((error) => {
        console.warn(error);
        return local.networkMeetings || [];
      });
      const mergedIndividualPlans = mergeIndividualPlansFromSources(local.individualPlans || [], individualPlans);
      const merged = ensureDataShape({ ...local, clients, partners, individualPlans: mergedIndividualPlans, performances, meetings, networkMeetings });
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      return { data: merged, clientsSource: 'google-sheet', clientsError: '' };
    } catch (error) {
      console.warn(error);
      return { data: local, clientsSource: 'local-error', clientsError: error.message || String(error) };
    }
  },

  save(data) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return data;
  },

  reset() {
    const initial = ensureDataShape(clone(seedData));
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  },

  upsert(data, collectionName, idField, prefix, draft) {
    const collection = data[collectionName] || [];
    const id = draft[idField] || nextId(prefix, collection, idField);
    const existing = collection.find((item) => item[idField] === id);
    const saved = withAudit({ ...draft, [idField]: id }, existing);
    const nextCollection = existing
      ? collection.map((item) => (item[idField] === id ? saved : item))
      : [saved, ...collection];
    return this.save({ ...data, [collectionName]: nextCollection });
  },

  async upsertClient(data, draft) {
    const collection = data.clients || [];
    const id = draft.klient_id || nextId('KLIENT', collection, 'klient_id');
    const existing = collection.find((item) => item.klient_id === id);
    const localClient = withAudit({ ...draft, klient_id: id }, existing);

    const savedClient = isClientsApiEnabled()
      ? await saveSheetClient(localClient)
      : localClient;

    const nextClients = existing
      ? collection.map((item) => (item.klient_id === id ? savedClient : item))
      : [savedClient, ...collection];

    return this.save({ ...data, clients: nextClients });
  },

  async upsertIndividualPlan(data, draft) {
    const collection = data.individualPlans || [];
    const id = draft.plan_id || nextId('PLAN', collection, 'plan_id');
    const existing = collection.find((item) => item.plan_id === id || item.klient_id === draft.klient_id);
    const savedId = existing?.plan_id || id;
    const localPlan = withAudit({ ...draft, plan_id: savedId }, existing);

    const savedPlan = isClientsApiEnabled()
      ? mergeRemoteRecord(localPlan, await saveSheetIndividualPlan(localPlan))
      : localPlan;

    const nextPlans = existing
      ? collection.map((item) => (item.plan_id === savedId || item.klient_id === draft.klient_id ? savedPlan : item))
      : [savedPlan, ...collection];

    return this.save({ ...data, individualPlans: nextPlans });
  },

  async upsertPerformance(data, draft) {
    const collection = data.performances || [];
    const id = draft.vykon_id || nextId('VYKON', collection, 'vykon_id');
    const existing = collection.find((item) => item.vykon_id === id);
    const localPerformance = withAudit({ ...draft, vykon_id: id }, existing);

    const savedPerformance = isClientsApiEnabled()
      ? mergeRemoteRecord(localPerformance, await saveSheetPerformance(localPerformance))
      : localPerformance;

    const nextPerformances = existing
      ? collection.map((item) => (item.vykon_id === id ? savedPerformance : item))
      : [savedPerformance, ...collection];

    return this.save({ ...data, performances: nextPerformances });
  },

  async upsertMeeting(data, draft) {
    const collection = data.meetings || [];
    const id = draft.meeting_id || nextId('SETKANI', collection, 'meeting_id');
    const existing = collection.find((item) => item.meeting_id === id);
    const localMeeting = withAudit({ ...draft, meeting_id: id }, existing);

    const savedMeeting = isClientsApiEnabled()
      ? mergeRemoteRecord(localMeeting, await saveSheetMeeting(localMeeting))
      : localMeeting;

    const nextMeetings = existing
      ? collection.map((item) => (item.meeting_id === id ? savedMeeting : item))
      : [savedMeeting, ...collection];

    return this.save({ ...data, meetings: nextMeetings });
  },

  async upsertPartner(data, draft) {
    const collection = data.partners || [];
    const id = draft.partner_id || nextId('PARTNER', collection, 'partner_id');
    const existing = collection.find((item) => item.partner_id === id);
    const localPartner = withAudit({ ...draft, partner_id: id }, existing);

    const savedPartner = isClientsApiEnabled()
      ? await saveSheetPartner(localPartner)
      : localPartner;

    const nextPartners = existing
      ? collection.map((item) => (item.partner_id === id ? savedPartner : item))
      : [savedPartner, ...collection];

    return this.save({ ...data, partners: nextPartners });
  },

  async upsertNetworkMeeting(data, draft) {
    const collection = data.networkMeetings || [];
    const id = draft.network_meeting_id || nextId('SCHUZKA-SITE', collection, 'network_meeting_id');
    const existing = collection.find((item) => item.network_meeting_id === id);
    const localMeeting = withAudit({ ...draft, network_meeting_id: id }, existing);

    const savedMeeting = isClientsApiEnabled()
      ? await saveSheetNetworkMeeting(localMeeting)
      : localMeeting;

    const nextMeetings = existing
      ? collection.map((item) => (item.network_meeting_id === id ? savedMeeting : item))
      : [savedMeeting, ...collection];

    return this.save({ ...data, networkMeetings: nextMeetings });
  },
  async deletePerformance(data, id) {
    if (isClientsApiEnabled()) await deleteSheetRecord('deletePerformance', id);
    const nextPerformances = (data.performances || []).filter((item) => item.vykon_id !== id);
    return this.save({ ...data, performances: nextPerformances });
  },

  async deleteMeeting(data, id) {
    if (isClientsApiEnabled()) await deleteSheetRecord('deleteMeeting', id);
    const nextMeetings = (data.meetings || []).filter((item) => item.meeting_id !== id);
    return this.save({ ...data, meetings: nextMeetings });
  },

  async ensureClientFolder(data, client) {
    if (!isClientsApiEnabled()) throw new Error('Google Sheet API není nastavené.');
    const result = await postClientAction({ action: 'ensureClientFolder', klient_id: client.klient_id });
    const savedClient = sheetClientToApp(result.client);
    const nextClients = (data.clients || []).map((item) => (item.klient_id === savedClient.klient_id ? savedClient : item));
    return this.save({ ...data, clients: nextClients });
  }
};












