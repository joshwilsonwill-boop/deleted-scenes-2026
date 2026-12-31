// Gemini rival editor. Key from env only, judges never enter a key.
// Model verified Dec 31 2026: gemini-3.8-flash stable, free tier. Override with GEMINI_MODEL.
import { createRequire } from 'node:module'
const clips = createRequire(import.meta.url)('../data/clips.json').clips
const hits = new Map(); // shortcut: in-memory rate limit, upgrade to KV if traffic matters
export default async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const ip = req.headers['x-forwarded-for'] || 'local';
  const now = Date.now(), recent = (hits.get(ip) || []).filter(t => now - t < 60000);
  if (recent.length >= 5) return res.status(429).json({ label: 'Rate limited. Saved cut still loads.', error: 'too many recuts, wait a minute' });
  hits.set(ip, [...recent, now]);
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({ label: 'Fallback, no Gemini key on server. No AI answer faked.', error: 'GEMINI_API_KEY not set' });
  const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
  const prompt = 'You are a rival video editor. From these archive clips, choose a 60 second cut. Return JSON only: {"keep":[clip ids],"cut":[clip ids],"reasons":{"clip id":"one sentence"}}. Use only ids given, invent nothing. Clips: ' + JSON.stringify(clips.map(c => ({ id: c.id, title: c.title, status: c.status, highlight: c.highlight, outcome: c.outcome, gap: c.gap })));
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json' } })
    });
    if (!r.ok) return res.status(502).json({ label: 'Gemini call failed. No AI answer faked.', error: 'upstream ' + r.status });
    const j = await r.json();
    const text = j.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const out = JSON.parse(text);
    const ids = new Set(clips.map(c => c.id));
    for (const id of [...(out.keep || []), ...(out.cut || [])]) if (!ids.has(id)) return res.status(502).json({ label: 'Gemini invented a clip id, rejected.', error: id });
    return res.status(200).json({ label: `Live Gemini output, model ${model}, ${new Date().toISOString()}`, model, date: new Date().toISOString(), ...out });
  } catch (e) { return res.status(502).json({ label: 'Gemini call failed. No AI answer faked.', error: String(e.message || e) }); }
};
