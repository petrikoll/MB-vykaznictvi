const normalize = (value) => String(value || '').trim().toLowerCase();
const isCancelled = (status) => normalize(status).startsWith('storn');
const isActiveStatus = (status) => normalize(status).startsWith('aktiv');
const isOutreach = (type) => normalize(type).includes('depist');

const active = (item) => !isCancelled(item.status);

export const clientName = (client) => `${client?.firstName || ''} ${client?.lastName || ''}`.trim();

export const calculateClientSummary = (clientId, data) => {
  const client = (data.clients || []).find((item) => item.klient_id === clientId);
  const performances = (data.performances || []).filter((item) => item.klient_id === clientId && active(item));
  const cases = (data.caseManagement || []).filter((item) => item.klient_id === clientId && !isCancelled(item.status));
  const meetings = (data.meetings || []).filter((item) => item.klient_id === clientId && active(item));
  const performanceHours = performances.reduce((sum, item) => sum + Number(item.hours || 0), 0);
  const meetingHours = meetings.reduce((sum, item) => sum + Number(item.hours || 0), 0);

  return {
    performanceCount: performances.length,
    meetingCount: meetings.length,
    hours: performanceHours + meetingHours,
    outreachCount: performances.filter((item) => isOutreach(item.type)).length,
    inCaseManagement: normalize(client?.caseManagementNeed) === 'ano' || meetings.length > 0 || cases.some((item) => isActiveStatus(item.status))
  };
};

export const getClientSupportByType = (clientId, data) => {
  const grouped = [...(data.performances || []), ...(data.meetings || []).map((item) => ({ ...item, type: item.meetingType || item.type }))]
    .filter((item) => item.klient_id === clientId && active(item))
    .reduce((acc, item) => {
      const key = item.type || 'Neuvedeno';
      if (!acc[key]) acc[key] = { type: key, count: 0, hours: 0 };
      acc[key].count += 1;
      acc[key].hours += Number(item.hours || 0);
      return acc;
    }, {});

  return Object.values(grouped).sort((a, b) => b.hours - a.hours || b.count - a.count);
};

const stripJsonFence = (value) => String(value || '')
  .trim()
  .replace(/^```(?:json)?\s*/i, '')
  .replace(/```$/i, '')
  .trim();

const sanitizeDocumentOutputText = (value) => {
  const text = String(value || '').trim();
  if (!text) return '';
  const plain = stripJsonFence(text);
  if (/^\s*[\[{]/.test(plain) && /(strengthsAndLimits|identifiedBarriers|goalDescription|acceptedPlanText)/.test(plain)) return '';
  return text;
};

const buildPlanDocumentText = (plan) => {
  const goalSummary = (plan.goals || [])
    .map((goal, index) => {
      const lines = [];
      if (goal.goalDescription) lines.push(`Cíl ${index + 1}: ${goal.goalDescription}`);
      if (goal.actionSteps) lines.push(`Akční kroky: ${goal.actionSteps}`);
      if (goal.targetDate) lines.push(`Termín: ${goal.targetDate}`);
      if (goal.goalEvaluation) lines.push(`Vyhodnocení cíle: ${goal.goalEvaluation}`);
      return lines.join('\n');
    })
    .filter(Boolean)
    .join('\n\n');

  const structuredText = [
    'Individu\u00e1ln\u00ed pl\u00e1n',
    plan.strengthsAndLimits ? `Silné stránky a limity:
${plan.strengthsAndLimits}` : '',
    plan.identifiedBarriers ? `Identifikované bariéry / potřeby:
${plan.identifiedBarriers}` : '',
    goalSummary ? `Cíle:
${goalSummary}` : '',
    plan.finalEvaluation ? `Závěrečné vyhodnocení:
${plan.finalEvaluation}` : ''
  ].filter(Boolean).join('\n\n');

  const acceptedText = sanitizeDocumentOutputText(plan.acceptedPlanText);
  return [
    structuredText,
    acceptedText ? `Výstup dokumentu:
${acceptedText}` : ''
  ].filter(Boolean).join('\n\n');
};

export const buildClientTimeline = (clientId, data) => {
  const plans = (data.individualPlans || [])
    .filter((item) => item.klient_id === clientId)
    .map((item) => ({
      id: item.plan_id,
      date: String(item.updated_at || item.created_at || '').slice(0, 10),
      type: 'Individuální plán',
      ka: 'KA1',
      worker: item.updated_by || item.created_by,
      description: item.identifiedBarriers || item.strengthsAndLimits,
      result: item.finalEvaluation,
      status: item.status,
      source: 'individualPlan',
      printable: true,
      acceptedPlanText: item.acceptedPlanText || '',
      documentText: buildPlanDocumentText(item)
    }));

  const performances = (data.performances || [])
    .filter((item) => item.klient_id === clientId)
    .map((item) => ({
      id: item.vykon_id,
      date: item.date,
      type: item.type,
      ka: 'KA1',
      worker: item.worker,
      description: item.description,
      result: item.result,
      hours: item.hours,
      status: item.status,
      source: 'performance',
      printable: true,
      documentText: item.documentText,
      documentUrl: item.documentUrl || ''
    }));

  const cases = (data.caseManagement || [])
    .filter((item) => item.klient_id === clientId)
    .map((item) => ({
      id: item.case_management_id,
      date: item.startDate,
      type: 'Case management',
      ka: 'KA2',
      worker: item.leadWorker,
      description: item.reason,
      result: item.goal,
      status: item.status,
      source: 'case',
      printable: false
    }));

  const meetings = (data.meetings || [])
    .filter((item) => item.klient_id === clientId)
    .map((item) => ({
      id: item.meeting_id,
      date: item.date,
      type: item.meetingType,
      ka: 'KA2',
      worker: item.created_by || 'test-user',
      description: item.course || item.goal,
      result: item.conclusions,
      hours: item.hours,
      status: item.status,
      source: 'meeting',
      printable: true,
      documentText: item.documentText,
      documentUrl: item.documentUrl || ''
    }));

  const documents = (data.documents || [])
    .filter((item) => item.klient_id === clientId)
    .map((item) => ({
      id: item.document_id,
      date: item.date,
      type: item.documentType,
      ka: item.ka || '',
      worker: item.created_by || 'test-user',
      description: item.description,
      result: item.result,
      status: item.status,
      source: 'document',
      printable: true,
      documentText: item.documentText
    }));

  return [...plans, ...performances, ...cases, ...meetings, ...documents]
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
};

const requiredIndicator670102 = [
  ['firstName', 'jméno'],
  ['lastName', 'příjmení'],
  ['address', 'bydliště'],
  ['birthDate', 'datum narození'],
  ['entryDate', 'datum vstupu do projektu']
];

const requiredIndicator600000 = [
  ['firstName', 'jméno'],
  ['lastName', 'příjmení'],
  ['birthDate', 'datum narození'],
  ['address', 'bydliště'],
  ['labourMarketStatus', 'postavení na trhu práce'],
  ['education', 'nejvyšší dosažené vzdělání'],
  ['disadvantageType', 'typ znevýhodnění'],
  ['entryDate', 'datum vstupu do projektu']
];

const missingClientFields = (client, requiredFields) => requiredFields
  .filter(([field]) => !String(client?.[field] || '').trim())
  .map(([, label]) => `chybí ${label}`);

const clientIndicatorRow = (client, hours, missingFields = []) => ({
  klient_id: client.klient_id,
  firstName: client.firstName || '',
  lastName: client.lastName || '',
  hours,
  missingFields
});

const isOneOffGoal = (value) => {
  const normalized = normalize(value);
  return !normalized || normalized === 'one-off' || normalized.includes('jednorázová');
};

const hasGoalText = (goal) => Boolean(String(goal?.goalDescription || '').trim());
const goalKey = (clientId, goalId, index) => `${clientId}::${goalId || `goal-${index + 1}`}`;

const supportRecordClientRow = (client, hours, extra = {}) => ({
  klient_id: client.klient_id,
  firstName: client.firstName || '',
  lastName: client.lastName || '',
  hours,
  ...extra
});

const calculateIpFulfillment = (data, validClients, supportHoursByClient, validPerformances, validMeetings) => {
  const validPlans = (data.individualPlans || []).filter(active);
  const clientMap = new Map(validClients.map((client) => [client.klient_id, client]));
  const planByClient = new Map(validPlans.map((plan) => [plan.klient_id, plan]));
  const goalMap = new Map();
  let goalsTotal = 0;
  let completedGoals = 0;
  let evaluatedGoals = 0;

  validPlans.forEach((plan) => {
    (plan.goals || []).filter(hasGoalText).forEach((goal, index) => {
      const key = goalKey(plan.klient_id, goal.goalId, index);
      goalsTotal += 1;
      if (goal.isCompleted) completedGoals += 1;
      if (goal.goalEvaluation || goal.isCompleted) evaluatedGoals += 1;
      goalMap.set(key, {
        klient_id: plan.klient_id,
        goalId: goal.goalId || `goal-${index + 1}`,
        label: goal.goalDescription,
        linkedCount: 0,
        linkedHours: 0
      });
    });
  });

  const linkedRecords = [...validPerformances, ...validMeetings]
    .filter((record) => record.klient_id && !isOneOffGoal(record.linkedPlanGoalId || record.linkedPlanGoalLabel));

  linkedRecords.forEach((record) => {
    const key = `${record.klient_id}::${record.linkedPlanGoalId || ''}`;
    const goal = goalMap.get(key);
    if (!goal) return;
    goal.linkedCount += 1;
    goal.linkedHours += Number(record.hours || 0);
  });

  const supportAreas = validPerformances.reduce((acc, record) => {
    const area = record.supportArea || 'Neuvedeno';
    if (!acc[area]) acc[area] = { area, count: 0, hours: 0, clients: new Set() };
    acc[area].count += 1;
    acc[area].hours += Number(record.hours || 0);
    if (record.klient_id) acc[area].clients.add(record.klient_id);
    return acc;
  }, {});

  const over40WithoutPlan = [];
  const over40WithoutEvaluation = [];
  const goalsWithoutLinkedRecords = [];
  const goalsWithLinkedRecords = [];

  validClients.forEach((client) => {
    const hours = Number(supportHoursByClient[client.klient_id] || 0);
    if (hours < 40) return;
    const plan = planByClient.get(client.klient_id);
    if (!plan) {
      over40WithoutPlan.push(supportRecordClientRow(client, hours));
      return;
    }
    const planGoals = (plan.goals || []).filter(hasGoalText);
    const hasPlanEvaluation = Boolean(String(plan.finalEvaluation || '').trim()) || planGoals.some((goal) => goal.goalEvaluation || goal.isCompleted);
    if (!hasPlanEvaluation) over40WithoutEvaluation.push(supportRecordClientRow(client, hours));
  });

  goalMap.forEach((goal) => {
    const client = clientMap.get(goal.klient_id) || {};
    const row = supportRecordClientRow(client, Number(supportHoursByClient[goal.klient_id] || 0), {
      goal: goal.label,
      linkedCount: goal.linkedCount,
      linkedHours: goal.linkedHours
    });
    if (goal.linkedCount > 0) goalsWithLinkedRecords.push(row);
    else goalsWithoutLinkedRecords.push(row);
  });

  return {
    clientsWithPlan: planByClient.size,
    plansTotal: validPlans.length,
    goalsTotal,
    completedGoals,
    evaluatedGoals,
    linkedRecordCount: linkedRecords.length,
    linkedHours: linkedRecords.reduce((sum, record) => sum + Number(record.hours || 0), 0),
    over40WithoutPlan,
    over40WithoutEvaluation,
    goalsWithoutLinkedRecords,
    goalsWithLinkedRecords,
    supportAreas: Object.values(supportAreas)
      .map((row) => ({ ...row, clients: row.clients.size }))
      .sort((a, b) => b.hours - a.hours || b.count - a.count)
  };
};
export const calculateDashboard = (data) => {
  const validClients = (data.clients || []).filter((client) => !isCancelled(client.status));
  const validPerformances = (data.performances || []).filter(active);
  const activeClients = validClients.filter((client) => isActiveStatus(client.status));
  const activeCases = (data.caseManagement || []).filter((item) => isActiveStatus(item.status));
  const validCasesForClients = (data.caseManagement || []).filter((item) => ['aktivní', 'ukončený'].includes(normalize(item.status)));
  const validMeetings = (data.meetings || []).filter(active);
  const supportHoursByClient = [...validPerformances, ...validMeetings].reduce((acc, item) => {
    if (!item.klient_id) return acc;
    acc[item.klient_id] = (acc[item.klient_id] || 0) + Number(item.hours || 0);
    return acc;
  }, {});
  const caseClientIds = new Set([
    ...validCasesForClients.map((item) => item.klient_id),
    ...validMeetings.map((item) => item.klient_id),
    ...validClients.filter((client) => normalize(client.caseManagementNeed) === 'ano').map((client) => client.klient_id)
  ].filter(Boolean));
  const missingMonitoring = validClients.filter((client) => missingClientFields(client, requiredIndicator600000).length > 0);
  const ipFulfillment = calculateIpFulfillment(data, validClients, supportHoursByClient, validPerformances, validMeetings);

  const under40Ready = [];
  const under40Missing = [];
  const over40Ready = [];
  const over40Missing = [];

  validClients.forEach((client) => {
    const hours = Number(supportHoursByClient[client.klient_id] || 0);
    if (hours <= 0) return;

    if (hours < 40) {
      const missingFields = missingClientFields(client, requiredIndicator670102);
      if (missingFields.length) under40Missing.push(clientIndicatorRow(client, hours, missingFields));
      else under40Ready.push(clientIndicatorRow(client, hours));
      return;
    }

    const missingFields = missingClientFields(client, requiredIndicator600000);
    if (missingFields.length) over40Missing.push(clientIndicatorRow(client, hours, missingFields));
    else over40Ready.push(clientIndicatorRow(client, hours));
  });

  return {
    clientsTotal: validClients.length,
    activeClients: activeClients.length,
    performanceCount: validPerformances.length,
    performanceHours: validPerformances.reduce((sum, item) => sum + Number(item.hours || 0), 0),
    outreachCount: validPerformances.filter((item) => isOutreach(item.type)).length,
    caseClients: caseClientIds.size,
    activeCaseCount: activeCases.length,
    meetingCount: validMeetings.length,
    meetingGoal: 15,
    partnersInNetwork: (data.partners || []).filter((item) => item.inNetwork === 'Ano' || !('inNetwork' in item)).length,
    missingMonitoring: missingMonitoring.length,
    ipFulfillment,
    indicators: {
      participant600000: {
        code: '600 000',
        target: 29,
        count: over40Ready.length,
        ready: over40Ready,
        missing: over40Missing
      },
      serviceUse670102: {
        code: '670 102',
        target: 100,
        count: under40Ready.length,
        ready: under40Ready,
        missing: under40Missing
      }
    }
  };
};

export const formatHours = (value) => Number(value || 0).toLocaleString('cs-CZ', { maximumFractionDigits: 2 });



