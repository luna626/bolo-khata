/* Bolo Khata – voice-first udhaar ledger. Browser app logic. */
(function () {
  'use strict';
  const P = window.BKParser;
  const $ = s => document.querySelector(s);
  const STORE_KEY = 'bolokhata_v1';
  const LANG_KEY = 'bolokhata_lang';
  const BIG_AMOUNT = 5000;
  const LOW_CONF = 0.7;

  // ---------------- i18n ----------------
  // show = text on screen, speak = text for Hindi TTS voice (Devanagari)
  const T = {
    greet: { hi: ['Namaste! Bolo par tap karein aur boliye (ya Spacebar dabaa kar rakhein).', 'नमस्ते! बोलो पर टैप करें और बोलिए।'], en: 'Hello! Tap Bolo to speak, tap again when done (or hold Spacebar).' },
    listening: { hi: ['Sun raha hoon… bolne ke baad dubara tap karein'], en: 'Listening… tap again when done' },
    thinking: { hi: ['Samajh raha hoon…'], en: 'Understanding…' },
    notHeard: { hi: ['Aawaz saaf nahi aayi, mic ke paas dobara boliye.', 'आवाज़ साफ़ नहीं आई, माइक के पास दोबारा बोलिए।'], en: "I couldn't hear clearly. Please speak again, closer to the mic." },
    confirmCredit: { hi: ['{name}, ₹{amt} udhaar. Naya baaki ₹{bal}. Sahi hai?', '{name}, {amt} रुपये उधार। नया बाकी {bal} रुपये। सही है?'], en: '{name}, ₹{amt} on credit. New balance ₹{bal}. Is that right?' },
    confirmPayment: { hi: ['{name} se ₹{amt} mile. Ab baaki ₹{bal}. Sahi hai?', '{name} से {amt} रुपये मिले। अब बाकी {bal} रुपये। सही है?'], en: 'Received ₹{amt} from {name}. Balance now ₹{bal}. Is that right?' },
    bigPrefix: { hi: ['Dhyan dijiye, ₹{amt} — bada amount hai. ', 'ध्यान दीजिए, {amt} रुपये, बड़ा अमाउंट है। '], en: 'Careful, ₹{amt} is a large amount. ' },
    saved: { hi: ['Likh liya. ✅', 'लिख लिया।'], en: 'Saved. ✅' },
    cancelled: { hi: ['Theek hai, dobara boliye.', 'ठीक है, दोबारा बोलिए।'], en: 'Okay, please say it again.' },
    balance: { hi: ['{name} ka baaki ₹{bal} hai.', '{name} का बाकी {bal} रुपये है।'], en: '{name} owes ₹{bal}.' },
    balanceZero: { hi: ['{name} ka khata saaf hai, kuch baaki nahi.', '{name} का खाता साफ़ है, कुछ बाकी नहीं।'], en: "{name}'s account is clear. Nothing due." },
    summary: { hi: ['Aaj ₹{c} udhaar diya, ₹{p} mile.', 'आज {c} रुपये उधार दिया, {p} रुपये मिले।'], en: 'Today: ₹{c} given on credit, ₹{p} received.' },
    undoAsk: { hi: ['{name} ka ₹{amt} wala entry hata doon?', '{name} का {amt} रुपये वाला एंट्री हटा दूँ?'], en: "Remove {name}'s ₹{amt} entry?" },
    undone: { hi: ['Hata diya.', 'हटा दिया।'], en: 'Removed.' },
    nothingUndo: { hi: ['Hatane ke liye koi entry nahi hai.', 'हटाने के लिए कोई एंट्री नहीं है।'], en: 'There is no entry to remove.' },
    which: { hi: ['{list}?', '{list}?'], en: '{list}?' },
    newCustomer: { hi: ['Naya grahak "{name}" banaun?', 'नया ग्राहक {name} बनाऊँ?'], en: 'Add new customer "{name}"?' },
    askAmount: { hi: ['Kitne rupaye?', 'कितने रुपये?'], en: 'How much?' },
    askName: { hi: ['Kis ke khate mein?', 'किसके खाते में?'], en: 'For which customer?' },
    unclear: { hi: ['Udhaar likhna hai, paise jama karne hain, ya baaki dekhna hai?', 'उधार लिखना है, पैसे जमा करने हैं, या बाकी देखना है?'], en: 'Do you want to add credit, record a payment, or check a balance?' },
    askYesNo: { hi: ['"Haan" ya "nahi" boliye.', 'हाँ या नहीं बोलिए।'], en: 'Please say yes or no.' },
    notFound: { hi: ['"{name}" naam ka koi grahak nahi mila.', '{name} नाम का कोई ग्राहक नहीं मिला।'], en: 'No customer named "{name}".' },
    noSpeech: { hi: ['Is browser mein voice nahi chalta. Chrome use karein, ya ⌨️ se likhein.'], en: 'Voice is not supported in this browser. Use Chrome, or type with ⌨️.' },
    micDenied: { hi: ['Mic ki permission chahiye. Browser mein allow karein.'], en: 'Microphone permission is needed. Please allow it in the browser.' },
    speechNet: { hi: ['Voice ke liye regular Google Chrome mein http://localhost:3000 kholein (ya neeche type karein).'], en: 'Voice requires regular Google Chrome with internet. Open http://localhost:3000 in Chrome, or type below.' },
    offline: { hi: ['Internet nahi hai — offline samajh raha hoon.'], en: 'No internet — using the offline parser.' },
    resetDone: { hi: ['Demo data wapas aa gaya.', 'डेमो डेटा वापस आ गया।'], en: 'Demo data restored.' },
    topDue: { hi: ['Sabse zyada baaki {name} ka hai — ₹{bal}. Kul baaki ₹{total} hai.', 'सबसे ज़्यादा बाकी {name} का है, {bal} रुपये। कुल बाकी {total} रुपये है।'], en: '{name} owes the most — ₹{bal}. Total pending across all customers is ₹{total}.' },
    allClear: { hi: ['Sabhi grahakon ka khata saaf hai, kuch baaki nahi.', 'सभी ग्राहकों का खाता साफ़ है, कुछ बाकी नहीं।'], en: 'All customer accounts are clear. Nothing pending.' },
    remindReady: { hi: ['{name} ke liye ₹{bal} ka WhatsApp reminder taiyaar hai.', '{name} के लिए {bal} रुपये का व्हाट्सऐप रिमाइंडर तैयार है।'], en: 'WhatsApp reminder for {name} (₹{bal}) is ready below.' },
    reminder: { hi: 'Namaste {name} ji, aapka ₹{bal} baaki hai. Suvidha anusaar chuka dijiye. Dhanyavaad 🙏 — Bolo Khata', en: 'Hello {name}, your pending amount is ₹{bal}. Please pay when convenient. Thank you 🙏 — Bolo Khata' },
  };
  const UI = {
    tagline: { hi: 'Bas bolo, hisaab ho gaya', en: 'Just speak. Your accounts are done.' },
    reset: { hi: 'Demo reset', en: 'Reset demo' },
    todayCredit: { hi: 'Aaj udhaar diya', en: 'Credit given today' },
    todayPaid: { hi: 'Aaj paise mile', en: 'Received today' },
    customers: { hi: 'Grahak', en: 'Customers' },
    bolo: { hi: 'Bolo', en: 'Speak' },
    hint: { hi: 'Bolo par tap karein (bolne ke baad dubara tap) · ya Spacebar dabaa kar rakhein', en: 'Tap Bolo to start/stop · or hold Spacebar' },
    send: { hi: 'Bhejo', en: 'Send' },
    remind: { hi: '📲 Yaad dilao (WhatsApp)', en: '📲 Send reminder (WhatsApp)' },
    tryThis: { hi: 'Aise boliye', en: 'Try saying' },
    helpNote: { hi: 'Har paise wali entry pehle bol ke sunayi jaati hai. "Haan" bolne par hi save hoti hai.', en: 'Every money entry is read aloud first and saved only after you say "yes".' },
    credit: { hi: 'UDHAAR', en: 'CREDIT' }, payment: { hi: 'JAMA', en: 'PAYMENT' }, question: { hi: 'SAWAAL', en: 'QUESTION' },
    newBal: { hi: 'Baaki', en: 'Balance' }, yes: { hi: '✓ Haan', en: '✓ Yes' }, no: { hi: '✕ Nahi', en: '✕ No' },
    due: { hi: 'baaki', en: 'due' }, clear: { hi: 'saaf', en: 'clear' }, totalDue: { hi: 'Kul baaki', en: 'Total due' },
    lowConf: { hi: 'Pakka nahi samjha — dhyan se check karein', en: 'Not fully sure — please check' },
    big: { hi: 'Bada amount — dhyan se check karein', en: 'Large amount — please check' },
    entries: { hi: 'entries', en: 'entries' }, noHistory: { hi: 'Abhi koi entry nahi', en: 'No entries yet' },
    aiOn: { hi: '🧠 Gemini AI on', en: '🧠 Gemini AI on' }, aiOff: { hi: '⚙️ Offline parser (key not set)', en: '⚙️ Offline parser (key not set)' },
  };

  let lang = localStorage.getItem(LANG_KEY) || 'hi';
  const fmt = (s, p) => String(s).replace(/\{(\w+)\}/g, (_, k) => (p && p[k] !== undefined ? p[k] : ''));
  const money = n => Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  function ui(key) { return (UI[key] && UI[key][lang]) || key; }
  function msg(key, p) {
    const e = T[key];
    if (lang === 'en') { const s = fmt(e.en, p); return { show: s, speak: s, speakLang: 'en' }; }
    const show = fmt(e.hi[0], p);
    return { show, speak: e.hi[1] ? fmt(e.hi[1], p) : show, speakLang: e.hi[1] ? 'hi' : 'hi-latin' };
  }

  // ---------------- data ----------------
  const uid = () => Math.random().toString(36).slice(2, 10);
  function seed() {
    const day = 864e5, now = Date.now();
    const c = [['Ramesh Kumar'], ['Ramesh Yadav'], ['Sunita'], ['Mohan'], ['Fatima']].map(([name]) => ({ id: uid(), name, createdAt: now - 30 * day }));
    const id = n => c.find(x => x.name === n).id;
    const t = (name, type, amount, items, daysAgo) => ({ id: uid(), customerId: id(name), type, amount, items, ts: now - daysAgo * day - 3600e3 });
    return {
      customers: c,
      txns: [
        t('Ramesh Kumar', 'credit', 500, ['5 kilo atta', '1 tel'], 4), t('Ramesh Kumar', 'payment', 140, [], 1),
        t('Ramesh Yadav', 'credit', 200, ['doodh'], 6), t('Ramesh Yadav', 'payment', 200, [], 2),
        t('Sunita', 'credit', 450, ['2 kilo dal', 'cheeni'], 5), t('Sunita', 'credit', 250, ['sabun', 'chai patti'], 2),
        t('Mohan', 'credit', 120, ['biscuit', 'maggi'], 3),
        t('Fatima', 'credit', 150, ['anda', 'bread'], 3), t('Fatima', 'payment', 100, [], 1),
      ]
    };
  }
  let db;
  try { db = JSON.parse(localStorage.getItem(STORE_KEY)); } catch { db = null; }
  if (!db || !Array.isArray(db.customers)) db = seed();
  const save = () => localStorage.setItem(STORE_KEY, JSON.stringify(db));
  save();

  const liveTxns = () => db.txns.filter(t => !t.deleted);
  const customerById = id => db.customers.find(c => c.id === id);
  function balanceOf(id) {
    return liveTxns().filter(t => t.customerId === id).reduce((s, t) => s + (t.type === 'credit' ? t.amount : -t.amount), 0);
  }
  function todayTotals() {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    let c = 0, p = 0;
    liveTxns().forEach(t => { if (t.ts >= start.getTime()) { if (t.type === 'credit') c += t.amount; else p += t.amount; } });
    return { c, p };
  }

  // ---------------- speech output ----------------
  let voices = [];
  function loadVoices() { voices = window.speechSynthesis ? speechSynthesis.getVoices() : []; }
  if (window.speechSynthesis) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
  function pickVoice(code) {
    return voices.find(v => v.lang === code) || voices.find(v => v.lang && v.lang.toLowerCase().startsWith(code.slice(0, 2).toLowerCase()));
  }
  function speak(m) {
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    let text = m.speak, voice;
    if (m.speakLang === 'hi') {
      voice = pickVoice('hi-IN');
      if (!voice) { text = m.show; voice = pickVoice('en-IN') || pickVoice('en-US'); }
    } else voice = pickVoice('en-IN') || pickVoice('en-GB') || pickVoice('en-US');
    const u = new SpeechSynthesisUtterance(text.replace(/[✅🙏]/g, ''));
    if (voice) { u.voice = voice; u.lang = voice.lang; }
    u.rate = 0.95;
    speechSynthesis.speak(u);
  }

  // ---------------- chat + rendering ----------------
  const chatEl = $('#chat');
  function bubble(text, who, typed) {
    const b = document.createElement('div');
    b.className = 'bubble ' + who + (typed ? ' typed' : '');
    b.textContent = text;
    chatEl.appendChild(b);
    while (chatEl.children.length > 4) chatEl.removeChild(chatEl.firstChild);
  }
  function say(key, p) { const m = msg(key, p); bubble(m.show, 'app'); speak(m); return m; }
  function sayRaw(m) { bubble(m.show, 'app'); speak(m); }

  function render() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = ui(el.dataset.i18n); });
    document.querySelectorAll('.lang button').forEach(b => b.classList.toggle('on', b.dataset.lang === lang));
    const tt = todayTotals();
    $('#todayCredit').textContent = '₹' + money(tt.c);
    $('#todayPaid').textContent = '₹' + money(tt.p);
    const list = $('#custList');
    list.innerHTML = '';
    let total = 0;
    const rows = db.customers.map(c => ({ c, bal: balanceOf(c.id), last: Math.max(0, ...liveTxns().filter(t => t.customerId === c.id).map(t => t.ts)) }))
      .sort((a, b) => b.last - a.last);
    rows.forEach(({ c, bal }) => {
      total += Math.max(0, bal);
      const li = document.createElement('li');
      li.className = 'cust';
      li.dataset.id = c.id;
      const n = liveTxns().filter(t => t.customerId === c.id).length;
      li.innerHTML = `<div class="left"><div class="avatar"></div><div><div class="name"></div><div class="sub">${n} ${ui('entries')}</div></div></div><div class="due ${bal > 0 ? 'red' : 'green'}">${bal > 0 ? '₹' + money(bal) : '✓ ' + ui('clear')}</div>`;
      li.querySelector('.avatar').textContent = c.name.charAt(0).toUpperCase();
      li.querySelector('.name').textContent = c.name;
      li.addEventListener('click', () => openCustomer(c.id));
      list.appendChild(li);
    });
    $('#totalDue').textContent = `${ui('totalDue')}: ₹${money(total)}`;
  }
  function flash(id) {
    const el = document.querySelector(`.cust[data-id="${id}"]`);
    if (el) { el.classList.add('flash'); el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); setTimeout(() => el.classList.remove('flash'), 1600); }
  }

  const cardEl = $('#card');
  function hideCard() { cardEl.classList.add('hidden'); cardEl.innerHTML = ''; }
  function showConfirmCard(d) {
    const name = d.customerId ? customerById(d.customerId).name : d.newName;
    const cur = d.customerId ? balanceOf(d.customerId) : 0;
    const next = d.type === 'credit' ? cur + d.amount : cur - d.amount;
    const big = isBig(d);
    cardEl.innerHTML = `
      <span class="kind ${d.type}">${ui(d.type)}</span>
      <p class="who ${d.lowConf ? 'warn' : ''}"></p>
      ${d.items && d.items.length ? '<p class="items"></p>' : ''}
      <div class="amt ${big || d.lowConf ? 'warn' : ''}">₹${money(d.amount)}</div>
      ${big ? `<p class="warn-note">⚠️ ${ui('big')}</p>` : d.lowConf ? `<p class="warn-note">⚠️ ${ui('lowConf')}</p>` : ''}
      <p class="bal">${ui('newBal')}: ₹${money(cur)} → <b>₹${money(next)}</b></p>
      <div class="actions"><button class="btn no" data-act="no">${ui('no')}</button><button class="btn yes" data-act="yes">${ui('yes')}</button></div>`;
    cardEl.querySelector('.who').textContent = name;
    const it = cardEl.querySelector('.items'); if (it) it.textContent = d.items.join(', ');
    cardEl.classList.remove('hidden');
    cardEl.querySelector('[data-act=yes]').onclick = () => handleText(lang === 'en' ? 'yes' : 'haan', true, true);
    cardEl.querySelector('[data-act=no]').onclick = () => handleText(lang === 'en' ? 'no' : 'nahi', true, true);
    return { name, cur, next };
  }
  function showAskCard(text, buttons) {
    cardEl.innerHTML = `<span class="kind ask">${ui('question')}</span><p class="who"></p><div class="choices"></div>`;
    cardEl.querySelector('.who').textContent = text;
    const box = cardEl.querySelector('.choices');
    buttons.forEach(b => {
      const el = document.createElement('button');
      el.className = 'btn ' + (b.cls || 'choice');
      el.textContent = b.label;
      el.onclick = b.onClick;
      box.appendChild(el);
    });
    cardEl.classList.remove('hidden');
  }

  // ---------------- conversation state ----------------
  let pending = null;

  function isBig(d) {
    if (d.amount >= BIG_AMOUNT) return true;
    if (!d.customerId) return false;
    const past = liveTxns().filter(t => t.customerId === d.customerId && t.type === d.type).map(t => t.amount);
    if (past.length < 3) return false;
    const avg = past.reduce((a, b) => a + b, 0) / past.length;
    return d.amount > avg * 10;
  }

  function askConfirm(d) {
    pending = { type: 'confirm', draft: d };
    const { name, next } = showConfirmCard(d);
    const p = { name, amt: money(d.amount), bal: money(Math.abs(next)) };
    const main = msg(d.type === 'credit' ? 'confirmCredit' : 'confirmPayment', p);
    if (isBig(d)) {
      const pre = msg('bigPrefix', p);
      sayRaw({ show: pre.show + main.show, speak: pre.speak + main.speak, speakLang: main.speakLang });
    } else sayRaw(main);
  }

  function askChoose(candidates, draft, purpose) {
    pending = { type: 'choose', candidates, draft, purpose };
    const list = candidates.map(c => c.name).join(lang === 'en' ? ' or ' : ' ya ');
    const listHi = candidates.map(c => c.name).join(' या ');
    const m = lang === 'en' ? { show: list + '?', speak: list + '?', speakLang: 'en' } : { show: list + '?', speak: listHi + '?', speakLang: 'hi' };
    showAskCard(m.show, candidates.map(c => ({ label: c.name, onClick: () => choose(c) })).concat([{ label: ui('no'), cls: 'no', onClick: () => cancel() }]));
    sayRaw(m);
  }
  function dispatchCustomer(purpose, c, draft) {
    if (purpose === 'balance') return answerBalance(c);
    if (purpose === 'history') return answerHistory(c);
    if (purpose === 'remind') return answerRemind(c);
    draft.customerId = c.id;
    return continueDraft(draft);
  }
  function choose(c) {
    const pd = pending; pending = null;
    dispatchCustomer(pd.purpose, c, pd.draft);
  }
  function askNewCustomer(name, draft) {
    pending = { type: 'newCustomer', name, draft };
    const m = msg('newCustomer', { name });
    showAskCard(m.show, [{ label: ui('yes'), cls: 'yes', onClick: () => handleText('haan', true, true) }, { label: ui('no'), cls: 'no', onClick: () => handleText('nahi', true, true) }]);
    sayRaw(m);
  }
  function askAmount(draft) { pending = { type: 'amount', draft }; const m = msg('askAmount'); showAskCard(m.show, [{ label: ui('no'), cls: 'no', onClick: () => cancel() }]); sayRaw(m); }
  function askName(draft, purpose) {
    pending = { type: 'name', draft, purpose };
    const m = msg('askName');
    showAskCard(m.show, db.customers.slice(0, 6).map(c => ({ label: c.name, onClick: () => { pending = null; dispatchCustomer(purpose, c, draft); } })));
    sayRaw(m);
  }
  function cancel() { pending = null; hideCard(); say('cancelled'); }

  function answerBalance(c) {
    hideCard();
    const bal = balanceOf(c.id);
    if (bal <= 0) say('balanceZero', { name: c.name }); else say('balance', { name: c.name, bal: money(bal) });
    flash(c.id);
  }

  function answerHistory(c) {
    hideCard();
    const bal = balanceOf(c.id);
    const txns = liveTxns().filter(t => t.customerId === c.id).sort((a, b) => b.ts - a.ts);
    const recent = txns.slice(0, 2).map(t => {
      const days = Math.max(0, Math.floor((Date.now() - t.ts) / 864e5));
      const when = days === 0 ? (lang === 'en' ? 'today' : 'aaj') : (lang === 'en' ? `${days}d ago` : `${days} din pehle`);
      const kind = t.type === 'credit' ? (lang === 'en' ? 'credit' : 'udhaar') : (lang === 'en' ? 'paid' : 'jama');
      const items = t.items && t.items.length ? ` (${t.items.join(', ')})` : '';
      return `${when} ₹${money(t.amount)} ${kind}${items}`;
    });
    const text = recent.length
      ? (lang === 'en' ? `${c.name}'s balance is ₹${money(bal)}. Recent: ${recent.join('; ')}.` : `${c.name} ka baaki ₹${money(bal)} hai. Pichhli entries: ${recent.join('; ')}.`)
      : (lang === 'en' ? `${c.name} has no entries yet.` : `${c.name} ki abhi koi entry nahi hai.`);
    sayRaw({ show: text, speak: text, speakLang: lang === 'en' ? 'en' : 'hi-latin' });
    openCustomer(c.id);
  }

  function answerRemind(c) {
    const bal = balanceOf(c.id);
    if (bal <= 0) { hideCard(); return say('balanceZero', { name: c.name }); }
    const body = fmt(T.reminder[lang], { name: c.name, bal: money(bal) });
    const href = 'https://wa.me/?text=' + encodeURIComponent(body);
    cardEl.innerHTML = `<span class="kind ask">📲 WhatsApp</span><p class="who"></p><p class="items"></p><div class="actions"><a class="btn wa" style="margin-top:0" target="_blank" rel="noopener"></a><button class="btn no" style="flex:0 0 auto;padding:14px 18px" data-act="close">✕</button></div>`;
    cardEl.querySelector('.who').textContent = `${c.name} · ₹${money(bal)}`;
    cardEl.querySelector('.items').textContent = body;
    const link = cardEl.querySelector('a.wa');
    link.href = href;
    link.textContent = ui('remind');
    cardEl.querySelector('[data-act=close]').onclick = () => hideCard();
    cardEl.classList.remove('hidden');
    say('remindReady', { name: c.name, bal: money(bal) });
    flash(c.id);
  }

  function answerTopDue() {
    hideCard();
    const ranked = db.customers.map(c => ({ c, bal: balanceOf(c.id) })).filter(x => x.bal > 0).sort((a, b) => b.bal - a.bal);
    if (!ranked.length) return say('allClear');
    const top = ranked[0];
    const total = ranked.reduce((s, x) => s + x.bal, 0);
    say('topDue', { name: top.c.name, bal: money(top.bal), total: money(total) });
    flash(top.c.id);
  }

  function resolveCustomer(spoken, raw) {
    const target = spoken || raw;
    const m = P.matchCustomer(target, db.customers);
    if (m.status === 'none' && spoken && raw && spoken !== raw) {
      const m2 = P.matchCustomer(raw, db.customers);
      if (m2.status !== 'none') return m2;
    }
    return m;
  }

  // draft: {type, amount, items, spoken, raw, customerId?, newName?, lowConf}
  function continueDraft(d) {
    if (!d.customerId && !d.newName) {
      const m = resolveCustomer(d.spoken, d.raw);
      if (m.status === 'one') d.customerId = m.customer.id;
      else if (m.status === 'many') return askChoose(m.candidates, d, 'entry');
      else if (d.spoken) return askNewCustomer(d.spoken, d);
      else return askName(d, 'entry');
    }
    if (!d.amount) return askAmount(d);
    askConfirm(d);
  }

  function commit(d) {
    let cid = d.customerId;
    if (!cid) { const c = { id: uid(), name: d.newName, createdAt: Date.now() }; db.customers.push(c); cid = c.id; }
    db.txns.push({ id: uid(), customerId: cid, type: d.type, amount: d.amount, items: d.items || [], ts: Date.now() });
    save(); pending = null; hideCard(); render(); flash(cid);
    say('saved');
    playChime();
  }

  function playChime() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      [660, 880].forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
        const t0 = ctx.currentTime + i * 0.12;
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.15, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
        o.start(t0); o.stop(t0 + 0.2);
      });
    } catch { /* ignore */ }
  }

  function handlePending(text) {
    const r = P.parseReply(text);
    const pd = pending;
    switch (pd.type) {
      case 'confirm': {
        if (r.amount && (r.no || !r.yes)) { pd.draft.amount = r.amount; pd.draft.lowConf = false; return askConfirm(pd.draft); }
        if (r.yes) return commit(pd.draft);
        if (r.no) return cancel();
        return say('askYesNo');
      }
      case 'choose': {
        const lower = P.prepare(text);
        let pick = null;
        if (/\b(pehla|pahla|pehle|first|ek|1)\b/.test(lower)) pick = pd.candidates[0];
        else if (/\b(dusra|doosra|second|do|2)\b/.test(lower)) pick = pd.candidates[1];
        if (!pick) { const m = P.matchCustomer(text, pd.candidates); if (m.status === 'one') pick = m.customer; }
        if (pick) return choose(pick);
        if (r.no) return cancel();
        return askChoose(pd.candidates, pd.draft, pd.purpose);
      }
      case 'newCustomer': {
        if (r.yes) { pending = null; pd.draft.newName = pd.name; return continueDraft(pd.draft); }
        if (r.no) return cancel();
        return say('askYesNo');
      }
      case 'amount': {
        if (r.amount) { pending = null; pd.draft.amount = r.amount; return continueDraft(pd.draft); }
        if (r.no) return cancel();
        return askAmount(pd.draft);
      }
      case 'name': {
        const m = P.matchCustomer(text, db.customers);
        if (m.status === 'one') { pending = null; return dispatchCustomer(pd.purpose, m.customer, pd.draft); }
        if (m.status === 'many') return askChoose(m.candidates, pd.draft, pd.purpose);
        if (r.no) return cancel();
        const guess = P.parse(text).customer;
        if (pd.purpose !== 'entry') { pending = null; hideCard(); return say('notFound', { name: guess || text }); }
        if (guess) return askNewCustomer(guess, pd.draft);
        return askName(pd.draft, pd.purpose);
      }
      case 'undo': {
        if (r.yes) { const t = db.txns.find(x => x.id === pd.txnId); if (t) t.deleted = true; save(); pending = null; hideCard(); render(); return say('undone'); }
        if (r.no) return cancel();
        return say('askYesNo');
      }
    }
  }

  async function parseCommand(text) {
    try {
      const res = await fetch('api/parse', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, customers: db.customers.map(c => c.name), lang }) });
      if (!res.ok) throw new Error('http ' + res.status);
      return await res.json();
    } catch (e) {
      return { ...P.parse(text), source: 'offline-browser' };
    }
  }

  async function handleCommand(text) {
    const micBtn = $('#micBtn');
    micBtn.classList.add('thinking');
    $('#live').textContent = msg('thinking').show;
    const r = await parseCommand(text);
    micBtn.classList.remove('thinking');
    $('#live').textContent = '';
    console.log('[parse]', r);
    switch (r.intent) {
      case 'summary': { hideCard(); const tt = todayTotals(); return say('summary', { c: money(tt.c), p: money(tt.p) }); }
      case 'undo': {
        const last = liveTxns().slice().sort((a, b) => b.ts - a.ts)[0];
        if (!last) return say('nothingUndo');
        pending = { type: 'undo', txnId: last.id };
        const m = msg('undoAsk', { name: customerById(last.customerId).name, amt: money(last.amount) });
        showAskCard(m.show, [{ label: ui('yes'), cls: 'yes', onClick: () => handleText('haan', true, true) }, { label: ui('no'), cls: 'no', onClick: () => handleText('nahi', true, true) }]);
        return sayRaw(m);
      }
      case 'balance':
      case 'history':
      case 'remind': {
        const m = resolveCustomer(r.customer, text);
        if (m.status === 'one') return dispatchCustomer(r.intent, m.customer, null);
        if (m.status === 'many') return askChoose(m.candidates, null, r.intent);
        if (r.customer) { hideCard(); return say('notFound', { name: r.customer }); }
        return askName(null, r.intent);
      }
      case 'top_due':
        return answerTopDue();
      case 'credit':
      case 'payment':
        return continueDraft({ type: r.intent, amount: r.amount, items: r.items || [], spoken: r.customer, raw: text, lowConf: (r.confidence || 0) < LOW_CONF });
      default:
        hideCard();
        return say('unclear');
    }
  }

  function handleText(text, typed, silentBubble) {
    text = String(text || '').trim();
    if (!text) return say('notHeard');
    if (!silentBubble) bubble(text, 'user', typed);
    else bubble(text === 'haan' || text === 'yes' ? ui('yes') : ui('no'), 'user', true);
    if (pending) return handlePending(text);
    return handleCommand(text);
  }

  // ---------------- speech input (push-to-talk) ----------------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const micBtn = $('#micBtn');
  let rec = null, listening = false, finalText = '', interimText = '', pressedAt = 0, toggleMode = false, hadError = null;

  function startListening() {
    if (!SR) { say('noSpeech'); $('#textForm').classList.remove('hidden'); return; }
    if (listening) return;
    if (window.speechSynthesis) speechSynthesis.cancel();
    finalText = ''; interimText = ''; hadError = null;
    rec = new SR();
    rec.lang = lang === 'en' ? 'en-IN' : 'hi-IN';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.onresult = e => {
      interimText = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finalText += res[0].transcript + ' ';
        else interimText += res[0].transcript;
      }
      $('#live').textContent = (finalText + interimText).trim() || msg('listening').show;
    };
    rec.onerror = e => { hadError = e.error; };
    rec.onend = () => {
      listening = false; toggleMode = false;
      micBtn.classList.remove('listening');
      const text = (finalText + ' ' + interimText).trim();
      $('#live').textContent = '';
      if (hadError === 'not-allowed' || hadError === 'service-not-allowed') return say('micDenied');
      if (hadError === 'network' || hadError === 'audio-capture') { $('#textForm').classList.remove('hidden'); return say('speechNet'); }
      if (!text) return say('notHeard');
      handleText(text, false);
    };
    try { rec.start(); } catch (e) { return; }
    listening = true;
    micBtn.classList.add('listening');
    $('#live').textContent = msg('listening').show;
  }
  function stopListening() { if (rec && listening) { try { rec.stop(); } catch { /* */ } } }

  micBtn.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (listening) { stopListening(); return; }
    pressedAt = Date.now();
    toggleMode = false;
    startListening();
  });
  const release = () => {
    if (!listening || toggleMode) return;
    if (Date.now() - pressedAt < 600) { toggleMode = true; return; } // tap = stays on until tapped again
    setTimeout(stopListening, 250);
  };
  micBtn.addEventListener('pointerup', release);
  micBtn.addEventListener('pointercancel', release);
  micBtn.addEventListener('contextmenu', e => e.preventDefault());

  // Spacebar = push-to-talk on laptops
  let spaceDown = false;
  document.addEventListener('keydown', e => {
    if (e.code !== 'Space' || spaceDown || document.activeElement === $('#textInput')) return;
    e.preventDefault(); spaceDown = true; pressedAt = Date.now(); toggleMode = false; startListening();
  });
  document.addEventListener('keyup', e => {
    if (e.code !== 'Space' || !spaceDown) return;
    e.preventDefault(); spaceDown = false; setTimeout(stopListening, 250);
  });

  // ---------------- misc UI ----------------
  $('#kbBtn').onclick = () => { $('#textForm').classList.toggle('hidden'); $('#textInput').focus(); };
  $('#textForm').addEventListener('submit', e => {
    e.preventDefault();
    const v = $('#textInput').value; $('#textInput').value = '';
    handleText(v, true);
  });
  $('#helpBtn').onclick = () => $('#helpModal').showModal();
  $('#hClose').onclick = () => $('#helpModal').close();
  $('#mClose').onclick = () => $('#custModal').close();
  $('#resetBtn').onclick = () => { db = seed(); save(); pending = null; hideCard(); chatEl.innerHTML = ''; render(); say('resetDone'); };
  document.querySelectorAll('.lang button').forEach(b => b.addEventListener('click', () => {
    lang = b.dataset.lang; localStorage.setItem(LANG_KEY, lang); render(); say('greet');
  }));

  function openCustomer(id) {
    const c = customerById(id); if (!c) return;
    const bal = balanceOf(id);
    $('#mName').textContent = c.name;
    $('#mBal').textContent = bal > 0 ? `${ui('newBal')}: ₹${money(bal)}` : `✓ ${ui('clear')}`;
    $('#mBal').style.color = bal > 0 ? 'var(--red)' : 'var(--green)';
    const ul = $('#mHistory'); ul.innerHTML = '';
    const txns = liveTxns().filter(t => t.customerId === id).sort((a, b) => b.ts - a.ts);
    if (!txns.length) ul.innerHTML = `<li class="muted">${ui('noHistory')}</li>`;
    txns.forEach(t => {
      const li = document.createElement('li');
      const d = new Date(t.ts);
      li.innerHTML = `<div class="h-left"><div class="h-what"></div><div class="h-date">${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}, ${d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</div></div><div class="h-amt ${t.type}">${t.type === 'credit' ? '+' : '−'}₹${money(t.amount)}</div>`;
      li.querySelector('.h-what').textContent = `${ui(t.type)}${t.items && t.items.length ? ' · ' + t.items.join(', ') : ''}`;
      ul.appendChild(li);
    });
    const remind = $('#mRemind');
    remind.textContent = ui('remind');
    if (bal > 0) {
      remind.style.display = '';
      remind.href = 'https://wa.me/?text=' + encodeURIComponent(fmt(T.reminder[lang], { name: c.name, bal: money(bal) }));
    } else remind.style.display = 'none';
    $('#custModal').showModal();
  }

  fetch('api/config').then(r => r.json()).then(cfg => {
    const pill = $('#aiPill');
    pill.textContent = cfg.ai ? ui('aiOn') : ui('aiOff');
    pill.classList.toggle('ai', !!cfg.ai);
  }).catch(() => { $('#aiPill').textContent = ui('aiOff'); });

  render();
  const g = msg('greet'); bubble(g.show, 'app');
  if (!SR) { $('#textForm').classList.remove('hidden'); bubble(msg('noSpeech').show, 'app'); }

  // expose for tests / demo
  window.BoloKhata = { handleText, get pending() { return pending; }, get db() { return db; } };
})();
