// api/chat.js - KEY INAKAA HAPA SERVER TU, HAIONEKANI KWENYE BROWSER
const rateLimit = new Map();

export default async function handler(req, res) {
  // Ruhusu POST tu
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // --- RATE LIMIT: IP moja mara 20 kwa dakika ---
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const windowStart = now - 60 * 1000;
  const requests = (rateLimit.get(ip) || []).filter(t => t > windowStart);
  if (requests.length >= 20) {
    return res.status(429).json({ error: 'Pole, umetuma sana. Subiri dakika 1.' });
  }
  requests.push(now);
  rateLimit.set(ip, requests);

  const { history } = req.body;

  if (!history || !Array.isArray(history) || history.length === 0) {
    return res.status(400).json({ error: 'History haipo' });
  }

  // Kikomo cha ujumbe - usitume history kubwa sana
  const limitedHistory = history.slice(-20);

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: limitedHistory })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error('Gemini Error:', data);
      return res.status(response.status).json({ error: data.error?.message || 'Gemini API Error' });
    }

    return res.status(200).json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
}
