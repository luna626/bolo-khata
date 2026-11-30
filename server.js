// Bolo Khata – tiny zero-dependency Node server.
// Serves the web app and an optional Gemini-powered /api/parse endpoint.
// Works without any API key (falls back to the built-in offline parser).
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const parser = require('./public/parser.js');

const PORT = parseInt(process.env.PORT || '3000', 10);
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || '').trim();
const GEMINI_MODEL = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
const PUBLIC_DIR = path.join(__dirname, 'public');
const aiEnabled = GEMINI_API_KEY.length > 0 && !/^your|placeholder|xxx/i.test(GEMINI_API_KEY);

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.json': 'application/json; charset=utf-8', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json'
};

function sendJson(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', c => { data += c; if (data.length > 1e5) { reject(new Error('too large')); req.destroy(); } });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

const SYSTEM_PROMPT = `You convert a kirana shopkeeper's spoken command (Hindi, Hinglish, English, or Devanagari script, possibly with speech-recognition mistakes) into JSON for a credit ledger (udhaar khata).
Return ONLY JSON: {"intent": "credit"|"payment"|"balance"|"summary"|"undo"|"history"|"remind"|"top_due"|"unclear", "customer": string, "amount": number|null, "items": string[], "confidence": number}
Rules:
- credit = goods given on credit / udhaar / likho. payment = customer paid money (diye, jama, mile, paid).
- balance = asking how much a customer owes (kitna baaki). summary = today's totals (aaj ka hisaab). undo = remove last entry (pichhla hatao).
- history = show/read a customer's past entries or settle "kab liya tha" (hisaab dikhao, history). remind = send WhatsApp payment reminder (yaad dilao, remind). top_due = who owes the most (sabse zyada baaki kiska hai).
- customer: the customer's name in Latin script, matched to the known customer list when it sounds similar (accents, missing 'h', nicknames like "bhaiya" removed). Empty string if none.
- amount: rupee amount only, not quantities like "do kilo". Convert Hindi/English number words ("ek sau assi" = 180, "one eighty" = 180).
- items: short item phrases if mentioned, e.g. ["2 kilo chawal", "1 tel"].
- confidence: 0 to 1, lower when the sentence is unclear or noisy.`;

async function geminiParse(text, customers) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
  const body = {
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents: [{ role: 'user', parts: [{ text: `Known customers: ${customers.join(', ') || '(none)'}\nShopkeeper said: "${text}"` }] }],
    generationConfig: { responseMimeType: 'application/json', temperature: 0 }
  };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 7000);
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal });
    if (!r.ok) throw new Error('Gemini HTTP ' + r.status);
    const j = await r.json();
    const raw = j?.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '';
    const out = JSON.parse(raw.replace(/^```json|```$/g, '').trim());
    const intents = ['credit', 'payment', 'balance', 'summary', 'undo', 'history', 'remind', 'top_due', 'unclear'];
    return {
      intent: intents.includes(out.intent) ? out.intent : 'unclear',
      customer: typeof out.customer === 'string' ? out.customer : '',
      amount: typeof out.amount === 'number' && isFinite(out.amount) && out.amount > 0 ? out.amount : null,
      items: Array.isArray(out.items) ? out.items.map(String).slice(0, 10) : [],
      confidence: typeof out.confidence === 'number' ? Math.max(0, Math.min(1, out.confidence)) : 0.7
    };
  } finally { clearTimeout(timer); }
}

async function handleParse(req, res) {
  let payload;
  try { payload = JSON.parse(await readBody(req) || '{}'); } catch { return sendJson(res, 400, { error: 'bad json' }); }
  const text = String(payload.text || '').slice(0, 500);
  const customers = Array.isArray(payload.customers) ? payload.customers.map(String).slice(0, 500) : [];
  if (!text.trim()) return sendJson(res, 400, { error: 'empty text' });

  if (aiEnabled) {
    try {
      const result = await geminiParse(text, customers);
      return sendJson(res, 200, { ...result, source: 'gemini' });
    } catch (e) {
      console.warn('[parse] Gemini failed, using offline parser:', e.message);
    }
  }
  const local = parser.parse(text);
  return sendJson(res, 200, { ...local, source: 'offline' });
}

function serveStatic(req, res) {
  let urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  if (urlPath === '/') urlPath = '/index.html';
  const filePath = path.normalize(path.join(PUBLIC_DIR, urlPath));
  if (!filePath.startsWith(PUBLIC_DIR)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/api/health') return sendJson(res, 200, { ok: true });
  if (req.method === 'GET' && req.url === '/api/config') {
    return sendJson(res, 200, { ai: aiEnabled, model: aiEnabled ? GEMINI_MODEL : null, aiStatus: aiEnabled ? 'Gemini connected' : 'key not set – using offline parser' });
  }
  if (req.method === 'POST' && req.url === '/api/parse') return handleParse(req, res).catch(e => sendJson(res, 500, { error: e.message }));
  if (req.method === 'GET') return serveStatic(req, res);
  res.writeHead(405); res.end();
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Bolo Khata running on http://localhost:${PORT}`);
  console.log(aiEnabled ? `AI parsing: Gemini (${GEMINI_MODEL})` : 'AI parsing: GEMINI_API_KEY not set – using offline Hindi/Hinglish parser');
});
