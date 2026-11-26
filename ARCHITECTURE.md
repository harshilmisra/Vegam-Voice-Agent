# Architecture

The agent is a cascaded voice pipeline:

```
speech-to-text -> LLM with tools -> text-to-speech
```

It runs as one serverless function on Vercel, and all three model stages use Sarvam AI. The LLM handles conversation and decides what to do. Deterministic code does everything that must be exact: verification, the SKU-to-workshop check, slot availability, charges, and writes to downstream systems.

## System diagram

```mermaid
flowchart LR
  subgraph Browser["Browser (Next.js page)"]
    MIC["Mic + voice detection<br/>16 kHz WAV"]
    UI["Transcript, actions,<br/>records, WhatsApp preview"]
    PLAY["Audio player"]
    ST[("Call state<br/>held in browser")]
  end

  subgraph Fn["Vercel function /api/agent (Mumbai)"]
    ORCH["Turn orchestrator<br/>lib/agent.js"]
    LANG["Language policy<br/>language ID + script + stickiness"]
    TOOLS["14 tools<br/>lib/tools.js"]
    KB[("FAQ knowledge base<br/>keyword retrieval")]
    DATA[("Demo data<br/>customers, SKUs, centres")]
  end

  subgraph Sarvam["Sarvam AI"]
    STT["Saaras v3<br/>speech-to-text + language ID"]
    LLM["Sarvam-105B<br/>dialogue + tool calling"]
    TTS["Bulbul v3<br/>text-to-speech"]
  end

  subgraph Mock["Downstream systems (mocked as JSON)"]
    DMS["Dealer management system"]
    CRM["CRM: tickets, leads"]
    RSA["Roadside platform"]
    WA["WhatsApp Business"]
    CTI["Contact centre transfer"]
  end

  MIC -->|audio + state| ORCH
  ST --> ORCH
  ORCH --> STT
  STT --> LANG
  LANG --> LLM
  LLM <-->|tool calls and results| TOOLS
  TOOLS --> KB
  TOOLS --> DATA
  TOOLS --> DMS & CRM & RSA & WA & CTI
  LLM --> TTS
  ORCH -->|"NDJSON stream: events, audio, new state"| UI
  UI --> PLAY
```

## One turn, step by step (service booking example)

```mermaid
sequenceDiagram
  participant C as Caller (browser)
  participant A as /api/agent
  participant S as Saaras v3
  participant L as Sarvam-105B
  participant T as Tools
  participant B as Bulbul v3

  C->>A: WAV audio + call state
  A->>S: transcribe, language_code=unknown
  S-->>A: transcript, language, confidence
  A-->>C: transcript event
  A->>A: decide reply language
  A->>L: system prompt + history + tool schemas
  L-->>A: tool call find_nearest_centres
  par Filler line
    A->>B: "एक पल, मैं अभी चेक करती हूँ।"
    B-->>A: filler audio
  and Tool
    A->>T: find_nearest_centres
    T-->>A: centres, SKU check, recommendation
  end
  A-->>C: tool events + filler audio
  A->>L: history + tool result
  L-->>A: reply text
  A->>B: reply text, language from reply script
  B-->>A: reply audio
  A-->>C: reply, audio, new state, timings
```

## Which model does what

| Job | Model | Settings | Why |
| --- | --- | --- | --- |
| Speech-to-text and language ID | Saaras v3 (`saaras:v3`) | `language_code=unknown`, `mode=codemix` | Covers 22 Indian languages plus English. Returns the detected language with a confidence score. Code-mix mode keeps English words (service, model names, registration letters) in Latin script |
| Dialogue, reasoning, tool calling | Sarvam-105B (`sarvam-105b`) | Thinking off, temperature 0.3, OpenAI-style tools | Post-trained on Indian languages, including romanized and code-mixed input. Sarvam positions it for agentic tool use. Thinking off keeps each turn fast |
| Text-to-speech | Bulbul v3 (`bulbul:v3`, speaker `priya`) | Language taken from the reply's script, preprocessing on | 11 languages with one consistent voice across all of them. Reads code-mixed text |
| Business rules | No model (code) | | Slot math, workshop capability, verification and charges must be exact and auditable |
| FAQ retrieval | No model (weighted keyword search) | | 40 entries; no added latency or cost |

## Design choices

- **Tools enforce the process, not just the prompt.** Every booking tool refuses to write until `customer_confirmed` is true. Vehicle-specific tools refuse until `verify_caller` has succeeded. Each tool result carries a `next` hint so the model knows what to ask for.
- **Fewer LLM round trips.** The SKU-to-workshop check is folded into `find_nearest_centres`, and tools default to the verified vehicle and the last pincode. A booking takes fewer model calls, which is where most latency goes.
- **No dead air.** On the first tool call of a turn, a short filler line is synthesised in the caller's language, in parallel with the tool and the next model call.
- **Language policy** (`lib/lang.js`):
  - Switch to an Indian language when Saaras's language ID agrees with the transcript's script, with confidence of at least 0.5 and two or more words.
  - Switch to English only on three or more Latin-script words with confidence of at least 0.7.
  - A clear non-Latin script overrides a low-confidence language ID.
  - Otherwise stay in the current language, so "haan" or "ok" never flips it and Hinglish stays Hindi.
  - When the caller explicitly asks for another language, the model replies in it, and the reply's script sets the voice language.
- **Privacy.** No vehicle or customer details are spoken before verification. A vehicle registered to another number needs the last four digits of the registered mobile. Roadside help skips verification, because the driver may not be the owner.
- **Serverless-friendly.** Each turn is one HTTP request streaming newline-delimited JSON events. Call state travels with the request, so nothing is stored on the server.

## Alternatives considered

### Overall pipeline

| Option | Pros | Cons |
| --- | --- | --- |
| **Cascaded STT, LLM, TTS (chosen)** | Best-in-class Indic models at each stage. Full control over language policy, tool calls and logging. Every step is visible in the UI | Slower than speech-to-speech. Needs its own voice detection and turn-taking |
| Native speech-to-speech models (e.g. OpenAI Realtime, Gemini Live) | Lowest latency; natural prosody and interruptions handled by the model; a single API | Quality across Indian languages and accents varies by language. Less control over wording and language switching; harder to audit. Needed keys not available for this build |
| Managed voice-agent platforms (e.g. Sarvam's own Samvaad, Vapi, Retell) | Telephony, streaming, interruption handling and analytics out of the box; fastest path to production | Less control over orchestration, per-minute platform fees, vendor lock-in. Business tools still need building |
| Open-source real-time frameworks (e.g. Pipecat, LiveKit Agents) | Streaming pipelines, WebRTC and phone (SIP) support, interruption handling; can still use Sarvam models | Needs a long-running server rather than serverless functions; more operations work |

### Speech-to-text

| Option | Pros | Cons |
| --- | --- | --- |
| **Saaras v3 (chosen)** | Automatic language ID with confidence, code-mix mode, 23 languages | Real-time REST is capped at 30 seconds per request (fine per turn). Lower latency needs its WebSocket streaming mode |
| Saaras v4 | Newer; adds global English; same request format, so it is an environment-variable change | Not yet measured on this demo's scenarios |
| Global STT services (Google, Azure, Deepgram, Whisper) | Mature streaming, large ecosystems | Typically weaker on code-mixed Indian speech and on language ID across Indian languages |
| Self-hosted open models (e.g. AI4Bharat IndicConformer) | Data stays in-house; no per-minute cost | GPU operations; needs separate language ID and punctuation |

### LLM

| Option | Pros | Cons |
| --- | --- | --- |
| **Sarvam-105B, thinking off (chosen)** | Indic-native, tool calling, same key and vendor as the speech models | Large model, so each round adds noticeable latency. May return several tool calls at once (the loop handles this) |
| `sarvam-105b-conversations` | Post-trained for voice agents and colloquial replies | 32K context and the v1 endpoint only. Sarvam positions it for dialogue rather than tool use, so test tool reliability before switching |
| Open-weight models on Sarvam's v2 API (e.g. Gemma 4, GLM, DeepSeek) | More speed and cost options on the same key | Indic fluency varies by model; needs v2 endpoint wiring |
| Frontier models (Claude, GPT, Gemini) | Strongest instruction following on long multi-step flows | Separate vendor and key, higher cost. Colloquial quality varies by language |

### Text-to-speech

| Option | Pros | Cons |
| --- | --- | --- |
| **Bulbul v3 (chosen)** | 37 voices, 11 languages, code-mixed text, one voice across languages | Not Sarvam's newest TTS model |
| Bulbul v4-flash | 200+ personas, including customer-care and automobile styles (e.g. `simran_hi_automobile`) | Personas are tied to a language, so the speaker must change with the language; more configuration |
| Global TTS services (ElevenLabs, Google, Azure) | Expressive voices, voice cloning | Pronunciation of code-mixed Indic text varies; another vendor |
| Self-hosted open models (e.g. AI4Bharat Indic Parler-TTS) | Runs in-house | GPU operations and latency tuning |

### Transport, language policy, state and knowledge

| Choice | Chosen | Main alternative | Trade-off |
| --- | --- | --- | --- |
| Transport | REST per turn, events streamed as NDJSON | WebSocket streaming STT and TTS | Streaming starts speaking after the first sentence, but needs a persistent server |
| Language switching | Language ID + script + stickiness rules | Let the LLM decide, or an IVR language menu | The LLM alone drifts toward English; a menu cannot handle mid-call switches |
| Call state | Held in the browser | Server session store (Redis or KV) | Browser state is simple and stateless, but can be tampered with |
| Knowledge retrieval | Weighted keywords | Embeddings with a reranker | Keywords are enough for 40 entries; embeddings matter once the KB is large |

## Latency

Every agent reply in the UI shows measured times for speech-to-text, the LLM (with tool-call count), text-to-speech and the total. A booking step usually needs two LLM rounds (tool call, then reply), so LLM time dominates.

Already in place:
- function region next to Sarvam
- thinking off
- merged SKU check
- filler audio while tools run

Next steps, in order of impact:
1. Stream TTS sentence by sentence.
2. Use WebSocket STT with server-side end-of-speech detection.
3. Route simple turns to a smaller model.

Measured on this deployment (fill in from test calls):

| Turn type | LLM rounds | Speech-to-text | LLM total | Voice | Total |
| --- | --- | --- | --- | --- | --- |
| FAQ answer | | | | | |
| Booking step with slot check | | | | | |
| Plain reply, no tools | | | | | |

## From demo to production

1. **Telephony.** Connect a SIP or Exotel line, or use Sarvam Samvaad, so the real caller ID drives verification. Tune for 8 kHz phone audio.
2. **Streaming runtime.** Move to a persistent service with WebSocket STT and TTS and true interruption handling.
3. **Real integrations.** Dealer system slot API, CRM tickets and leads, roadside dispatch, approved WhatsApp Business templates per language.
4. **Server-side session store,** and idempotent booking writes keyed by call ID.
5. **Knowledge.** OEM-approved content, embedding retrieval, and content versioning.
6. **Compliance.** Call-recording consent, obligations under India's Digital Personal Data Protection Act 2023, PII redaction in logs, rate limiting.
7. **Quality.** A scripted scenario suite per language, speech-to-text error rates on real call audio, and dashboards for containment, transfer rate and booking completion.