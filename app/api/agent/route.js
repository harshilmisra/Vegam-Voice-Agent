import { startCall, handleTurn } from '../../../lib/agent';
import { DEMO_CALLERS } from '../../../lib/data';
import { LANGS } from '../../../lib/lang';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const json = (data, status = 200) => Response.json(data, { status });
const passcodeOk = (body) => !process.env.DEMO_PASSCODE || body?.passcode === process.env.DEMO_PASSCODE;

// Demo callers and config for the UI
export async function GET() {
  return json({
    callers: DEMO_CALLERS,
    languages: LANGS,
    passcode_required: Boolean(process.env.DEMO_PASSCODE),
    key_configured: Boolean(process.env.SARVAM_API_KEY),
  });
}

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Invalid JSON body' }, 400);
  }
  if (!passcodeOk(body)) return json({ error: 'Wrong or missing passcode' }, 401);
  if (!process.env.SARVAM_API_KEY) return json({ error: 'SARVAM_API_KEY is not configured on the server' }, 500);

  if (body.action === 'start') {
    try {
      return json(await startCall(body.caller_phone));
    } catch (e) {
      return json({ error: e.message }, 400);
    }
  }
  if (body.action !== 'turn') return json({ error: 'Unknown action' }, 400);

  // Stream newline-delimited JSON events so the UI updates as work happens.
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const emit = (o) => {
        try { controller.enqueue(enc.encode(`${JSON.stringify(o)}\n`)); } catch {}
      };
      try {
        await handleTurn(body, emit);
      } catch (e) {
        emit({ type: 'error', message: e?.message || 'Something went wrong' });
      } finally {
        try { controller.close(); } catch {}
      }
    },
  });
  return new Response(stream, {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    },
  });
}