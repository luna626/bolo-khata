# 🎤 Bolo Khata — बोलो खाता

**A voice-first udhaar (credit) ledger for India's kirana shops.**
The shopkeeper just *speaks*: _"Ramesh, do kilo chawal aur ek tel, 180 rupaye udhaar"_. Bolo Khata understands it, reads it back aloud, and saves it only after a "haan".

> Built for **Scaler × Wispr Flow – Build for Bharat** · Theme: **Livelihoods and small business**

---

## The problem
India has ~12–13 million kirana shops, and most run on *udhaar* (store credit) written in a paper notebook. Pages tear, entries get missed during rush hour, totals are added by hand at night, and "I already paid you" disputes end with the shopkeeper writing the money off. Existing ledger apps need typing, reading and menus, which doesn't work for a busy, often older shopkeeper with full hands.

## The solution: one core flow, entirely by voice
| Shopkeeper says | Bolo Khata does |
|---|---|
| "Ramesh Yadav, do kilo chawal aur ek tel, **180 rupaye udhaar**" | Shows a card + says *"Ramesh Yadav, 180 rupaye udhaar. Naya baaki 180 rupaye. Sahi hai?"* |
| "Haan" | Saves, chimes, updates the balance ("Likh liya") |
| "Nahi, 150 tha" | Corrects the amount and confirms again |
| "Sunita ne 500 diye" | Records a payment (with confirmation) |
| "Mohan ka kitna baaki hai?" | *"Mohan ka baaki 120 rupaye hai."* |
| "Sunita ka hisaab dikhao" | Opens Sunita's itemised history & reads recent entries aloud (settles counter disputes) |
| "Sunita ko yaad dilao" | Prepares a polite Hindi WhatsApp reminder right on screen |
| "Sabse zyada baaki kiska hai?" | Speaks who owes the most + total pending credit |
| "Aaj ka hisaab" | *"Aaj 2,300 rupaye udhaar diya, 1,500 rupaye mile."* |
| "Pichhla wala hatao" | Asks, then undoes the last entry |

Customer screen: full history plus a **WhatsApp reminder** button with a polite Hindi message.

### When things go wrong (built in)
- **Nothing heard / noisy:** tap **Bolo** to start and tap again to stop (or hold **Spacebar** on a laptop), so background chatter isn't recorded between commands. Empty audio → *"Aawaz saaf nahi aayi, dobara boliye."*
- **Accents / spelling:** phonetic + fuzzy name matching ("Rames", "Ramesh bhaiya" → Ramesh), and Devanagari is transliterated, so "रमेश" matches "Ramesh".
- **Two similar names:** *"Ramesh Kumar ya Ramesh Yadav?"* with big buttons. You can answer by voice ("Yadav", "doosra") or tap.
- **Unknown name:** *"Naya grahak Pooja banaun?"*
- **Missing amount / name:** asks only for the missing part (*"Kitne rupaye?"*, *"Kis ke khate mein?"*).
- **Mixed language & number words:** "Ramesh ka 180 credit kar do", "Fatima paid one eighty", "ek sau assi rupaye".
- **Large or unsure amounts:** highlighted in yellow and called out (*"Dhyan dijiye, 1,800 rupaye, bada amount hai"*).
- **Nothing is saved or deleted without a spoken confirmation.** The ⌨️ text box is always available as a fallback.

---

## Run it (one command)

```bash
git clone <this-repo-url>
cd bolo-khata
docker compose up --build
```
Open **http://localhost:3000** in **Google Chrome** (desktop or Android) and allow the microphone. Tap **Bolo** once to start speaking and tap again when done (or hold **Spacebar** on a laptop).

- No `.env` and no API keys are needed. The app starts and works fully with its built-in offline Hindi/Hinglish parser, and the status pill shows **"Offline parser (key not set)"**.
- Without Docker: `node server.js` (Node 18+, no `npm install` needed).
- Tests: `node tests/parser.test.js`

### Environment variables (all optional)
| Variable | Default | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | _(empty)_ | Enables Gemini for smarter understanding of messy speech. If empty or invalid, the app falls back to the offline parser automatically. |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Gemini model name. |
| `PORT` | `3000` | Server port. |

To use Gemini: `cp .env.example .env`, put in your key, then `docker compose up --build`. **Never commit `.env`.**

---

## How it works
```
🎤 Hold mic ──► Web Speech API (hi-IN / en-IN, in Chrome) ──► transcript
         ──► /api/parse ──► Gemini (if key set) ─┐
                         └► offline parser ──────┴─► {intent, customer, amount, items, confidence}
         ──► name matching + safety checks ──► confirmation card + spoken read-back (speechSynthesis)
         ──► "haan" ──► saved in the browser (localStorage) ──► balances update
```

| Part | Tech |
|---|---|
| Frontend | Plain HTML/CSS/JS, mobile-first, Hindi-first labels |
| Speech → text | Browser Web Speech API (`hi-IN`, `en-IN`) |
| Understanding | Gemini API (optional) + custom offline parser (Devanagari transliteration, Hindi/English number words, phonetic matching) |
| Text → speech | Browser `speechSynthesis` (Hindi voice when available) |
| Server | Node.js, zero npm dependencies |
| Storage | `localStorage` (prototype) |
| Packaging | Docker + Docker Compose |

### Project structure
```
bolo-khata/
├── docker-compose.yml   # docker compose up
├── Dockerfile
├── server.js            # static server + /api/parse (Gemini or offline)
├── public/
│   ├── index.html
│   ├── style.css
│   ├── app.js           # voice flow, conversation state, UI
│   ├── parser.js        # offline Hindi/Hinglish/English parser
│   └── icon.svg
├── tests/parser.test.js
└── .env.example
```

## Known limits (prototype)
- Voice input needs a browser with the Web Speech API (Chrome or Edge). Other browsers get the text box.
- Data is stored on the device (localStorage). A real launch would add an account and cloud sync.
- Hindi voice output depends on the device having a Hindi TTS voice. If it doesn't, replies are spoken in Hinglish.
- Hindi, Hinglish and English for now. Other Indian languages are on the roadmap.

## License
MIT
