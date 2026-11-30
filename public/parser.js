/*
 * Bolo Khata – offline Hindi / Hinglish / English command parser.
 * Works in the browser and in Node (UMD). No API key needed.
 * Handles Devanagari (hi-IN speech output) by transliterating to Latin first.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BKParser = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- Devanagari -> Latin transliteration ----------
  const CONS = {
    'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'n', 'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'n',
    'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n', 'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
    'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm', 'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v',
    'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h', 'क़': 'q', 'ख़': 'kh', 'ग़': 'g', 'ज़': 'z', 'ड़': 'r', 'ढ़': 'rh', 'फ़': 'f'
  };
  const NUKTA_MAP = { 'क': 'q', 'ख': 'kh', 'ग': 'g', 'ज': 'z', 'ड': 'r', 'ढ': 'rh', 'फ': 'f' };
  const VOWELS = { 'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo', 'ऋ': 'ri', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'ऑ': 'o' };
  const MATRAS = { 'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o' };
  const DIGITS = { '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9' };
  const VIRAMA = '्', NUKTA = '़';

  function isDevanagari(ch) { return ch >= '\u0900' && ch <= '\u097F'; }

  function transliterate(text) {
    const chars = Array.from(String(text || ''));
    let out = '';
    for (let i = 0; i < chars.length; i++) {
      const c = chars[i];
      if (CONS[c] !== undefined) {
        let latin = CONS[c];
        let j = i + 1;
        if (chars[j] === NUKTA) { latin = NUKTA_MAP[c] || latin; j++; }
        const next = chars[j];
        if (next && MATRAS[next] !== undefined) { out += latin + MATRAS[next]; i = j; }
        else if (next === VIRAMA) { out += latin; i = j; }
        else {
          // inherent 'a', dropped at word end (schwa deletion)
          const atEnd = !next || !isDevanagari(next);
          out += latin + (atEnd ? '' : 'a');
          i = j - 1;
        }
      } else if (VOWELS[c] !== undefined) out += VOWELS[c];
      else if (MATRAS[c] !== undefined) out += MATRAS[c];
      else if (c === 'ं' || c === 'ँ') out += 'n';
      else if (c === 'ः') out += 'h';
      else if (c === NUKTA || c === VIRAMA) { /* skip */ }
      else if (DIGITS[c] !== undefined) out += DIGITS[c];
      else if (c === '।') out += '.';
      else out += c;
    }
    return out;
  }

  // ---------- normalisation helpers ----------
  function light(word) {
    return String(word || '').toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .replace(/w/g, 'v').replace(/z/g, 'j').replace(/q/g, 'k').replace(/ph/g, 'f')
      .replace(/ee/g, 'i').replace(/oo/g, 'u')
      .replace(/(.)\1+/g, '$1');
  }
  function skeleton(word) {
    const l = light(word).replace(/([bcdfgjklmnprstv])h/g, '$1');
    if (!l) return '';
    return l[0] + l.slice(1).replace(/[aeiouy]/g, '');
  }
  function lev(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }
  function similarity(a, b) {
    const la = light(a), lb = light(b);
    if (!la || !lb) return 0;
    if (la === lb) return 1;
    const sa = skeleton(a), sb = skeleton(b);
    if (sa.length >= 3 && sa === sb) return 0.9;
    return 1 - lev(la, lb) / Math.max(la.length, lb.length);
  }
  function tokenIs(token, variants) {
    const lt = light(token), st = skeleton(token);
    return variants.some(v => {
      const lv = light(v);
      if (lt === lv) return true;
      const sv = skeleton(v);
      return sv.length >= 3 && st === sv;
    });
  }

  // ---------- vocab ----------
  const KW = {
    credit: ['udhaar', 'udhar', 'udhaari', 'credit', 'likho', 'likh', 'likhdo', 'khate', 'khata', 'baki', 'bakaya'],
    payment: ['diye', 'die', 'diya', 'jama', 'jamaa', 'mile', 'mila', 'paid', 'pay', 'payment', 'wapas', 'vapas', 'lautaye', 'chukaye', 'received', 'gave', 'returned', 'deposit'],
    query: ['kitna', 'kitana', 'kitne', 'kitane', 'balance', 'much', 'bataao', 'batao', 'check', 'owe', 'owes'],
    remind: ['yaad', 'yad', 'dilao', 'dilaao', 'remind', 'reminder', 'whatsapp', 'message', 'bhejo', 'msg'],
    history: ['dikhao', 'dikhaao', 'history', 'kab', 'liya', 'list', 'detail', 'details', 'purana', 'parchi', 'receipt'],
    topDue: ['sabse', 'zyada', 'jyada', 'jada', 'most', 'highest', 'top', 'kiska', 'maximum', 'who'],
    summary: ['hisaab', 'hisab', 'summary', 'today', 'total'],
    today: ['aaj', 'aj', 'today'],
    undo: ['hatao', 'hataao', 'hata', 'mitao', 'mita', 'undo', 'cancel', 'delete', 'remove', 'pichhla', 'pichla', 'last'],
    yes: ['haan', 'han', 'ha', 'haa', 'haanji', 'ji', 'yes', 'yeah', 'yup', 'theek', 'thik', 'thikhai', 'sahi', 'ok', 'okay', 'correct', 'right', 'bilkul', 'save', 'kar', 'karo'],
    no: ['nahi', 'nahin', 'naheen', 'na', 'no', 'nope', 'galat', 'wrong', 'mat', 'ruko', 'cancel'],
    rupee: ['rupaye', 'rupaya', 'rupae', 'rupee', 'rupees', 'rs', 'rupiya', 'rupiye', 'inr'],
    units: ['kilo', 'kg', 'kilogram', 'gram', 'gm', 'litre', 'liter', 'litar', 'packet', 'paket', 'dozen', 'darjan', 'piece', 'pcs', 'bottle', 'botal', 'pav', 'paav', 'bori', 'dabba', 'unit', 'units'],
  };
  const STOP = new Set(['ne', 'ka', 'ke', 'ki', 'ko', 'se', 'aur', 'and', 'ek', 'hai', 'he', 'tha', 'the', 'thi', 'kar', 'do', 'de', 'diye', 'ji', 'bhai', 'bhaiya', 'bhaiyya', 'didi', 'uncle', 'aunty', 'auntie', 'bhabhi', 'chacha', 'sahab', 'sir', 'madam', 'mein', 'me', 'par', 'to', 'for', 'of', 'the', 'a', 'an', 'is', 'has', 'ab', 'abhi', 'bhi', 'wala', 'vala', 'naya', 'nayi', 'grahak', 'customer', 'add', 'please', 'plz', 'ye', 'yeh', 'woh', 'vo', 'mera', 'hamara']);
  function isStop(t) { return STOP.has(t) || STOP.has(light(t)); }
  const ITEMS = ['chawal', 'chaval', 'rice', 'dal', 'daal', 'tel', 'oil', 'atta', 'aata', 'cheeni', 'chini', 'sugar', 'doodh', 'dudh', 'milk', 'sabun', 'soap', 'biscuit', 'biskut', 'namak', 'salt', 'chai', 'chaipatti', 'patti', 'tea', 'aloo', 'alu', 'pyaaz', 'pyaj', 'onion', 'bread', 'anda', 'ande', 'egg', 'eggs', 'maggi', 'ghee', 'ghi', 'masala', 'haldi', 'mirchi', 'besan', 'suji', 'sooji', 'poha', 'dahi', 'paneer', 'makhan', 'butter', 'shampoo', 'surf', 'detergent', 'toothpaste', 'colgate', 'namkeen', 'kurkure', 'chips', 'cold', 'drink', 'pani', 'water', 'gas', 'cylinder', 'sabzi', 'sabji', 'tamatar', 'tomato'];

  const NUM_WORDS = {
    ek: 1, one: 1, do: 2, two: 2, teen: 3, tin: 3, three: 3, char: 4, chaar: 4, four: 4, panch: 5, paanch: 5, five: 5,
    chhe: 6, che: 6, chhah: 6, chah: 6, six: 6, saat: 7, sat: 7, seven: 7, aath: 8, ath: 8, eight: 8, nau: 9, nine: 9,
    das: 10, ten: 10, gyarah: 11, eleven: 11, barah: 12, baarah: 12, twelve: 12, terah: 13, thirteen: 13, chaudah: 14, fourteen: 14,
    pandrah: 15, fifteen: 15, solah: 16, sixteen: 16, satrah: 17, seventeen: 17, atharah: 18, eighteen: 18, unnis: 19, nineteen: 19,
    bees: 20, bis: 20, twenty: 20, pachchis: 25, pachis: 25, tees: 30, tis: 30, thirty: 30, chalis: 40, chaalis: 40, forty: 40,
    pachas: 50, pachaas: 50, fifty: 50, saath: 60, sixty: 60, sattar: 70, seventy: 70, assi: 80, eighty: 80, nabbe: 90, nabbey: 90, ninety: 90,
    sau: 100, hundred: 100, hajar: 1000, hazar: 1000, hazaar: 1000, hajaar: 1000, thousand: 1000,
    dedh: 1.5, dhai: 2.5, dhaai: 2.5
  };
  const NUM_LIGHT = {};
  Object.keys(NUM_WORDS).forEach(k => { NUM_LIGHT[light(k)] = NUM_WORDS[k]; });

  // ---------- tokenising & numbers ----------
  function prepare(text) {
    let t = transliterate(text);
    t = t.replace(/(\d),(\d)/g, '$1$2').replace(/₹\s*/g, ' rs ').replace(/(\d)\s*(rs|rupees?|kg)\b/gi, '$1 $2');
    t = t.replace(/(\d)([a-zA-Z])/g, '$1 $2').replace(/([a-zA-Z])(\d)/g, '$1 $2');
    return t.toLowerCase();
  }
  function tokenize(t) { return t.split(/[^a-z0-9.]+/).map(s => s.replace(/^\.+|\.+$/g, '')).filter(Boolean); }

  function wordValue(tok) {
    if (/^\d+(\.\d+)?$/.test(tok)) return { v: parseFloat(tok), digit: true };
    const l = light(tok);
    if (NUM_LIGHT[l] !== undefined) return { v: NUM_LIGHT[l], digit: false };
    return null;
  }

  // returns [{value, start, end}] number spans over tokens
  function findNumbers(tokens) {
    const spans = [];
    let i = 0;
    while (i < tokens.length) {
      const w = wordValue(tokens[i]);
      if (!w) { i++; continue; }
      if (w.digit) { spans.push({ value: w.v, start: i, end: i }); i++; continue; }
      // word-number sequence
      const seq = [];
      let j = i;
      while (j < tokens.length) {
        const x = wordValue(tokens[j]);
        if (!x || x.digit) break;
        seq.push(x.v); j++;
      }
      // "do" alone right before a unit or item is a quantity; keep it but mark
      let total = 0, current = 0, usedMult = false;
      for (const v of seq) {
        if (v === 100) { current = (current || 1) * 100; usedMult = true; }
        else if (v === 1000) { total += (current || 1) * 1000; current = 0; usedMult = true; }
        else current += v;
      }
      let value = total + current;
      if (!usedMult && seq.length === 2 && seq[0] < 10 && seq[1] >= 10 && seq[1] < 100) value = seq[0] * 100 + seq[1]; // "one eighty"
      spans.push({ value, start: i, end: j - 1 });
      i = j;
    }
    return spans;
  }

  function pickAmount(tokens, spans) {
    if (!spans.length) return null;
    const isRupee = t => t && tokenIs(t, KW.rupee);
    const isUnit = t => t && tokenIs(t, KW.units);
    const isItem = t => t && ITEMS.some(it => light(it) === light(t));
    for (const s of spans) if (isRupee(tokens[s.end + 1]) || isRupee(tokens[s.start - 1])) return s;
    const money = spans.filter(s => !isUnit(tokens[s.end + 1]) && !isItem(tokens[s.end + 1]) && !(s.value < 10 && !wordValue(tokens[s.start]).digit && s.start === s.end));
    const pool = money.length ? money : [];
    if (!pool.length) return null;
    return pool.reduce((a, b) => (b.value > a.value ? b : a));
  }

  function extractItems(tokens) {
    const items = [];
    tokens.forEach((t, i) => {
      if (!ITEMS.some(it => light(it) === light(t))) return;
      let phrase = t;
      const prev = tokens[i - 1], prev2 = tokens[i - 2];
      if (prev && tokenIs(prev, KW.units)) phrase = (prev2 && wordValue(prev2) ? prev2 + ' ' : '') + prev + ' ' + t;
      else if (prev && wordValue(prev)) phrase = prev + ' ' + t;
      items.push(phrase);
    });
    return items;
  }

  // ---------- customer matching ----------
  function matchCustomer(text, customers) {
    const tokens = tokenize(prepare(text)).filter(t => !isStop(t) && !wordValue(t));
    const results = customers.map(c => {
      const parts = c.name.split(/\s+/);
      let first = 0, rest = 0;
      tokens.forEach(t => {
        first = Math.max(first, similarity(t, parts[0]));
        for (let k = 1; k < parts.length; k++) rest = Math.max(rest, similarity(t, parts[k]));
      });
      const firstOk = first >= 0.75, restOk = rest >= 0.8;
      let score = 0;
      if (firstOk && restOk) score = 2 + first + rest;
      else if (firstOk) score = 1 + first;
      else if (restOk && parts.length > 1) score = 0.5 + rest * 0.5;
      return { customer: c, score, firstOk, restOk };
    }).filter(r => r.score > 0).sort((a, b) => b.score - a.score);

    if (!results.length) return { status: 'none', candidates: [] };
    const best = results[0];
    if (best.firstOk && best.restOk) return { status: 'one', customer: best.customer, candidates: [best.customer] };
    const ties = results.filter(r => r.firstOk && Math.abs(r.score - best.score) < 0.12);
    if (ties.length > 1) return { status: 'many', candidates: ties.map(r => r.customer) };
    if (best.firstOk) return { status: 'one', customer: best.customer, candidates: [best.customer] };
    const lastTies = results.filter(r => Math.abs(r.score - best.score) < 0.05);
    if (lastTies.length > 1) return { status: 'many', candidates: lastTies.map(r => r.customer) };
    return { status: 'one', customer: best.customer, candidates: [best.customer] };
  }

  function guessNewName(tokens) {
    const allKw = [].concat(KW.credit, KW.payment, KW.query, KW.remind, KW.history, KW.topDue, KW.summary, KW.undo, KW.yes, KW.no, KW.rupee, KW.units, KW.today);
    const name = [];
    for (const t of tokens) {
      if (isStop(t) || wordValue(t) || tokenIs(t, allKw) || ITEMS.some(it => light(it) === light(t))) {
        if (name.length) break; else continue;
      }
      name.push(t);
      if (name.length === 2) break;
    }
    if (!name.length) return '';
    return name.map(w => { w = w.replace(/aa/g, 'a').replace(/ee/g, 'i').replace(/oo/g, 'u'); return w.charAt(0).toUpperCase() + w.slice(1); }).join(' ');
  }

  // ---------- main parse ----------
  function parse(text) {
    const prepared = prepare(text);
    const tokens = tokenize(prepared);
    const has = list => tokens.some(t => tokenIs(t, list));
    const spans = findNumbers(tokens);
    const amountSpan = pickAmount(tokens, spans);
    const amount = amountSpan ? amountSpan.value : null;

    const nameTokens = tokens.filter((t, i) => !(amountSpan && i >= amountSpan.start && i <= amountSpan.end));
    const customerSpoken = guessNewName(nameTokens);

    let intent = 'unclear';
    if (has(KW.undo) && !amount) intent = 'undo';
    else if (has(KW.remind) && !amount) intent = 'remind';
    else if (has(KW.topDue) && !amount && !customerSpoken) intent = 'top_due';
    else if (has(KW.history) && !amount) intent = 'history';
    else if (has(KW.summary) && !amount) intent = (has(KW.today) || !customerSpoken) ? 'summary' : 'balance';
    else if (has(KW.query) && !amount) intent = customerSpoken ? 'balance' : (has(KW.today) ? 'summary' : 'balance');
    else if (has(KW.payment) && amount) intent = 'payment';
    else if (has(KW.credit) && amount) intent = 'credit';
    else if (has(KW.payment)) intent = 'payment';
    else if (has(KW.credit) && !has(KW.query)) intent = 'credit';
    else if (amount) intent = 'credit';
    const items = extractItems(tokens);

    let confidence = 0.5;
    if (intent !== 'unclear') confidence += 0.2;
    if (amount) confidence += 0.15;
    if (customerSpoken) confidence += 0.1;
    if (amountSpan && (tokenIs(tokens[amountSpan.end + 1] || '', KW.rupee))) confidence += 0.05;
    if (intent === 'unclear') confidence = 0.3;

    return { intent, customer: customerSpoken, amount, items, confidence: Math.min(1, +confidence.toFixed(2)), normalized: prepared };
  }

  // reply during a pending question (yes / no / new amount / name)
  function parseReply(text) {
    const tokens = tokenize(prepare(text));
    const has = list => tokens.some(t => tokenIs(t, list));
    const spans = findNumbers(tokens);
    const amountSpan = pickAmount(tokens, spans) || (spans.length ? spans.reduce((a, b) => (b.value > a.value ? b : a)) : null);
    const no = has(KW.no);
    const yes = !no && has(KW.yes);
    return { yes, no, amount: amountSpan ? amountSpan.value : null, text };
  }

  return { parse, parseReply, matchCustomer, transliterate, similarity, findNumbers, tokenize, prepare };
});
