'use client';

import { useEffect, useRef, useState } from 'react';
import { createAudioEngine, readNdjson } from '../lib/audio-client';
import { LANGS } from '../lib/lang';

const TOOL_LABELS = {
  verify_caller: 'Verify caller',
  find_nearest_centres: 'Nearest centre and SKU check',
  get_available_slots: 'Check slots',
  book_service: 'Book service',
  book_test_drive: 'Book test drive',
  raise_complaint: 'Raise complaint ticket',
  book_engineer_visit: 'Book engineer visit',
  request_roadside_assistance: 'Dispatch roadside help',
  search_knowledge_base: 'Search FAQ',
  check_request_status: 'Check request status',
  modify_booking: 'Change booking',
  send_whatsapp_info: 'Send WhatsApp info',
  transfer_to_human: 'Transfer to executive',
  end_call: 'Close call',
};

const SYSTEM_NAMES = { DMS: 'Dealer management system', CRM: 'CRM', RSA: 'Roadside platform', CTI: 'Contact centre' };

const GOOD = new Set(['VERIFIED', 'PHONE_MATCHED', 'OK', 'AVAILABLE', 'BOOKED', 'TICKET_CREATED', 'DISPATCHED', 'SENT', 'FOUND', 'TRANSFERRING', 'ENDED', 'CANCELLED', 'RESCHEDULED']);

const PHASES = {
  idle: { label: 'Ready to call', lamp: '' },
  connecting: { label: 'Connecting', lamp: 'amber' },
  listening: { label: 'Listening', lamp: 'green' },
  hearing: { label: 'Hearing you', lamp: 'green' },
  thinking: { label: 'Working on it', lamp: 'blink' },
  speaking: { label: 'Agent speaking', lamp: 'blue' },
  transferred: { label: 'Transferred to an executive', lamp: 'blue' },
  ended: { label: 'Call ended', lamp: 'red' },
};
const LIVE = new Set(['listening', 'hearing', 'thinking', 'speaking']);

const SCENARIOS = [
  { label: 'Book a service (Hindi)', lang: 'hi-IN', text: 'मेरी गाड़ी की सर्विस बुक करनी है, शनिवार सुबह 10 बजे।' },
  { label: 'Home test drive (English)', lang: 'en-IN', text: 'I want a home test drive of the Nova EV this weekend.' },
  { label: 'Car not starting (Hinglish)', lang: 'en-IN', text: 'Meri car start nahi ho rahi, dashboard ki lights bhi dim hain.' },
  { label: 'Flat tyre on the highway (Tamil)', lang: 'ta-IN', text: 'என் கார் டயர் பஞ்சர் ஆகிவிட்டது, நான் ஹைவேயில் இருக்கிறேன்.' },
  { label: 'AC complaint (Telugu)', lang: 'te-IN', text: 'సర్వీస్ తర్వాత నా కారు AC సరిగ్గా పనిచేయడం లేదు, కంప్లైంట్ ఇవ్వాలి.' },
  { label: 'Bluetooth help (Marathi)', lang: 'mr-IN', text: 'माझा फोन कारला ब्लूटूथने कसा जोडायचा?' },
  { label: 'EV not charging (Kannada)', lang: 'kn-IN', text: 'ನನ್ನ ನೋವಾ EV ಚಾರ್ಜ್ ಆಗುತ್ತಿಲ್ಲ, ಏನು ಮಾಡಬೇಕು?' },
  { label: 'Ask for a person (Hindi)', lang: 'hi-IN', text: 'मुझे किसी executive से बात करनी है।' },
];

// ---------- helpers ----------

const htmlLang = (code) => (code ? (code.startsWith('od') ? 'or' : code.slice(0, 2)) : undefined);
const secs = (ms) => `${(ms / 1000).toFixed(1)} s`;
const clock = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
const prettyStatus = (s) => (s ? s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, ' ') : '');

function tone(status) {
  if (!status) return 'run';
  if (GOOD.has(status)) return 'ok';
  if (/NEEDS|PROBABLE|CHARGES|REQUIRED|UNAVAILABLE|CLOSED|FULLY|NONE_FOUND|NO_MATCH|PHONE_NOT|OTHER_NUMBER/.test(status)) return 'wait';
  return 'bad';
}

function plate(reg) {
  const m = /^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{1,4})$/.exec(reg || '');
  return m ? [m[1], m[2], m[3], m[4]].filter(Boolean).join(' ') : reg;
}

function argSummary(args) {
  return Object.entries(args || {})
    .filter(([k, v]) => v !== '' && v != null && k !== 'customer_confirmed')
    .slice(0, 3)
    .map(([k, v]) => `${k.replace(/_/g, ' ')}: ${typeof v === 'object' ? JSON.stringify(v) : v}`)
    .join(', ');
}

function timingLine(t) {
  const parts = [];
  if (t.stt_ms != null) parts.push(`speech-to-text ${secs(t.stt_ms)}`);
  if (t.llm_ms != null) parts.push(`LLM ${secs(t.llm_ms)}${t.tool_calls ? ` with ${t.tool_calls} tool call${t.tool_calls > 1 ? 's' : ''}` : ''}`);
  if (t.tts_ms != null) parts.push(`voice ${secs(t.tts_ms)}`);
  if (t.total_ms != null) parts.push(`total ${secs(t.total_ms)}`);
  const s = parts.join(', ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// Used when the microphone is blocked: plays agent audio, takes typed input only.
function createPlaybackOnlyEngine() {
  let queue = Promise.resolve();
  let current = null;
  let gen = 0;
  return {
    setMode() {}, setListening() {}, setBargeIn() {}, pttStart() {}, pttStop() {},
    play(b64) {
      const g = gen;
      queue = queue.then(() => new Promise((resolve) => {
        if (g !== gen || !b64) return resolve();
        const a = new Audio(`data:audio/wav;base64,${b64}`);
        current = a;
        a.onended = a.onerror = () => { current = null; resolve(); };
        a.play().catch(() => { current = null; resolve(); });
      }));
      return queue;
    },
    stopPlayback() { gen++; if (current) { current.pause(); current = null; } },
    isPlaying() { return Boolean(current); },
    idle() { return queue; },
    async close() { this.stopPlayback(); },
  };
}

// ---------- page ----------

export default function Home() {
  const [config, setConfig] = useState(null);
  const [callerSel, setCallerSel] = useState('');
  const [customPhone, setCustomPhone] = useState('');
  const [passcode, setPasscode] = useState('');
  const [mode, setMode] = useState('auto');
  const [bargeIn, setBargeIn] = useState(false);
  const [phase, setPhase] = useState('idle');
  const [micOk, setMicOk] = useState(true);
  const [messages, setMessages] = useState([]);
  const [actions, setActions] = useState([]);
  const [records, setRecords] = useState([]);
  const [whatsapp, setWhatsapp] = useState([]);
  const [callState, setCallState] = useState(null);
  const [lang, setLang] = useState('hi-IN');
  const [handoff, setHandoff] = useState(null);
  const [tab, setTab] = useState('actions');
  const [draft, setDraft] = useState('');
  const [level, setLevel] = useState(0);
  const [startedAt, setStartedAt] = useState(null);
  const [endedAt, setEndedAt] = useState(null);
  const [now, setNow] = useState(0);
  const [notice, setNotice] = useState(null);

  const engineRef = useRef(null);
  const stateRef = useRef(null);
  const busyRef = useRef(false);
  const activeRef = useRef(false);
  const endRef = useRef(null);
  const abortRef = useRef(null);
  const playGen = useRef(0);
  const seq = useRef(0);
  const levelRef = useRef(0);
  const modeRef = useRef(mode);
  const passRef = useRef('');
  const handlers = useRef({});
  const scrollRef = useRef(null);

  const live = LIVE.has(phase);
  const nextId = () => ++seq.current;
  const addMsg = (m) => setMessages((ms) => [...ms, { id: nextId(), ...m }]);

  useEffect(() => { modeRef.current = mode; engineRef.current?.setMode(mode); }, [mode]);
  useEffect(() => { engineRef.current?.setBargeIn(bargeIn); }, [bargeIn]);
  useEffect(() => { passRef.current = passcode; }, [passcode]);

  useEffect(() => {
    fetch('/api/agent')
      .then((r) => r.json())
      .then((c) => { setConfig(c); setCallerSel(c.callers?.[0]?.phone || 'custom'); })
      .catch(() => setNotice('Could not load demo settings. Check that the app deployed correctly.'));
    return () => { engineRef.current?.close(); };
  }, []);

  useEffect(() => {
    if (!live) return undefined;
    const t = setInterval(() => { setLevel(levelRef.current); setNow(Date.now()); }, 100);
    return () => clearInterval(t);
  }, [live]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, handoff, phase]);

  // ---------- call flow ----------

  function afterPlayback() {
    const g = ++playGen.current;
    const engine = engineRef.current;
    if (!engine) return;
    engine.idle().then(() => {
      if (g === playGen.current && activeRef.current && !busyRef.current) setPhase('listening');
    });
  }

  async function finishCall(kind, letAudioFinish) {
    activeRef.current = false;
    playGen.current++;
    const engine = engineRef.current;
    engineRef.current = null;
    if (engine) {
      engine.setListening(false);
      if (letAudioFinish) await engine.idle();
      else engine.stopPlayback();
      await engine.close();
    }
    setEndedAt(Date.now());
    setPhase(kind === 'transferred' ? 'transferred' : 'ended');
  }

  function hangUp() {
    abortRef.current?.abort();
    finishCall('ended', false);
  }

  async function startCall() {
    if (activeRef.current || phase === 'connecting') return;
    const phone = callerSel === 'custom' ? customPhone : callerSel;
    setNotice(null);
    setMessages([]); setActions([]); setRecords([]); setWhatsapp([]);
    setHandoff(null); setCallState(null); setLang('hi-IN'); setEndedAt(null); setStartedAt(null);
    stateRef.current = null; endRef.current = null; busyRef.current = false;
    setPhase('connecting');

    // Created inside the click so browsers allow audio playback.
    let engine;
    let mic = true;
    try {
      engine = await createAudioEngine({
        onUtterance: (b64) => handlers.current.utterance(b64),
        onSpeechStart: () => handlers.current.speechStart(),
        onSpeechCancel: () => handlers.current.speechCancel(),
        onBargeIn: () => handlers.current.bargeIn(),
        onLevel: (rms) => { levelRef.current = rms; },
      });
    } catch {
      engine = createPlaybackOnlyEngine();
      mic = false;
    }
    setMicOk(mic);
    engine.setMode(modeRef.current);
    engine.setBargeIn(bargeIn);

    let data;
    try {
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'start', caller_phone: phone, passcode: passRef.current }),
      });
      data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Could not start the call (status ${res.status}).`);
    } catch (e) {
      await engine.close();
      setNotice(e.message);
      setPhase('idle');
      return;
    }

    engineRef.current = engine;
    activeRef.current = true;
    stateRef.current = data.state;
    setCallState(data.state);
    setLang(data.lang || 'hi-IN');
    setStartedAt(Date.now());
    setNow(Date.now());
    if (!mic) addMsg({ role: 'system', tone: 'warn', text: 'Microphone blocked, so this call runs on typed messages. Allow mic access and start a new call to talk.' });
    addMsg({ role: 'agent', text: data.text, lang: data.lang });
    if (data.warning) addMsg({ role: 'system', tone: 'warn', text: data.warning });
    if (data.audio?.b64) {
      setPhase('speaking');
      engine.play(data.audio.b64);
    } else {
      setPhase('listening');
    }
    engine.setListening(true);
    afterPlayback();
  }

  async function sendTurn(payload) {
    if (!activeRef.current || busyRef.current || !stateRef.current) return;
    busyRef.current = true;
    const engine = engineRef.current;
    engine?.setListening(false);
    playGen.current++;
    setPhase('thinking');

    const callerId = nextId();
    setMessages((ms) => [...ms, { id: callerId, role: 'caller', text: payload.text || '', pending: !payload.text }]);
    let agentId = null;
    let turnLang = stateRef.current.lang;

    const onEvent = (ev) => {
      switch (ev.type) {
        case 'transcript':
          setMessages((ms) => ms.map((m) => (m.id === callerId
            ? { ...m, text: ev.text || 'No speech detected', empty: !ev.text, pending: false, lang: ev.detected_lang, prob: ev.probability }
            : m)));
          break;
        case 'lang':
          turnLang = ev.to;
          setLang(ev.to);
          addMsg({ role: 'system', text: `Switched from ${LANGS[ev.from]?.name || ev.from} to ${LANGS[ev.to]?.name || ev.to}${ev.reason === 'agent_reply' ? " at the caller's request" : ''}.` });
          break;
        case 'tool_start':
          setActions((a) => [...a, { key: nextId(), callId: ev.id, name: ev.name, args: ev.args, running: true, turn: (stateRef.current?.turns || 0) + 1 }]);
          break;
        case 'tool_result':
          setActions((a) => a.map((x) => (x.callId === ev.id && x.running ? { ...x, running: false, result: ev.result, ms: ev.ms } : x)));
          break;
        case 'record':
          setRecords((r) => [...r, { key: nextId(), ...ev }]);
          break;
        case 'whatsapp':
          setWhatsapp((w) => [...w, { key: nextId(), ...ev }]);
          break;
        case 'handoff':
          setHandoff(ev);
          endRef.current = 'transferred';
          break;
        case 'end_call':
          if (!endRef.current) endRef.current = 'ended';
          break;
        case 'filler_audio':
          addMsg({ role: 'agent', text: ev.text, lang: turnLang, filler: true });
          if (ev.b64 && engine) {
            setPhase('speaking');
            engine.play(ev.b64).then(() => {
              if (busyRef.current && activeRef.current && !engine.isPlaying()) setPhase('thinking');
            });
          }
          break;
        case 'reply':
          agentId = nextId();
          setMessages((ms) => [...ms, { id: agentId, role: 'agent', text: ev.text, lang: ev.lang }]);
          break;
        case 'audio':
          if (ev.b64 && engine) { setPhase('speaking'); engine.play(ev.b64); }
          break;
        case 'warning':
          addMsg({ role: 'system', tone: 'warn', text: ev.message });
          break;
        case 'error':
          addMsg({ role: 'system', tone: 'error', text: ev.message });
          break;
        case 'state':
          stateRef.current = ev.state;
          setCallState(ev.state);
          break;
        case 'done':
          if (agentId) {
            const id = agentId;
            setMessages((ms) => ms.map((m) => (m.id === id ? { ...m, timings: ev.timings } : m)));
          }
          break;
        default:
      }
    };

    const ac = new AbortController();
    abortRef.current = ac;
    try {
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'turn', state: stateRef.current, passcode: passRef.current, ...payload }),
        signal: ac.signal,
      });
      if (!res.ok || !res.body) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || `The turn failed with status ${res.status}. Try again.`);
      }
      await readNdjson(res, onEvent);
    } catch (e) {
      if (e.name !== 'AbortError') {
        setMessages((ms) => ms.filter((m) => !(m.id === callerId && m.pending)));
        addMsg({ role: 'system', tone: 'error', text: e.message || 'The turn failed. Try again.' });
      }
    } finally {
      busyRef.current = false;
    }

    if (!activeRef.current) return;
    if (endRef.current) {
      finishCall(endRef.current, true);
      return;
    }
    engine?.setListening(true);
    afterPlayback();
  }

  handlers.current = {
    utterance: (b64) => sendTurn({ audio_b64: b64 }),
    speechStart: () => { if (activeRef.current && !busyRef.current) setPhase('hearing'); },
    speechCancel: () => { if (activeRef.current && !busyRef.current) setPhase('listening'); },
    bargeIn: () => { playGen.current++; addMsg({ role: 'system', text: 'You interrupted the agent.' }); },
  };

  function submitDraft(e) {
    e.preventDefault();
    const t = draft.trim();
    if (!t) return;
    sendTurn({ text: t });
    setDraft('');
  }

  function copyJson(obj) {
    navigator.clipboard?.writeText(JSON.stringify(obj, null, 2)).catch(() => {});
  }

  function downloadLog() {
    const { history, ...finalState } = stateRef.current || {};
    const log = {
      call_id: finalState.call_id,
      exported_at: new Date().toISOString(),
      transcript: messages.map(({ role, text, lang: l, filler, timings }) => ({ role, text, lang: l, filler: Boolean(filler), timings })),
      actions: actions.map(({ turn, name, args, result, ms }) => ({ turn, name, args, result, ms })),
      records: records.map(({ system, action, at, payload }) => ({ system, action, at, payload })),
      whatsapp: whatsapp.map(({ to, template, body, at }) => ({ to, template, body, at })),
      handoff,
      final_state: finalState,
      llm_messages: history,
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(log, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${finalState.call_id || 'call'}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  // ---------- render ----------

  const used = new Set([...(callState?.langs_used || []), lang]);
  const verified = callState?.verified;
  const showSetup = !live && phase !== 'connecting';
  const callOver = phase === 'ended' || phase === 'transferred';
  const statusText = phase === 'listening' && mode === 'ptt' ? 'Hold the button and speak' : PHASES[phase].label;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand"><strong>Vegam Motors</strong> customer care voice agent</div>
        <p className="disclaimer">Demo. The brand, customers, cars, prices and bookings are fictional.</p>
      </header>

      {notice && <div className="notice" role="alert">{notice}</div>}
      {config && !config.key_configured && (
        <div className="notice" role="alert">
          The server has no SARVAM_API_KEY. Add it in Vercel under Settings, Environment Variables, then redeploy.
        </div>
      )}

      <main className="console">
        {/* ---------- call panel ---------- */}
        <section className="col callpanel" aria-label="Call controls">
          <div className="lang-now">
            <div className="lang-native" key={lang} lang={htmlLang(lang)}>{LANGS[lang]?.native}</div>
            <div className="lang-english">
              {phase === 'idle' ? 'The agent opens in Hindi and follows the caller' : `Speaking ${LANGS[lang]?.name}`}
            </div>
            <ul className="lang-strip" aria-label="Supported languages">
              {Object.entries(LANGS).map(([code, L]) => (
                <li
                  key={code}
                  lang={htmlLang(code)}
                  title={L.name}
                  className={`lang-chip${used.has(code) && phase !== 'idle' ? ' used' : ''}${code === lang ? ' current' : ''}`}
                >
                  {L.native}
                </li>
              ))}
            </ul>
          </div>

          <div className="status-row">
            <span className={`lamp ${PHASES[phase].lamp}`} aria-hidden="true" />
            <span className="status-text" aria-live="polite">{statusText}</span>
            {startedAt && <span className="timer">{clock((endedAt || now) - startedAt)}</span>}
          </div>
          {live && micOk && (
            <div className="meter" aria-hidden="true">
              <span style={{ width: `${Math.min(100, Math.round(level * 600))}%` }} />
            </div>
          )}

          {verified ? (
            <div className="vehicle">
              <div className="plate" aria-label={`Verified vehicle ${verified.registration_number}`}>
                <span className="ind">IND</span>
                <span className="num">{plate(verified.registration_number)}</span>
              </div>
              <div className="vehicle-owner">Verified owner: {verified.name}</div>
            </div>
          ) : live ? (
            <div className="vehicle pending">Caller not verified yet</div>
          ) : null}

          {showSetup ? (
            <div className="setup">
              <label className="field">
                <span>Calling from</span>
                <select value={callerSel} onChange={(e) => setCallerSel(e.target.value)} disabled={!config}>
                  {config?.callers?.map((c) => (
                    <option key={c.phone} value={c.phone}>{c.label}</option>
                  ))}
                  <option value="custom">Another number (not a customer)</option>
                </select>
              </label>
              {callerSel === 'custom' && (
                <label className="field">
                  <span>Mobile number</span>
                  <input inputMode="numeric" autoComplete="off" placeholder="10-digit mobile" value={customPhone} onChange={(e) => setCustomPhone(e.target.value)} />
                </label>
              )}
              {config?.passcode_required && (
                <label className="field">
                  <span>Demo passcode</span>
                  <input type="password" value={passcode} onChange={(e) => setPasscode(e.target.value)} />
                </label>
              )}
            </div>
          ) : null}

          <fieldset className="field modes">
            <legend>How you talk</legend>
            <label><input type="radio" name="mode" checked={mode === 'auto'} onChange={() => setMode('auto')} /> Hands-free</label>
            <label><input type="radio" name="mode" checked={mode === 'ptt'} onChange={() => setMode('ptt')} /> Hold to talk</label>
            <label className="check">
              <input type="checkbox" checked={bargeIn} disabled={mode === 'ptt'} onChange={(e) => setBargeIn(e.target.checked)} />
              Let me interrupt the agent (use headphones)
            </label>
          </fieldset>

          {showSetup ? (
            <button type="button" className="callbtn start" onClick={startCall} disabled={!config || !config.key_configured}>
              {callOver ? 'Start a new call' : 'Start call'}
            </button>
          ) : (
            <button type="button" className="callbtn end" onClick={hangUp} disabled={phase === 'connecting'}>
              {phase === 'connecting' ? 'Connecting' : 'End call'}
            </button>
          )}

          {live && mode === 'ptt' && micOk && (
            <button
              type="button"
              className="ptt"
              disabled={phase === 'thinking'}
              onPointerDown={(e) => { e.preventDefault(); engineRef.current?.pttStart(); }}
              onPointerUp={() => engineRef.current?.pttStop()}
              onPointerLeave={() => engineRef.current?.pttStop()}
              onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); engineRef.current?.pttStart(); } }}
              onKeyUp={(e) => { if (e.key === ' ' || e.key === 'Enter') engineRef.current?.pttStop(); }}
            >
              Hold to talk
            </button>
          )}
          {live && !micOk && <p className="mic-note">No microphone. Type below, or tap an example.</p>}

          <div className="tryline">
            <h2>Try saying</h2>
            <p className="hint">Say these out loud, or tap one during a call to send it as text.</p>
            <ul className="chips">
              {SCENARIOS.map((s) => (
                <li key={s.label}>
                  <button type="button" className="chip" disabled={!live || phase === 'thinking'} onClick={() => sendTurn({ text: s.text })}>
                    <span className="chip-label">{s.label}</span>
                    <span className="chip-text" lang={htmlLang(s.lang)}>{s.text}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ---------- conversation ---------- */}
        <section className="col conversation" aria-label="Conversation">
          <div className="transcript" ref={scrollRef}>
            {messages.length === 0 && (
              <div className="empty">
                <strong>Pick a caller and start the call.</strong>
                The agent greets in Hindi, then switches to whichever language the caller speaks.
              </div>
            )}
            {messages.map((m) => (m.role === 'system' ? (
              <p key={m.id} className={`sysline ${m.tone || ''}`}>{m.text}</p>
            ) : (
              <div key={m.id} className={`msg ${m.role}${m.filler ? ' filler' : ''}${m.pending ? ' pending' : ''}`}>
                <div className="who">
                  {m.role === 'agent' ? (m.filler ? 'Priya, while checking' : 'Priya (AI agent)') : 'Caller'}
                  {m.lang && LANGS[m.lang] ? `, ${LANGS[m.lang].name}` : ''}
                  {m.prob != null ? ` (${Math.round(m.prob * 100)}% confidence)` : ''}
                </div>
                <div className="bubble" lang={htmlLang(m.lang)}>{m.pending ? 'Transcribing...' : m.text}</div>
                {m.timings && <div className="meta">{timingLine(m.timings)}</div>}
              </div>
            )))}
          </div>

          {handoff && (
            <div className="banner handoff" role="status">
              <strong>Transferred to {handoff.department}.</strong> Estimated wait {handoff.est_wait_sec} seconds. The executive sees this summary:
              <blockquote>{handoff.context?.summary}</blockquote>
            </div>
          )}
          {callOver && (
            <div className="banner ended">
              <span>{phase === 'transferred' ? 'The AI part of this call is over.' : 'Call ended.'}</span>
              <button type="button" className="btn-quiet" onClick={downloadLog}>Download call log</button>
            </div>
          )}

          <form className="composer" onSubmit={submitDraft}>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={live ? 'Type what the caller says' : 'Start a call to type'}
              aria-label="Type a message to the agent"
              disabled={!live}
            />
            <button type="submit" disabled={!live || !draft.trim() || phase === 'thinking'}>Send</button>
          </form>
        </section>

        {/* ---------- back office ---------- */}
        <section className="col backoffice" aria-label="What the agent did">
          <div className="tabs" role="tablist" aria-label="Back-office views">
            {[['actions', 'Actions', actions.length], ['records', 'System records', records.length], ['whatsapp', 'WhatsApp', whatsapp.length]].map(([id, label, n]) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={`tab-${id}`}
                aria-controls={`panel-${id}`}
                aria-selected={tab === id}
                className="tab"
                onClick={() => setTab(id)}
              >
                {label}
                {n ? <span className="count">{n}</span> : null}
              </button>
            ))}
          </div>

          <div className="tabpanel" role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
            {tab === 'actions' && (actions.length === 0 ? (
              <p className="empty-small">Every tool the agent calls shows up here with its inputs and result. Open one to see the JSON.</p>
            ) : (
              <ol className="actions">
                {actions.map((a) => {
                  const st = a.result?.status;
                  const t = a.running ? 'run' : tone(st);
                  return (
                    <li key={a.key} className="action">
                      <details>
                        <summary>
                          <span className="action-name">{TOOL_LABELS[a.name] || a.name}</span>
                          <span className={`tag ${t}`}>{a.running ? 'Running' : prettyStatus(st)}</span>
                          <span className="action-args">{argSummary(a.args) || 'No inputs'}</span>
                          <span className="action-turn">Turn {a.turn}{a.ms != null ? `, ${a.ms} ms` : ''}</span>
                        </summary>
                        <pre className="json">{JSON.stringify({ input: a.args, output: a.result }, null, 2)}</pre>
                      </details>
                    </li>
                  );
                })}
              </ol>
            ))}

            {tab === 'records' && (records.length === 0 ? (
              <p className="empty-small">Bookings, tickets, roadside cases and transfers are written here as the JSON the internal systems would receive.</p>
            ) : (
              <ul className="records">
                {records.map((r) => (
                  <li key={r.key} className="record">
                    <div className="record-head">
                      <span className="sys">{SYSTEM_NAMES[r.system] || r.system}</span>
                      <span className="rec-action">{prettyStatus(r.action)}</span>
                      <button type="button" className="btn-quiet small" onClick={() => copyJson(r.payload)}>Copy JSON</button>
                    </div>
                    <pre className="json">{JSON.stringify(r.payload, null, 2)}</pre>
                  </li>
                ))}
              </ul>
            ))}

            {tab === 'whatsapp' && (
              <div className="wa">
                <div className="wa-head">
                  <span className="wa-avatar" aria-hidden="true">V</span>
                  <div>
                    <strong>Vegam Motors</strong>
                    <div className="wa-sub">Preview of messages to {whatsapp[0]?.to || 'the caller'}</div>
                  </div>
                </div>
                {whatsapp.length === 0 ? (
                  <p className="empty-small">Confirmations and info the agent sends on WhatsApp appear here.</p>
                ) : whatsapp.map((w) => (
                  <div key={w.key} className="wa-msg">
                    <div className="wa-body">{w.body}</div>
                    <div className="wa-time">
                      {new Date(w.at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}, template {w.template}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}