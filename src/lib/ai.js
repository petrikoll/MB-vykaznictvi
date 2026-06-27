const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || '';
const GEMINI_MODEL = import.meta.env.VITE_GEMINI_MODEL || 'gemini-2.0-flash';

const extractGeminiText = (payload) => {
  const parts = payload?.candidates?.[0]?.content?.parts || [];
  return parts.map((part) => part.text || '').join('').trim();
};

export const generateAiDocument = async ({ system, draft }) => {
  if (!GEMINI_API_KEY) {
    throw new Error('AI klíč není nastavený v .env.');
  }

  const response = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(GEMINI_MODEL) + ':generateContent?key=' + encodeURIComponent(GEMINI_API_KEY),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: [
                  system,
                  '',
                  'Vstupní podklady:',
                  draft
                ].join('\n')
              }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.25,
          topP: 0.9,
          maxOutputTokens: 1800
        }
      })
    }
  );

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error('AI generování selhalo: ' + response.status + (detail ? ' ' + detail.slice(0, 180) : ''));
  }

  const payload = await response.json();
  const text = extractGeminiText(payload);
  if (!text) throw new Error('AI nevrátila žádný text.');
  return text;
};
