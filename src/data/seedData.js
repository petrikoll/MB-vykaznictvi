export const codebooks = {
  workers: ['test-user', 'Jana Nováková', 'Petr Svoboda'],
  recordStatuses: ['Platný', 'Rozpracovaný', 'Stornovaný'],
  performanceTypes: [
    'depistáž',
    'sociální šetření / mapování situace',
    'základní sociální poradenství',
    'terénní sociální práce',
    'doprovod klienta',
    'jednání s institucí ve prospěch klienta',
    'krizová intervence',
    'telefonický / online kontakt',
    'administrativa ve prospěch klienta',
    'vyhodnocení spolupráce / ukončení podpory'
  ],
  supportAreas: ['bydlení', 'dluhy / finance', 'dávky a sociální zabezpečení', 'zaměstnání / pracovní kompetence', 'rodina / rodičovské kompetence', 'zdravotní péče', 'vzdělání', 'bezpečí', 'instituce / úřady', 'jiné'],
  caseManagementSupportTypes: [
    'case management - individuální práce s klientem',
    'koordinace podpory klienta',
    'případové setkání',
    'multioborové setkání',
    'jednání s aktéry ve prospěch klienta',
    'vyhodnocení podpory klienta'
  ],
  actorTypes: [
    'obec / město',
    'sociální služba',
    'Úřad práce',
    'ČSSZ / ÚSSZ',
    'škola / školské zařízení',
    'OSPOD',
    'zdravotnické zařízení',
    'nezisková organizace',
    'policie / městská policie',
    'zaměstnavatel',
    'církev / farnost',
    'jiné'
    ],
  clientGenders: ['muž', 'žena'],
  clientStatuses: ['Aktivní', 'Ukončený', 'Rozpracovaný', 'Stornovaný'],
  labourMarketStatuses: [
    'zaměstnanci',
    'osoby samostatně výdělečně činné',
    'osoby na mateřské dovolené (před MD OSVČ)',
    'osoby na mateřské dovolené (před MD zaměstnanci)',
    'krátkodobě nezaměstnaní – registrovaní na ÚP ČR (<12 měsíců)',
    'dlouhodobě nezaměstnaní – registrovaní na ÚP ČR (≥12 měsíců)',
    'žáci / studenti / učni (denní studium)',
    'osoby ve starobním důchodu, neregistrované',
    'osoby v invalidním důchodu, neregistrované',
    'osoby na rodičovské dovolené',
    'ostatní neaktivní osoby'
  ],
  educationLevels: [
    'bez vzdělání (nedokončené základní vzdělání) – ISCED 0',
    'základní vč. nedokončeného – ISCED 1–2',
    'středoškolské vč. vyučení/maturity/pomaturitního studia – ISCED 3–4',
    'vyšší odborné / Bc. / Mgr. / Ph.D. – ISCED 5–8',
    'vzdělání jinde neuvedené'
  ],
  disadvantageTypes: [
    'osoby se zdravotním postižením',
    'národnostní menšiny',
    'státní příslušníci třetích zemí',
    'účastníci zahraniční ochrany',
    'osoby bez domova / osoby vyloučené z bydlení',
    'osoby s jiným znevýhodněním',
    'osoby po výkonu trestu',
    'osoby ohrožené závislostí'
  ]
};

export const seedData = {
  clients: [
    {
      klient_id: 'KLIENT-0001',
      firstName: 'Marie',
      lastName: 'Dvořáková',
      birthDate: '1982-03-14',
      gender: 'žena',
      address: 'Moravský Beroun, Gen. Svobody 21',
      municipality: 'Moravský Beroun',
      phone: '+420 777 111 222',
      email: 'marie.dv@example.cz',
      labourMarketStatus: 'evidence ÚP',
      education: 'střední odborné bez maturity',
      disadvantageType: 'dlouhodobá nezaměstnanost, dluhy',
      entryDate: '2026-04-03',
      exitDate: '',
      status: 'Aktivní',
      note: 'Potřebuje stabilizovat bydlení a řešit splátkový kalendář.',
      created_at: '2026-04-03T09:00:00.000Z',
      created_by: 'test-user',
      updated_at: '2026-04-03T09:00:00.000Z',
      updated_by: 'test-user'
    },
    {
      klient_id: 'KLIENT-0002',
      firstName: 'Radek',
      lastName: 'Malý',
      birthDate: '1976-10-02',
      gender: 'muž',
      address: 'Ondrášov 8',
      municipality: 'Ondrášov',
      phone: '+420 777 333 444',
      email: '',
      labourMarketStatus: 'pracuje nepravidelně',
      education: 'základní',
      disadvantageType: 'nestabilní bydlení, nízká kvalifikace',
      entryDate: '2026-04-12',
      exitDate: '',
      status: 'Aktivní',
      note: 'Vhodný pro case management kvůli zapojení více institucí.',
      created_at: '2026-04-12T10:00:00.000Z',
      created_by: 'test-user',
      updated_at: '2026-04-12T10:00:00.000Z',
      updated_by: 'test-user'
    }
  ],
  individualPlans: [],
  performances: [
    {
      vykon_id: 'VYKON-0001',
      klient_id: 'KLIENT-0001',
      date: '2026-05-04',
      timeFrom: '09:00',
      timeTo: '10:30',
      hours: 1.5,
      worker: 'Jana Nováková',
      type: 'dluhové poradenství',
      supportArea: 'Dluhy',
      place: 'kancelář Moravský Beroun',
      description: 'Mapování závazků a domluva na shromáždění podkladů.',
      result: 'Klientka přinese exekuční výpisy a smlouvy.',
      nextStep: 'Připravit přehled závazků.',
      status: 'Platný',
      outreach: {},
      created_at: '2026-05-04T10:30:00.000Z',
      created_by: 'test-user',
      updated_at: '2026-05-04T10:30:00.000Z',
      updated_by: 'test-user'
    }
  ],
  caseManagement: [
    {
      case_management_id: 'CASE-0001',
      klient_id: 'KLIENT-0002',
      startDate: '2026-05-10',
      endDate: '',
      status: 'Aktivní',
      reason: 'Nutná koordinace bydlení, zaměstnání a sociálních dávek.',
      clientConsent: 'Ano',
      institutions: 'Město Moravský Beroun, Úřad práce, sociální služba',
      institutionCount: 3,
      goal: 'Stabilizovat bydlení a připravit realistický pracovní plán.',
      supportPlan: 'Pravidelný kontakt, jednání s institucemi, průběžné vyhodnocení.',
      agreedSteps: 'Domluvit případové setkání a ověřit možnosti dávkové podpory.',
      evaluation: '',
      leadWorker: 'Petr Svoboda',
      created_at: '2026-05-10T08:00:00.000Z',
      created_by: 'test-user',
      updated_at: '2026-05-10T08:00:00.000Z',
      updated_by: 'test-user'
    }
  ],
  meetings: [],
  partners: [
    {
      partner_id: 'PARTNER-0001',
      name: 'Město Moravský Beroun',
      actorType: 'obec / město',
      networkOrigin: 'stávající',
      area: 'samospráva, sociální práce',
      ico: '',
      contactPerson: 'sociální pracovník města',
      role: 'kontakt pro síš a případová setkání',
      phone: '',
      email: '',
      web: 'https://www.morberoun.cz',
      inNetwork: 'Ano',
      attendsMeetings: 'Ano',
      note: 'Klíčový lokální partner projektu.',
      created_at: '2026-04-01T08:00:00.000Z',
      created_by: 'test-user',
      updated_at: '2026-04-01T08:00:00.000Z',
      updated_by: 'test-user'
    }
  ],
  documents: []
};




