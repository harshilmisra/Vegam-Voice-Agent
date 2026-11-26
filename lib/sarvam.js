// Thin server-side client for Sarvam's REST APIs. The key never reaches the browser.
const BASE = 'https://api.sarvam.ai';

export class SarvamError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function apiKey() {
  const k = process.env.SARVAM_API_KEY;
  if (!k) throw new SarvamError(500, 'SARVAM_API_KEY is not set');
  return k;
}

async function call(path, init, { timeoutMs = 20000, retries = 1 } = {}) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: { 'api-subscription-key': apiKey(), ...(init.headers || {}) },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.ok) return res.json();
    const raw = await res.text().catch(() => '');
    let msg = raw;
    try { msg = JSON.parse(raw)?.error?.message || raw; } catch {}
    if ((res.status === 429 || res.status >= 500) && attempt < retries) {
      await sleep(600 * (attempt + 1));
      continue;
    }
    throw new SarvamError(res.status, `Sarvam ${path} failed (${res.status}): ${String(msg).slice(0, 300)}`);
  }
}

// ---------- speech to text (Saaras) ----------
export async function speechToText(wavBytes) {
  const model = process.env.SARVAM_STT_MODEL || 'saaras:v3';
  const mode = process.env.SARVAM_STT_MODE || 'codemix';
  const form = (m) => {
    const fd = new FormData();
    fd.append('file', new Blob([wavBytes], { type: 'audio/wav' }), 'speech.wav');
    fd.append('model', model);
    fd.append('language_code', 'unknown'); // automatic language identification
    if (m) fd.append('mode', m);
    return fd;
  };
  let res;
  try {
    res = await call('/speech-to-text', { method: 'POST', body: form(mode) }, { timeoutMs: 15000 });
  } catch (e) {
    // If a mode is rejected for this model or language, fall back to plain transcription.
    if (e.status === 400 && mode !== 'transcribe') {
      res = await call('/speech-to-text', { method: 'POST', body: form('transcribe') }, { timeoutMs: 15000 });
    } else {
      throw e;
    }
  }
  return {
    transcript: String(res.transcript || '').trim(),
    language: res.language_code || null,
    probability: typeof res.language_probability === 'number' ? res.language_probability : null,
  };
}

// ---------- chat completions with tool calling (Sarvam-105B) ----------
export async function chatCompletion(messages, tools) {
  const model = process.env.SARVAM_LLM_MODEL || 'sarvam-105b';
  const reasoning = (process.env.SARVAM_REASONING || 'off').toLowerCase();
  const thinking = reasoning !== 'off';
  const body = {
    model,
    messages,
    temperature: 0.3,
    max_tokens: thinking ? 3000 : 1000,
    reasoning_effort: thinking ? reasoning : null, // null turns thinking off on sarvam-105b
  };
  if (tools && tools.length) {
    body.tools = tools;
    body.tool_choice = 'auto';
  }
  const res = await call('/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }, { timeoutMs: 20000 });
  const choice = res.choices && res.choices[0];
  if (!choice) throw new SarvamError(502, 'Sarvam chat returned no choices');
  return { message: choice.message || {}, finish_reason: choice.finish_reason, usage: res.usage };
}

// ---------- text to speech (Bulbul) ----------
export async function textToSpeech(text, lang) {
  const base = {
    text: String(text || '').slice(0, 2400),
    model: process.env.SARVAM_TTS_MODEL || 'bulbul:v3',
    speaker: process.env.SARVAM_TTS_SPEAKER || 'priya',
    pace: Number(process.env.SARVAM_TTS_PACE || 1.0),
    speech_sample_rate: 22050,
    enable_preprocessing: true, // normalises numbers, dates and English words
  };
  const post = (b) => call('/text-to-speech', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(b),
  }, { timeoutMs: 15000 });

  let res;
  try {
    res = await post({ ...base, language_code: lang });
  } catch (e) {
    // Older API revisions named this field target_language_code.
    if (e.status === 400 || e.status === 422) res = await post({ ...base, target_language_code: lang });
    else throw e;
  }
  return { b64: (res.audios || []).join(''), mime: 'audio/wav' };
}