// Languages the agent can both understand and speak (Bulbul TTS coverage).
export const LANGS = {
  'hi-IN': { name: 'Hindi', native: 'हिन्दी', script: 'Devanagari' },
  'en-IN': { name: 'English', native: 'English', script: 'Latin' },
  'bn-IN': { name: 'Bengali', native: 'বাংলা', script: 'Bengali' },
  'ta-IN': { name: 'Tamil', native: 'தமிழ்', script: 'Tamil' },
  'te-IN': { name: 'Telugu', native: 'తెలుగు', script: 'Telugu' },
  'kn-IN': { name: 'Kannada', native: 'ಕನ್ನಡ', script: 'Kannada' },
  'ml-IN': { name: 'Malayalam', native: 'മലയാളം', script: 'Malayalam' },
  'mr-IN': { name: 'Marathi', native: 'मराठी', script: 'Devanagari' },
  'gu-IN': { name: 'Gujarati', native: 'ગુજરાતી', script: 'Gujarati' },
  'pa-IN': { name: 'Punjabi', native: 'ਪੰਜਾਬੀ', script: 'Gurmukhi' },
  'od-IN': { name: 'Odia', native: 'ଓଡ଼ିଆ', script: 'Odia' },
};

const SCRIPT_RANGES = [
  ['Devanagari', 0x0900, 0x097f],
  ['Bengali', 0x0980, 0x09ff],
  ['Gurmukhi', 0x0a00, 0x0a7f],
  ['Gujarati', 0x0a80, 0x0aff],
  ['Odia', 0x0b00, 0x0b7f],
  ['Tamil', 0x0b80, 0x0bff],
  ['Telugu', 0x0c00, 0x0c7f],
  ['Kannada', 0x0c80, 0x0cff],
  ['Malayalam', 0x0d00, 0x0d7f],
];

const SCRIPT_TO_LANG = {
  Bengali: 'bn-IN', Gurmukhi: 'pa-IN', Gujarati: 'gu-IN', Odia: 'od-IN',
  Tamil: 'ta-IN', Telugu: 'te-IN', Kannada: 'kn-IN', Malayalam: 'ml-IN',
};

// Language of a piece of text from its Unicode script.
// Devanagari is shared by Hindi and Marathi, so the hint decides between them.
export function detectLangFromText(text, hint = 'hi-IN') {
  const counts = {};
  let latin = 0;
  let indic = 0;
  for (const ch of String(text || '')) {
    const c = ch.codePointAt(0);
    if ((c >= 65 && c <= 90) || (c >= 97 && c <= 122)) { latin++; continue; }
    for (const [name, lo, hi] of SCRIPT_RANGES) {
      if (c >= lo && c <= hi) { counts[name] = (counts[name] || 0) + 1; indic++; break; }
    }
  }
  if (indic === 0 || indic < latin * 0.25) return latin > 0 ? 'en-IN' : hint;
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  if (top === 'Devanagari') return hint === 'mr-IN' ? 'mr-IN' : 'hi-IN';
  return SCRIPT_TO_LANG[top];
}

// Decide which language the agent should reply in this turn.
// Combines STT language-ID confidence with the script of the transcript,
// and is deliberately sticky so "ok" or "haan" never flips the language.
export function decideTargetLang({ detected, probability, transcript, current }) {
  const text = String(transcript || '').trim();
  const words = text.split(/\s+/).filter(Boolean).length;
  const p = typeof probability === 'number' ? probability : 0.8;
  const script = detectLangFromText(text, LANGS[detected] ? detected : current);

  if (detected && LANGS[detected] && detected !== current) {
    if (detected === 'en-IN') {
      if (script === 'en-IN' && words >= 3 && p >= 0.7) return 'en-IN';
    } else if (script === detected && p >= 0.5 && (words >= 2 || text.length >= 8)) {
      return detected;
    }
  }
  // A clear non-Latin script is a strong signal even when LID confidence is low.
  if (script !== 'en-IN' && script !== current) return script;
  return current;
}

export function greetingText(customer) {
  const first = customer ? customer.name.split(' ')[0] : null;
  const hello = first ? `नमस्ते ${first} जी!` : 'नमस्ते!';
  return `${hello} Vegam Motors customer care में आपका स्वागत है। मैं प्रिया, आपकी AI assistant हूँ। आप हिंदी, English या अपनी पसंद की भाषा में बात कर सकते हैं। बताइए, आज मैं आपकी क्या मदद कर सकती हूँ?`;
}

export function fallbackLine(lang) {
  if (lang === 'en-IN') return "Sorry, I'm having trouble reaching our system right now. Could you please say that again?";
  return 'माफ़ कीजिए, अभी सिस्टम से जवाब मिलने में दिक्कत आ रही है। क्या आप अपनी बात एक बार फिर बता सकते हैं?';
}