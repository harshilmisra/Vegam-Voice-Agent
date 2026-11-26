// Browser-side audio: mic capture with energy-based voice activity detection,
// 16 kHz WAV encoding for Sarvam STT, a playback queue with interruption, and
// an NDJSON stream reader. Browser only; nothing here runs at import time.

const WORKLET_SRC = `
class MarutiTap extends AudioWorkletProcessor {
  constructor() { super(); this.buf = new Float32Array(2048); this.n = 0; }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) {
      for (let i = 0; i < ch.length; i++) {
        this.buf[this.n++] = ch[i];
        if (this.n === this.buf.length) { this.port.postMessage(this.buf.slice(0)); this.n = 0; }
      }
    }
    return true;
  }
}
registerProcessor('maruti-tap', MarutiTap);
`;

// Call from a click handler (browsers only allow audio after a user gesture).
export async function createAudioEngine(opts = {}) {
  const AC = window.AudioContext || window.webkitAudioContext;
  const ctx = new AC();
  await ctx.resume();
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
  });
  const url = URL.createObjectURL(new Blob([WORKLET_SRC], { type: 'application/javascript' }));
  await ctx.audioWorklet.addModule(url);
  URL.revokeObjectURL(url);

  const source = ctx.createMediaStreamSource(stream);
  const tap = new AudioWorkletNode(ctx, 'maruti-tap');
  const sink = ctx.createGain();
  sink.gain.value = 0; // keeps the graph running without echoing the mic
  source.connect(tap);
  tap.connect(sink);
  sink.connect(ctx.destination);

  const player = createPlayer(ctx);
  const rate = ctx.sampleRate;
  const frameMs = (2048 / rate) * 1000;
  const PREROLL = Math.ceil(350 / frameMs);
  const MAX_MS = 25000;
  const END_SILENCE_MS = opts.endSilenceMs || 900;

  let mode = 'auto';      // 'auto' = hands-free VAD, 'ptt' = push to talk
  let listening = false;  // the page turns this off while a turn is in flight
  let bargeIn = false;    // allow the caller to interrupt the agent
  let floor = 0.004;      // adaptive noise floor (RMS)
  let inSpeech = false;
  let above = 0;
  let silenceMs = 0;
  let voicedMs = 0;
  let chunks = [];
  let preroll = [];
  let ptt = false;

  const resetVad = () => { inSpeech = false; above = 0; silenceMs = 0; voicedMs = 0; chunks = []; };

  function emitUtterance(frames, trailingSilenceMs) {
    const drop = Math.max(0, Math.floor(trailingSilenceMs / frameMs) - 4);
    const kept = drop ? frames.slice(0, frames.length - drop) : frames;
    const pcm = downsample(concat(kept), rate, 16000);
    opts.onUtterance?.(arrayBufferToBase64(encodeWav(pcm, 16000)), { durationMs: Math.round(kept.length * frameMs) });
  }

  tap.port.onmessage = ({ data: f }) => {
    let sum = 0;
    for (let i = 0; i < f.length; i++) sum += f[i] * f[i];
    const rms = Math.sqrt(sum / f.length);
    opts.onLevel?.(rms);

    if (mode === 'ptt') {
      if (ptt) chunks.push(f);
      return;
    }

    const playing = player.isPlaying();
    if (!listening || (playing && !bargeIn)) {
      if (inSpeech) resetVad();
      preroll = [];
      return;
    }

    if (!inSpeech) {
      preroll.push(f);
      if (preroll.length > PREROLL) preroll.shift();
      // Stricter while the agent is talking, so its own voice does not trigger barge-in.
      const startTh = Math.max(0.015, floor * 3.5) * (playing ? 2.5 : 1);
      if (rms > startTh) {
        above++;
      } else {
        above = 0;
        floor = Math.min(0.05, Math.max(0.002, floor * 0.95 + rms * 0.05));
      }
      if (above >= (playing ? 6 : 3)) {
        inSpeech = true;
        chunks = preroll;
        preroll = [];
        voicedMs = above * frameMs;
        silenceMs = 0;
        if (playing) {
          player.stop();
          opts.onBargeIn?.();
        }
        opts.onSpeechStart?.();
      }
      return;
    }

    chunks.push(f);
    if (rms > Math.max(0.01, floor * 2)) {
      voicedMs += frameMs;
      silenceMs = 0;
    } else {
      silenceMs += frameMs;
    }
    if (silenceMs >= END_SILENCE_MS || chunks.length * frameMs >= MAX_MS) {
      const frames = chunks;
      const voiced = voicedMs;
      const silence = silenceMs;
      resetVad();
      if (voiced < 300) opts.onSpeechCancel?.();
      else emitUtterance(frames, silence);
    }
  };

  return {
    sampleRate: rate,
    setMode(m) { mode = m === 'ptt' ? 'ptt' : 'auto'; ptt = false; resetVad(); },
    setListening(on) { listening = Boolean(on); if (!listening) resetVad(); },
    setBargeIn(on) { bargeIn = Boolean(on); },
    pttStart() {
      if (mode !== 'ptt') return;
      player.stop();
      chunks = [];
      ptt = true;
      opts.onSpeechStart?.();
    },
    pttStop() {
      if (!ptt) return;
      ptt = false;
      const frames = chunks;
      chunks = [];
      if (frames.length * frameMs < 300) {
        opts.onSpeechCancel?.();
        return;
      }
      emitUtterance(frames, 0);
    },
    play: (b64) => player.enqueue(b64),
    stopPlayback: () => player.stop(),
    isPlaying: () => player.isPlaying(),
    idle: () => player.idle(),
    async close() {
      player.stop();
      stream.getTracks().forEach((t) => t.stop());
      try { await ctx.close(); } catch {}
    },
  };
}

function createPlayer(ctx) {
  let queue = Promise.resolve();
  let current = null;
  let gen = 0;
  let pending = 0;
  return {
    enqueue(b64) {
      if (!b64) return queue;
      const myGen = gen;
      pending++;
      queue = queue
        .then(async () => {
          if (myGen !== gen) return;
          const buf = await ctx.decodeAudioData(base64ToArrayBuffer(b64));
          if (myGen !== gen) return;
          await new Promise((resolve) => {
            const src = ctx.createBufferSource();
            src.buffer = buf;
            src.connect(ctx.destination);
            src.onended = () => {
              if (current === src) current = null;
              resolve();
            };
            current = src;
            src.start();
          });
        })
        .catch(() => {})
        .finally(() => { pending--; });
      return queue;
    },
    stop() {
      gen++; // drops anything still queued
      if (current) {
        try { current.stop(); } catch {}
        current = null;
      }
    },
    isPlaying() { return current !== null || pending > 0; },
    idle() { return queue; },
  };
}

// ---------- audio utils ----------

function concat(frames) {
  const total = frames.reduce((n, f) => n + f.length, 0);
  const out = new Float32Array(total);
  let o = 0;
  for (const f of frames) { out.set(f, o); o += f.length; }
  return out;
}

// Box-filter downsampling: averages each output window (crude anti-aliasing, fine for speech).
function downsample(input, inRate, outRate) {
  if (inRate === outRate) return input;
  const ratio = inRate / outRate;
  const outLen = Math.floor(input.length / ratio);
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(input.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let j = start; j < end; j++) sum += input[j];
    out[i] = sum / Math.max(1, end - start);
  }
  return out;
}

function encodeWav(samples, rate) {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF');
  v.setUint32(4, 36 + samples.length * 2, true);
  str(8, 'WAVE');
  str(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);   // PCM
  v.setUint16(22, 1, true);   // mono
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, 'data');
  v.setUint32(40, samples.length * 2, true);
  let o = 44;
  for (let i = 0; i < samples.length; i++, o += 2) {
    const x = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(o, x < 0 ? x * 0x8000 : x * 0x7fff, true);
  }
  return buf;
}

export function arrayBufferToBase64(buf) {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export function base64ToArrayBuffer(b64) {
  const s = atob(b64);
  const bytes = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
  return bytes.buffer;
}

// Reads a fetch Response of newline-delimited JSON and calls onEvent per line.
export async function readNdjson(res, onEvent) {
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (line) { try { onEvent(JSON.parse(line)); } catch {} }
    }
  }
  if (buf.trim()) { try { onEvent(JSON.parse(buf)); } catch {} }
}