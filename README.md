# Maruti Motors voice agent (demo)

A multilingual customer-care voice agent for a fictional Indian carmaker. It opens in Hindi, switches automatically to the caller's language, and finishes jobs end to end: service bookings, test drives, complaints, doorstep engineer visits, roadside assistance, troubleshooting and feature help. It hands the call to a human when the caller insists.

Everything runs on Sarvam AI:
- **Saaras v3:** speech-to-text and language detection
- **Sarvam-105B:** dialogue and tool calling
- **Bulbul v3:** the voice

- **Live demo:** https://YOUR-PROJECT.vercel.app
- **Architecture, model choices and alternatives:** [ARCHITECTURE.md](ARCHITECTURE.md)

> All customers, vehicles, service centres, prices, policies and bookings are fictional demo data. WhatsApp messages and internal-system writes are shown as JSON in the UI, not sent anywhere.

## What it does

- **Service booking, end to end.** The agent:
  - verifies the caller from the calling number plus the vehicle registration number
  - finds the nearest centre from the pincode and checks the vehicle SKU against each workshop's capability
  - checks slots and offers alternatives when the requested time is taken
  - confirms verbally, writes the booking to the dealer system and sends a WhatsApp confirmation
- **Test drives** for new prospects or existing owners, at the showroom or at home within 15 km.
- **Complaints** with category, severity, owner and callback deadline. Existing open tickets for the vehicle are surfaced.
- **Doorstep engineer visits**, with visit-charge rules based on warranty status.
- **Roadside assistance.** Safety questions come first, then a coverage check, consent if paid charges apply, and dispatch with an arrival estimate.
- **Troubleshooting and feature help** from a 40-entry FAQ, one step at a time. When the fix fails, the agent escalates to roadside help, an engineer visit or a service booking.
- **Status checks**, and changes to bookings made on the call.
- **Human handoff** with a summary for the executive.
- **11 languages:** Hindi, English, Bengali, Tamil, Telugu, Kannada, Malayalam, Marathi, Gujarati, Punjabi and Odia, including Hinglish and mid-call switches.

## Run it locally

You need:
- Node.js 20 or later
- a Sarvam AI API key (sign up at https://docs.sarvam.ai)
- Chrome, Edge or Safari

```bash
git clone https://github.com/YOUR-USER/maruti-voice-agent.git
cd maruti-voice-agent
npm install
cp .env.example .env.local    # paste your key into SARVAM_API_KEY
npm run dev
```

Open http://localhost:3000. Browsers only allow the microphone on localhost or HTTPS.

## Deploy to Vercel

1. Push the code to a new GitHub repository:
   ```bash
   git init
   git add .
   git commit -m "Maruti Motors voice agent demo"
   git branch -M main
   git remote add origin https://github.com/YOUR-USER/maruti-voice-agent.git
   git push -u origin main
   ```
2. Go to https://vercel.com/new and import the repository. Vercel detects Next.js; keep the defaults.
3. Under Environment Variables, add `SARVAM_API_KEY`. If you share the link publicly, also add `DEMO_PASSCODE`, so visitors need a passcode before the demo spends your Sarvam credits.
4. Click Deploy. The production URL is your web app link.

Terminal alternative:

```bash
npx vercel                          # link and create the project
npx vercel env add SARVAM_API_KEY
npx vercel --prod
```

`vercel.json` runs the API function in Mumbai (`bom1`), close to Sarvam. If your plan rejects the region setting, delete `vercel.json`. After the first install, commit `package-lock.json` so future builds use the same versions.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `SARVAM_API_KEY` | (required) | Server-side only; never sent to the browser |
| `SARVAM_STT_MODEL` | `saaras:v3` | Speech-to-text model; `saaras:v4` uses the same request format |
| `SARVAM_STT_MODE` | `codemix` | Keeps English words in Latin script; falls back to `transcribe` if rejected |
| `SARVAM_LLM_MODEL` | `sarvam-105b` | `sarvam-105b-conversations` is the voice-tuned variant (see ARCHITECTURE.md) |
| `SARVAM_REASONING` | `off` | `low` or `medium` lets the model think before tool calls, but each turn gets slower |
| `SARVAM_TTS_MODEL` | `bulbul:v3` | `bulbul:v4-flash` needs a v4 persona in `SARVAM_TTS_SPEAKER` |
| `SARVAM_TTS_SPEAKER` | `priya` | Must be a speaker that belongs to the TTS model |
| `SARVAM_TTS_PACE` | `1.0` | 0.5 to 2.0 |
| `DEMO_PASSCODE` | (empty) | If set, the UI asks for it before starting a call |

## Demo script

Pick the caller in the dropdown, start the call, then say (or type) the lines below. Registration numbers can be spoken naturally, letter by letter.

| Caller | Say | What to watch |
| --- | --- | --- |
| Amit Verma, Delhi | "मेरी Sahyadri की सर्विस करवानी है।" Then DL3CBJ4521, pincode 110017, "शनिवार सुबह 10 बजे" | Verification, SKU check, slot alternatives (Saturday mornings are mostly full), read-back, booking record, WhatsApp |
| Sneha Kulkarni, Pune | "माझ्या गाडीची सर्विस बुक करायची आहे." Then MH12QW7788, pincode 411057 | Marathi. The nearest centre cannot service CNG, so the agent recommends Hadapsar and says why |
| Manjunath Gowda, Bengaluru | "ನನ್ನ ಗಾಡಿ ಸರ್ವೀಸ್ ಮಾಡಿಸಬೇಕು." Then KA05MN3344, pincode 560078 | Kannada. The 4x4 needs Whitefield, not the nearer JP Nagar |
| Another number, e.g. 9900012345 | "I'd like a home test drive of the Nova EV on Sunday." Pincode 110017 | English. Unverified prospect, CRM lead, licence reminder |
| Karthik Raman, Chennai | "என் கார் டயர் பஞ்சர் ஆகிவிட்டது, நான் ஹைவேயில் இருக்கிறேன்." Then TN09CX4455, a landmark, pincode 600096 | Tamil. Safety questions first, roadside dispatch, arrival estimate, tracking link |
| Rajesh Patel, Ahmedabad | "મારી ગાડી ચાલુ નથી થતી." Then GJ01RT5566, pincode 380015 | Gujarati. Troubleshooting steps, then expired roadside cover: charges explained and consent asked |
| Priyanka Reddy, Hyderabad | "నా కారు ఎప్పుడు రెడీ అవుతుంది?" Then TS09EZ2210 | Telugu. Workshop job status, then raise an AC complaint |
| Ananya Bose, Kolkata | "আমার ফোন গাড়ির সাথে ব্লুটুথে কানেক্ট হচ্ছে না।" | Bengali. FAQ-guided fix and an offer to send the steps on WhatsApp |
| Any caller | Start in Hindi, then "Can we continue in English?" or "தமிழில் பேசலாமா?" | Mid-call language switch |
| Any caller | "मुझे किसी इंसान से बात करनी है।" said twice | One offer to help, then a warm transfer with a summary |

## Demo data

| Caller | Mobile | Vehicle | Registration | Shows |
| --- | --- | --- | --- | --- |
| Amit Verma | 98100 00001 | Sahyadri 2.0 Diesel AT; Nova EV Long Range | DL3CBJ4521; DL8CAF0099 | Two vehicles, open complaint TK-1093 |
| Sneha Kulkarni | 98200 00002 | Chakra 1.2 CNG Manual | MH12QW7788 | Nearest centre lacks CNG |
| Karthik Raman | 98400 00003 | Nova EV Standard Range | TN09CX4455 | EV handling |
| Priyanka Reddy | 98500 00004 | Kaveri 1.5 Petrol Automatic | TS09EZ2210 | Car in workshop (JC-7781), warranty expired |
| Manjunath Gowda | 98800 00005 | Sahyadri 2.0 Diesel AT 4x4 | KA05MN3344 | Nearest centre lacks 4x4 |
| Ananya Bose | 98300 00006 | Chakra 1.2 Petrol AMT | WB02AK6789 | Free services left |
| Rajesh Patel | 98700 00007 | Chakra 1.2 Petrol Manual | GJ01RT5566 | Roadside cover expired |

Centres cover Delhi NCR, Mumbai, Pune, Bengaluru, Chennai, Hyderabad, Kolkata, Ahmedabad, Lucknow and Jaipur. Any valid 10-digit number not in the table is treated as a new caller.

## Project structure

```
app/
  page.js              Call console UI
  globals.css          Styles
  layout.js            Root layout
  api/agent/route.js   GET config, POST start call, POST turn (NDJSON stream)
lib/
  agent.js             Turn orchestration, system prompt, filler lines
  sarvam.js            Sarvam STT, chat and TTS client
  tools.js             14 tools: schemas and implementations
  kb.js                FAQ knowledge base and retrieval
  data.js              Demo customers, SKUs, centres, pincodes
  lang.js              Language detection and switching policy
  time.js              IST date and slot helpers
  audio-client.js      Browser mic, voice detection, WAV encoding, playback
```

## Known limitations

- **Turn-based, not full-duplex.** The agent replies after about 0.9 s of silence. Interrupting works only with headphones.
- **Simulated caller ID.** In the browser, the calling number is picked from a list rather than read from a phone line.
- **State lives in the browser** and is sent with each turn. That is fine for a demo, not for production.
- **Downstream systems are mocked.** Slots are generated deterministically per centre, date and time.
- **Energy-based voice detection.** Use hold-to-talk in noisy rooms.
- **Hindi and Marathi share a script.** Spoken Marathi is identified by Saaras; typed Marathi is only recognised once the call is already in Marathi.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| "Microphone blocked" | Allow the microphone in the browser's site settings. The page must be on HTTPS or localhost |
| 403 from Sarvam | The key is wrong or missing in the server environment. Redeploy after adding it |
| 400 mentioning speaker | `SARVAM_TTS_SPEAKER` does not belong to `SARVAM_TTS_MODEL` |
| Turns time out | Keep `SARVAM_REASONING` off. Check the Sarvam status page |
| Agent interrupts itself | Turn off "Let me interrupt the agent", or use headphones |