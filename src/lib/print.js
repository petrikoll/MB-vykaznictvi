import sfLogoImage from '../assets/eu-spolufinancovano-logo.png';

const escapeHtml = (value) => String(value || '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');

const openPrintWindow = (title, body, extraStyles = '') => {
  const win = window.open('', '_blank', 'width=900,height=700');
  if (!win) return;
  win.document.write(`
    <!doctype html>
    <html lang="cs">
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(title)}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 32px; color: #111827; }
          h1 { font-size: 22px; margin: 0 0 8px; }
          h2 { font-size: 16px; margin: 22px 0 8px; }
          table { border-collapse: collapse; width: 100%; margin-top: 14px; }
          th, td { border: 1px solid #d1d5db; padding: 9px; text-align: left; vertical-align: top; }
          .muted { color: #6b7280; font-size: 13px; }
          .box { border: 1px solid #d1d5db; padding: 12px; margin: 12px 0; }
          ${extraStyles}
        </style>
      </head>
      <body>${body}</body>
    </html>
  `);
  win.document.close();
  win.focus();
  win.print();
};

export const printMeetingRecord = (meeting, client) => {
  openPrintWindow('Zápis ze setkání', `
    <h1>Zápis z případového / multioborového setkání</h1>
    <div class="muted">Podpora sociální práce v Moravském Berouně II.</div>
    <div class="box">
      <strong>Klient / případ:</strong> ${escapeHtml(client?.klient_id)} ${escapeHtml(client?.firstName)} ${escapeHtml(client?.lastName)}<br />
      <strong>Datum:</strong> ${escapeHtml(meeting.date)} &nbsp; <strong>Čas:</strong> ${escapeHtml(meeting.timeFrom)}-${escapeHtml(meeting.timeTo)}<br />
      <strong>Místo:</strong> ${escapeHtml(meeting.place)}<br />
      <strong>Typ setkání:</strong> ${escapeHtml(meeting.meetingType)}
    </div>
    <h2>Účastníci</h2>
    <p>${escapeHtml(meeting.participantNames)}</p>
    <p><strong>Instituce:</strong> ${escapeHtml(meeting.participantInstitutions)}</p>
    <h2>Cíl setkání</h2><p>${escapeHtml(meeting.goal)}</p>
    <h2>Průběh setkání</h2><p>${escapeHtml(meeting.course)}</p>
    <h2>Závěry</h2><p>${escapeHtml(meeting.conclusions)}</p>
    <h2>Dohody a odpovědnosti</h2><p>${escapeHtml(meeting.agreements)}</p>
    <h2>Další postup</h2><p>${escapeHtml(meeting.nextSteps)}</p>
  `);
};

export const printAttendanceSheet = (meeting, client) => {
  const names = String(meeting.participantNames || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  const rows = (names.length ? names : ['', '', '', '', ''])
    .map((name) => `<tr><td>${escapeHtml(name)}</td><td></td><td style="height:32px"></td></tr>`)
    .join('');

  openPrintWindow('Prezenční listina', `
    <h1>Prezenční listina</h1>
    <div class="muted">Podpora sociální práce v Moravském Berouně II.</div>
    <div class="box">
      <strong>Datum setkání:</strong> ${escapeHtml(meeting.date)}<br />
      <strong>Místo setkání:</strong> ${escapeHtml(meeting.place)}<br />
      <strong>Klient / případ:</strong> ${escapeHtml(client?.klient_id)} ${escapeHtml(client?.firstName)} ${escapeHtml(client?.lastName)}
    </div>
    <table>
      <thead><tr><th>Účastník</th><th>Instituce</th><th>Podpis</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `);
};

const splitAttendanceName = (value) => {
  const tokens = String(value || '').trim().split(/\s+/).filter(Boolean);
  const titleRegex = /^(Mgr\.?|Ing\.?|Bc\.?|JUDr\.?|MUDr\.?|PhDr\.?|doc\.?|prof\.?|DiS\.?)$/i;
  const hasTitle = tokens.length > 0 && titleRegex.test(tokens[0]);
  return {
    firstName: tokens.length > 0 ? (hasTitle ? (tokens[1] || '') : tokens[0]) : '',
    lastName: tokens.length > 0 ? tokens.slice(hasTitle ? 2 : 1).join(' ') : ''
  };
};

export const printNetworkAttendanceSheet = (meeting, partners = []) => {
  const sourceRows = partners.length ? partners : [
    { name: '', contactPerson: '', role: '' },
    { name: '', contactPerson: '', role: '' },
    { name: '', contactPerson: '', role: '' },
    { name: '', contactPerson: '', role: '' },
    { name: '', contactPerson: '', role: '' }
  ];

  const rows = sourceRows.map((partner, index) => {
    const person = splitAttendanceName(partner.contactPerson);
    return `
      <tr>
        <td>${index + 1}</td>
        <td>${escapeHtml(person.firstName)}</td>
        <td>${escapeHtml(person.lastName)}</td>
        <td>${escapeHtml(partner.name)}</td>
        <td>${escapeHtml(partner.role)}</td>
        <td class="signature-cell"></td>
      </tr>
    `;
  }).join('');

  openPrintWindow('KA02 - Prezenční listina aktérů sítě', `
    <div class="attendance-document">
      <header class="attendance-header">
        <div>
          <h1>KA02 - Prezenční listina aktérů sítě</h1>
          <p>Datum vytvoření: ${escapeHtml(new Date().toISOString().slice(0, 10))}</p>
          <p>Schůzka dne: ${escapeHtml(meeting.date || '........................................')} &nbsp;&nbsp; Od: ${escapeHtml(meeting.timeFrom || '....................')} &nbsp;&nbsp; Do: ${escapeHtml(meeting.timeTo || '....................')}</p>
        </div>
        <img src="${sfLogoImage}" alt="Spolufinancováno" />
      </header>
      <table class="attendance-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Jméno</th>
            <th>Příjmení</th>
            <th>Organizace</th>
            <th>Funkce v organizaci</th>
            <th>Podpis</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `, `
    @page { size: A4 portrait; margin: 8mm; }
    body { margin: 0; background: #ffffff; color: #0f172a; font-family: Arial, sans-serif; }
    .attendance-document { padding: 28px; background: #ffffff; }
    .attendance-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 12px; }
    .attendance-header h1 { margin: 0 0 8px 0; font-size: 34px; line-height: 1.2; color: #0f172a; }
    .attendance-header p { margin: 0 0 6px 0; font-size: 18px; color: #0f172a; }
    .attendance-header img { width: 420px; height: auto; max-width: 42%; }
    .attendance-table { width: 100%; border-collapse: collapse; font-size: 16px; margin-top: 0; }
    .attendance-table th,
    .attendance-table td { border: 1px solid #cbd5e1; padding: 6px; text-align: left; vertical-align: middle; }
    .attendance-table th { background: #f8fafc; font-weight: 700; text-align: center; }
    .attendance-table td:first-child { text-align: center; width: 34px; }
    .signature-cell { height: 30px; }
  `);
};

