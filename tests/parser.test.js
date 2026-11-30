// Run: node tests/parser.test.js
'use strict';
const assert = require('assert');
const P = require('../public/parser.js');

const C = [{ name: 'Ramesh Kumar' }, { name: 'Ramesh Yadav' }, { name: 'Sunita' }, { name: 'Mohan' }, { name: 'Fatima' }];
const cases = [
  // [spoken text, intent, amount, expected match status, expected customer(s)]
  ['Ramesh Yadav, do kilo chawal aur ek tel, 180 rupaye udhaar', 'credit', 180, 'one', 'Ramesh Yadav'],
  ['Sunita ne 500 diye', 'payment', 500, 'one', 'Sunita'],
  ['Mohan ka kitna baaki hai?', 'balance', null, 'one', 'Mohan'],
  ['Aaj ka hisaab', 'summary', null],
  ['Pichhla wala hatao', 'undo', null],
  ['Ramesh ka 180 credit kar do', 'credit', 180, 'many', 'Ramesh Kumar/Ramesh Yadav'],
  ['Sunita paid five hundred', 'payment', 500, 'one', 'Sunita'],
  ['रमेश यादव को दो किलो चावल 180 रुपये उधार', 'credit', 180, 'one', 'Ramesh Yadav'],
  ['सुनीता ने ₹500 जमा किए', 'payment', 500, 'one', 'Sunita'],
  ['मोहन का कितना बाकी है', 'balance', null, 'one', 'Mohan'],
  ['आज का हिसाब', 'summary', null],
  ['Rames bhaiya 1,800 udhar', 'credit', 1800, 'many', 'Ramesh Kumar/Ramesh Yadav'],
  ['ek sau assi rupaye Fatima ke khate mein likho', 'credit', 180, 'one', 'Fatima'],
  ['fatima ne one eighty diye', 'payment', 180, 'one', 'Fatima'],
  ['Pooja ko 90 rupaye udhaar', 'credit', 90, 'none'],
  ['Sunita ka hisaab dikhao', 'history', null, 'one', 'Sunita'],
  ['Sunita ne kab liya?', 'history', null, 'one', 'Sunita'],
  ['Sunita ko yaad dilao', 'remind', null, 'one', 'Sunita'],
  ['Remind Sunita on WhatsApp', 'remind', null, 'one', 'Sunita'],
  ['Sabse zyada baaki kiska hai?', 'top_due', null],
  ['Who owes the most?', 'top_due', null],
];

let pass = 0;
for (const [text, intent, amount, status, who] of cases) {
  const r = P.parse(text);
  assert.strictEqual(r.intent, intent, `${text}: intent ${r.intent}`);
  assert.strictEqual(r.amount, amount, `${text}: amount ${r.amount}`);
  if (status) {
    const m = P.matchCustomer(r.customer || text, C);
    assert.strictEqual(m.status, status, `${text}: match ${m.status}`);
    if (who) assert.strictEqual(m.candidates.map(c => c.name).join('/'), who, `${text}: who`);
  }
  pass++;
}
const replies = [['haan', true, false, null], ['nahi, 150 tha', false, true, 150], ['हाँ', true, false, null], ['theek hai', true, false, null], ['नहीं', false, true, null], ['yes', true, false, null]];
for (const [t, yes, no, amt] of replies) {
  const r = P.parseReply(t);
  assert.deepStrictEqual([r.yes, r.no, r.amount], [yes, no, amt], `reply ${t}`);
  pass++;
}
console.log(`All ${pass} parser tests passed ✅`);
