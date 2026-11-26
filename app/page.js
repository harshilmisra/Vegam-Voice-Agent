'use client';

import { useEffect, useRef, useState } from 'react';
import { createAudioEngine, readNdjson } from '../lib/audio-client';
import { LANGS } from '../lib/lang';
import { CUSTOMERS, SKUS, formatPhone } from '../lib/data';
import { QUICK_PHRASES, plateText } from '../lib/scenarios';
import DemoGuide from './DemoGuide';

const TOOL_LABELS = {
  verify_caller: 'Caller verification',
  find_nearest_centres: 'Centre and vehicle check',
  get_available_slots: 'Slot check',
  book_service: 'Service booking',
  book_test_drive: 'Test drive booking',
  raise_complaint: 'Complaint ticket',
  book_engineer_visit: 'Engineer visit',
  request_roadside_assistance: 'Roadside dispatch',
  search_knowledge_base: 'FAQ search',
  check_request_status: 'Status check',
  modify_booking: 'Booking change',
  send_whatsapp_info: 'WhatsApp info',
  transfer_to_human: 'Transfer to executive',
  end_call: 'Call wrap-up',
};

const SYSTEM_NAMES = { DMS: 'Dealer system', CRM: 'CRM', RSA: 'Roadside platform', CTI: 'Contact centre' };

const GOOD = new Set(['VERIFIED', 'PHONE_MATCHED', 'OK', 'AVAILABLE', 'BOOKED', 'TICKET_CREATED', 'DISPATCHED', 'SENT', 'FOUND', 'TRANSFERRING', 'ENDED', 'CANCELLED', 'RESCHEDULED']);

const PHASE_LABEL = {
  idle: 'Ready to call',
  connecting: 'Connecting',
  listening: 'Listening',
  hearing: 'Hearing you',
  thinking: 'Working on it',
  speaking: 'Priya is speaking',
  transferred: 'Handed to an executive',
  ended: 'Call ended',
};
const LIVE = new Set(['listening', 'hearing', 'thinking', 'speaking']);

// ---------- helpers ----------

const htmlLang = (code) => (code ? (code.startsWith('od') ? 'or' : code.slice(0, 2)) : undefined);
const secs = (ms) => `${(ms / 1000).toFixed(1)} s`;
const clock = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
const prettyStatus = (s) => (s ? s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, ' ') : '');
const recordRef = (p = {}) => p.booking_id || p.test_drive_id || p.visit_id || p.ticket_id || p.case_id || p.callback_id || null;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function tone(status) {
  if (!status) return 'run';
  if (GOOD.has(status)) return 'ok';
  if (/NEEDS|PROBABLE|CHARGES|REQUIRED|UNAVAILABLE|CLOSED|FULLY|NONE_FOUND|NO_MATCH|PHONE_NOT|OTHER_NUMBER/.test(status)) return 'wait';
  return 'bad';
}

function argSummary(args) {
  return Object.entries(args || {})
    .filter(([k, v]) => v !== '' && v != null && k !== 'customer_confirmed')
    .slice(0, 3)
    .map(([k, v]) => `${k.replace(/_/g, ' ')}: ${typeof v === 'object' ? JSON.stringify(v) : v}`)
    .join(', ');
}

function timingChips(t) {
  const out = [];
  if (t.stt_ms != null) out.push(`Heard in ${secs(t.stt_ms)}`);
  if (t.llm_ms != null) out.push(`Thought for ${secs(t.llm_ms)}`);
  if (t.tool_calls) out.push(plural(t.tool_calls, 'action'));
  if (t.tts_ms != null) out.push(`Voiced in ${secs(t.tts_ms)}`);
  if (t.total_ms != null) out.push(`Total ${secs(t.total_ms)}`);
  return out;
}

function outcomeSentence(records, whatsapp) {
  const count = (action) => records.filter((r) => r.action === action).length;
  const parts = [];
  const add = (n, word) => { if (n) parts.push(plural(n, word)); };
  add(count('CREATE_SERVICE_BOOKING'), 'service booking');
  add(count('CREATE_TEST_DRIVE'), 'test drive');
  add(count('CREATE_DOORSTEP_VISIT'), 'engineer visit');
  add(count('CREATE_TICKET'), 'complaint ticket');
  add(count('CREATE_RSA_CASE'), 'roadside case');
  add(whatsapp.length, 'WhatsApp message');
  if (!parts.length) return 'No bookings, tickets or messages were created.';
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0];
  return `Created ${list}.`;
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

// ---------- small components ----------

function Orb({ phase, level }) {
  const reactive = phase === 'listening' || phase === 'hearing';
  const scale = reactive ? 1 + Math.min(0.32, level * 4) : 1;
  return (
    <div className={`orb orb-${phase}`} aria-hidden="true">
      <span className="orb-ring orb-ring-1" />
      <span className="orb-ring orb-ring-2" />
      <span className="orb-ring orb-ring-3" />
      <span className="orb-core" style={{ transform: `scale(${scale.toFixed(3)})` }} />
    </div>
  );
}

function CallerCard({ customer }) {
  return (
    <div className="caller-card">
      <p className="caller-line"><strong>{customer.name}</strong><span>{formatPhone(customer.phone)}</span></p>
      <p className="caller-sub">{customer.city}, pincode {customer.pincode}. Usually speaks {LANGS[customer.pref_lang]?.name}.</p>
      <ul className="caller-vehicles">
        {customer.vehicles.map((v) => (
          <li key={v.reg}>
            <span className="plate plate-sm"><span>{plateText(v.reg)}</span></span>
            {SKUS[v.sku].variant}
          </li>
        ))}
      </ul>
      <p className="caller-note">{customer.demo_note}</p>
    </div>
  );
}

// ---------- page ----------

export default function Home() {
  const [view, setView] = useState('live');
  const [config, setConfig] = useState(null);
  const [callerSel, setCallerSel] = useState(CUSTOMERS[0].phone);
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
      .then(setConfig)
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
    if (!mic) addMsg({ role: 'system', tone: 'warn', text: 'Microphone blocked, so this call runs on typed messages. Allow microphone access and start a new call to talk.' });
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
            ? { ...m, text: ev.text || 'No speech detected', pending: false, heard: ev.source === 'voice' ? ev.detected_lang : null }
            : m)));
          break;
        case 'lang':
          turnLang = ev.to;
          setLang(ev.to);
          addMsg({ role: 'system', kind: 'lang', from: ev.from, to: ev.to });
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

  function useCallerFromGuide(phone) {
    if (activeRef.current) return;
    if (CUSTOMERS.some((c) => c.phone === phone)) {
      setCallerSel(phone);
    } else {
      setCallerSel('custom');
      setCustomPhone(phone);
    }
    setView('live');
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

  // ---------- render helpers ----------

  const used = new Set([...(callState?.langs_used || []), lang]);
  const verified = callState?.verified;
  const showSetup = !live && phase !== 'connecting';
  const callOver = phase === 'ended' || phase === 'transferred';
  const selectedCustomer = CUSTOMERS.find((c) => c.phone === callerSel);
  const activePhone = callState?.caller_phone || (callerSel === 'custom' ? customPhone.replace(/\D/g, '').slice(-10) : callerSel);
  const onCallCustomer = CUSTOMERS.find((c) => c.phone === activePhone);
  const duration = startedAt ? (endedAt || now) - startedAt : 0;
  const langsUsed = (callState?.langs_used || ['hi-IN']).map((l) => LANGS[l]?.name).filter(Boolean);

  let statusText = PHASE_LABEL[phase];
  if (phase === 'listening' && !micOk) statusText = 'Type a message below';
  else if (phase === 'listening' && mode === 'ptt') statusText = 'Hold the button and speak';

  function renderMessage(m) {
    if (m.role === 'system') {
      if (m.kind === 'lang') {
        return (
          <p key={m.id} className="switch-note" role="note">
            Switched to <strong lang={htmlLang(m.to)}>{LANGS[m.to]?.native}</strong>
            {m.to !== 'en-IN' ? ` (${LANGS[m.to]?.name})` : ''}
          </p>
        );
      }
      return <p key={m.id} className={`note ${m.tone || ''}`}>{m.text}</p>;
    }
    if (m.filler) {
      return (
        <div key={m.id} className="msg agent filler">
          <div className="bubble" lang={htmlLang(m.lang)}>{m.text}</div>
        </div>
      );
    }
    const isAgent = m.role === 'agent';
    let who = isAgent ? 'Priya' : 'Caller';
    if (isAgent && m.lang && LANGS[m.lang]) who += `, ${LANGS[m.lang].name}`;
    if (!isAgent && m.heard && LANGS[m.heard]) who += `, heard as ${LANGS[m.heard].name}`;
    return (
      <div key={m.id} className={`msg ${m.role}${m.pending ? ' pending' : ''}`}>
        <div className="msg-who">
          {isAgent && <span className="avatar" aria-hidden="true" />}
          <span>{who}</span>
        </div>
        <div className="bubble" lang={htmlLang(m.lang)}>{m.pending ? 'Transcribing...' : m.text}</div>
        {m.timings && (
          <div className="chips">
            {timingChips(m.timings).map((c) => <span key={c} className="chip-meta">{c}</span>)}
          </div>
        )}
      </div>
    );
  }

  // ---------- render ----------

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true" />
          <span className="brand-name">Maruti Motors</span>
          <span className="brand-sub">Customer care voice agent</span>
        </div>

        <div className="viewtabs" role="tablist" aria-label="Views">
          <button type="button" role="tab" id="view-live" aria-controls="panel-live" aria-selected={view === 'live'} className="viewtab" onClick={() => setView('live')}>
            Live demo
          </button>
          <button type="button" role="tab" id="view-guide" aria-controls="panel-guide" aria-selected={view === 'guide'} className="viewtab" onClick={() => setView('guide')}>
            Demo guide
          </button>
        </div>

        <div className="top-right">
          {live && view !== 'live' && (
            <button type="button" className="callpill" onClick={() => setView('live')}>
              <span className="callpill-dot" aria-hidden="true" />
              On call {clock(duration)}
              <span className="callpill-action">Return to call</span>
            </button>
          )}
          <a className="attrib" href="https://www.sarvam.ai" target="_blank" rel="noreferrer">Built with Sarvam AI</a>
        </div>
      </header>

      {notice && <div className="notice" role="alert">{notice}</div>}
      {config && !config.key_configured && (
        <div className="notice" role="alert">
          The server has no SARVAM_API_KEY. Add it in Vercel under Settings, Environment Variables, then redeploy.
        </div>
      )}

      {/* ---------- live demo ---------- */}
      <main id="panel-live" role="tabpanel" aria-labelledby="view-live" className="live" hidden={view !== 'live'}>
        <aside className="rail" aria-label="Call controls">
          <Orb phase={phase} level={micOk ? level : 0} />
          <div className="presence">
            <p className="presence-state" aria-live="polite">{statusText}</p>
            <p className="presence-time">{startedAt ? clock(duration) : 'Not on a call'}</p>
          </div>

          <section className="lang" aria-label="Conversation language">
            <p className="lang-native" key={lang} lang={htmlLang(lang)}>{LANGS[lang]?.native}</p>
            <p className="lang-caption">
              {phase === 'idle' ? 'Opens in Hindi, then follows the caller' : `Speaking ${LANGS[lang]?.name}`}
            </p>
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
          </section>

          {showSetup ? (
            <section className="block" aria-label="Call setup">
              <div className="field">
                <label className="field-label" htmlFor="caller">Caller</label>
                <select id="caller" className="select" value={callerSel} onChange={(e) => setCallerSel(e.target.value)}>
                  {CUSTOMERS.map((c) => (
                    <option key={c.phone} value={c.phone}>{c.name}, {c.city}</option>
                  ))}
                  <option value="custom">New caller, not a customer</option>
                </select>
              </div>
              {callerSel === 'custom' ? (
                <div className="field">
                  <label className="field-label" htmlFor="custom-phone">Mobile number</label>
                  <input
                    id="custom-phone"
                    className="input"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="10-digit mobile, e.g. 9900012345"
                    value={customPhone}
                    onChange={(e) => setCustomPhone(e.target.value)}
                  />
                </div>
              ) : selectedCustomer ? (
                <CallerCard customer={selectedCustomer} />
              ) : null}
              {config?.passcode_required && (
                <div className="field">
                  <label className="field-label" htmlFor="passcode">Demo passcode</label>
                  <input id="passcode" className="input" type="password" value={passcode} onChange={(e) => setPasscode(e.target.value)} />
                </div>
              )}
            </section>
          ) : (
            <section className="block" aria-label="On the line">
              <p className="oncall-who">
                On the line: <strong>{onCallCustomer ? onCallCustomer.name : 'New caller'}</strong>, {formatPhone(activePhone)}
              </p>
              {verified ? (
                <div className="verified">
                  <span className="plate plate-lg"><span>{plateText(verified.registration_number)}</span></span>
                  <p className="verified-text">Verified as {verified.name}</p>
                </div>
              ) : (
                <p className="quiet">Not verified yet. The agent asks for the registration number before vehicle-specific help.</p>
              )}
            </section>
          )}

          <section className="block" aria-label="Talking mode">
            <div className="field">
              <span className="field-label" id="mode-label">How you talk</span>
              <div className="segmented" role="group" aria-labelledby="mode-label">
                <button type="button" aria-pressed={mode === 'auto'} onClick={() => setMode('auto')}>Hands-free</button>
                <button type="button" aria-pressed={mode === 'ptt'} onClick={() => setMode('ptt')}>Hold to talk</button>
              </div>
            </div>
            <label className="switch-row">
              <input type="checkbox" role="switch" checked={bargeIn} disabled={mode === 'ptt'} onChange={(e) => setBargeIn(e.target.checked)} />
              <span>
                Allow interruptions
                <span className="switch-hint">Best with headphones</span>
              </span>
            </label>
          </section>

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
          {live && !micOk && <p className="quiet">No microphone access. Type below, or use a quick phrase.</p>}

          {showSetup ? (
            <button type="button" className="btn-primary btn-block" onClick={startCall} disabled={!config || !config.key_configured}>
              {callOver ? 'Start a new call' : 'Start call'}
            </button>
          ) : (
            <button type="button" className="btn-danger btn-block" onClick={hangUp} disabled={phase === 'connecting'}>
              {phase === 'connecting' ? 'Connecting' : 'End call'}
            </button>
          )}
        </aside>

        <section className="stage" aria-label="Conversation">
          <div className="transcript" ref={scrollRef}>
            <div className="transcript-inner">
              {messages.length === 0 && (
                <div className="hello">
                  <h1>Talk to Priya</h1>
                  <p>Pick a caller and start the call. Priya greets in Hindi, then follows whichever of 11 languages the caller speaks.</p>
                  <dl className="stack">
                    <dt>Listens with</dt><dd>Saaras v3</dd>
                    <dt>Thinks with</dt><dd>Sarvam-105B</dd>
                    <dt>Speaks with</dt><dd>Bulbul v3</dd>
                  </dl>
                </div>
              )}
              {messages.map(renderMessage)}
              {handoff && (
                <div className="handoff" role="status">
                  <strong>Transferred to {handoff.department}.</strong> Estimated wait {handoff.est_wait_sec} seconds. The executive sees this summary:
                  <blockquote>{handoff.context?.summary}</blockquote>
                </div>
              )}
              {callOver && (
                <div className="wrapup">
                  <p className="wrapup-title">{phase === 'transferred' ? 'Handed to an executive' : 'Call ended'}</p>
                  <p className="wrapup-text">
                    {clock(duration)} call in {langsUsed.join(', ')}. {outcomeSentence(records, whatsapp)}
                  </p>
                  <div className="wrapup-actions">
                    <button type="button" className="btn-secondary" onClick={downloadLog}>Download call log</button>
                    <button type="button" className="btn-primary" onClick={startCall}>Start a new call</button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {live && (
            <div className="quick" aria-label="Quick phrases">
              {QUICK_PHRASES.map((p) => (
                <button key={p.label} type="button" title={p.text} disabled={phase === 'thinking'} onClick={() => sendTurn({ text: p.text })}>
                  {p.label}
                </button>
              ))}
            </div>
          )}

          <form className="composer" onSubmit={submitDraft}>
            <div className="composer-box">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={live ? 'Type what the caller would say' : 'Start a call to type'}
                aria-label="Type a message to the agent"
                disabled={!live}
              />
              <button type="submit" className="btn-primary" disabled={!live || !draft.trim() || phase === 'thinking'}>Send</button>
            </div>
          </form>
        </section>

        <aside className="backstage" aria-label="What the agent did">
          <div className="backstage-head">
            <h2>Behind the scenes</h2>
            <div className="segmented" role="tablist" aria-label="Back-office views">
              {[['actions', 'Activity', actions.length], ['records', 'Records', records.length], ['whatsapp', 'WhatsApp', whatsapp.length]].map(([id, label, n]) => (
                <button key={id} type="button" role="tab" id={`tab-${id}`} aria-controls="backstage-panel" aria-selected={tab === id} onClick={() => setTab(id)}>
                  {label}
                  {n ? <span className="count">{n}</span> : null}
                </button>
              ))}
            </div>
          </div>

          <div className="backstage-body" role="tabpanel" id="backstage-panel" aria-labelledby={`tab-${tab}`}>
            {tab === 'actions' && (actions.length === 0 ? (
              <p className="empty-note">Each action Priya takes, such as verifying the caller or checking slots, appears here with its inputs and result.</p>
            ) : (
              <ol className="acts">
                {actions.map((a) => {
                  const st = a.result?.status;
                  const t = a.running ? 'run' : tone(st);
                  return (
                    <li key={a.key} className="act">
                      <span className={`act-dot ${t}`} aria-hidden="true" />
                      <details>
                        <summary>
                          <span className="act-name">{TOOL_LABELS[a.name] || a.name}</span>
                          <span className={`tag ${t}`}>{a.running ? 'Running' : prettyStatus(st)}</span>
                          <span className="act-args">{argSummary(a.args) || 'No inputs'}</span>
                          <span className="act-meta">Turn {a.turn}{a.ms != null ? `, ${a.ms} ms` : ''}</span>
                        </summary>
                        <pre className="json">{JSON.stringify({ input: a.args, output: a.result }, null, 2)}</pre>
                      </details>
                    </li>
                  );
                })}
              </ol>
            ))}

            {tab === 'records' && (records.length === 0 ? (
              <p className="empty-note">Bookings, tickets, roadside cases and transfers appear here exactly as the dealer system or CRM would receive them.</p>
            ) : (
              <ul className="recs">
                {records.map((r) => (
                  <li key={r.key} className="rec">
                    <details>
                      <summary>
                        <span className="rec-sys">{SYSTEM_NAMES[r.system] || r.system}</span>
                        <span className="rec-action">{prettyStatus(r.action)}</span>
                        {recordRef(r.payload) && <span className="rec-id">{recordRef(r.payload)}</span>}
                      </summary>
                      <div className="rec-tools">
                        <button type="button" className="btn-link" onClick={() => copyJson(r.payload)}>Copy JSON</button>
                      </div>
                      <pre className="json">{JSON.stringify(r.payload, null, 2)}</pre>
                    </details>
                  </li>
                ))}
              </ul>
            ))}

            {tab === 'whatsapp' && (
              <div className="wa">
                <div className="wa-head">
                  <span className="wa-avatar" aria-hidden="true">V</span>
                  <div>
                    <p className="wa-name">Maruti Motors</p>
                    <p className="wa-to">Preview of messages to {whatsapp[0]?.to || 'the caller'}</p>
                  </div>
                </div>
                <div className="wa-thread">
                  {whatsapp.length === 0 ? (
                    <p className="empty-note">Confirmations and help steps sent on WhatsApp appear here.</p>
                  ) : whatsapp.map((w) => (
                    <div key={w.key} className="wa-msg">
                      <div className="wa-body">{w.body}</div>
                      <div className="wa-time">{new Date(w.at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>
      </main>

      {/* ---------- demo guide ---------- */}
      <div id="panel-guide" role="tabpanel" aria-labelledby="view-guide" className="guide-wrap" hidden={view !== 'guide'}>
        <DemoGuide onUseCaller={useCallerFromGuide} callActive={live || phase === 'connecting'} />
      </div>
    </div>
  );
}