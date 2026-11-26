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

// ---------- English vs romanized Hindi (Latin-script text) ----------

const EN_WORDS = new Set([
  'i', 'im', "i'm", 'my', 'you', 'your', 'we', 'our', 'it', 'is', 'am', 'are', 'was', 'be', 'the', 'a', 'an',
  'to', 'of', 'for', 'in', 'on', 'at', 'with', 'and', 'or', 'not', 'do', 'does', 'did', 'have', 'has', 'can',
  'could', 'would', 'will', 'should', 'want', 'need', 'please', 'what', 'how', 'when', 'where', 'which', 'why',
  'this', 'that', 'there', 'yes', 'okay', 'thanks', 'thank', 'hello', 'hi', 'like', 'get', 'go', 'just', 'tell',
  'know', 'speak', 'book', 'check', 'help',
]);

const HINGLISH_WORDS = new Set([
  'hai', 'hain', 'nahi', 'nahin', 'mera', 'meri', 'mere', 'mujhe', 'kya', 'karna', 'karni', 'karo', 'kar', 'ho',
  'raha', 'rahi', 'rahe', 'gaadi', 'gadi', 'ji', 'haan', 'aap', 'aapka', 'aapki', 'chahiye', 'ke', 'ki', 'ka',
  'se', 'ko', 'mein', 'tha', 'thi', 'kal', 'abhi', 'bhi', 'aur', 'bhai', 'theek', 'thik', 'accha', 'acha',
  'kaise', 'kab', 'kahan', 'wala', 'wali', 'hoga', 'hogi', 'batao', 'bataiye', 'dijiye', 'kijiye', 'sakte',
  'sakta', 'sakti', 'hum', 'humein',
]);

function wordCounts(text) {
  const words = String(text || '').toLowerCase().match(/[a-z']+/g) || [];
  let en = 0;
  let hn = 0;
  for (const w of words) {
    if (EN_WORDS.has(w)) en++;
    if (HINGLISH_WORDS.has(w)) hn++;
  }
  return { n: words.length, en, hn };
}

export function looksEnglish(text) {
  const { n, en, hn } = wordCounts(text);
  return n >= 3 && en >= 2 && en >= hn * 2;
}

function looksHinglish(text) {
  const { n, en, hn } = wordCounts(text);
  return n >= 2 && hn >= 2 && hn > en;
}

// ---------- explicit requests ("English mein baat kijiye") ----------

const LANG_NAMES = {
  'en-IN': ['english', 'angrezi', 'angreji', 'इंग्लिश', 'अंग्रेजी', 'अंग्रेज़ी'],
  'hi-IN': ['hindi', 'हिंदी', 'हिन्दी'],
  'bn-IN': ['bengali', 'bangla', 'বাংলা', 'बंगाली'],
  'ta-IN': ['tamil', 'தமிழ்', 'तमिल'],
  'te-IN': ['telugu', 'తెలుగు', 'तेलुगु'],
  'kn-IN': ['kannada', 'ಕನ್ನಡ', 'कन्नड़'],
  'ml-IN': ['malayalam', 'മലയാളം', 'मलयालम'],
  'mr-IN': ['marathi', 'मराठी'],
  'gu-IN': ['gujarati', 'ગુજરાતી', 'गुजराती'],
  'pa-IN': ['punjabi', 'ਪੰਜਾਬੀ', 'पंजाबी'],
  'od-IN': ['odia', 'oriya', 'ଓଡ଼ିଆ', 'ओड़िया', 'उड़िया'],
};

const NEGATION = /\b(not|don't|don’t|dont|nahi|nahin)\b|नहीं|नही|இல்லை|లేదు|ಇಲ್ಲ/i;
const REQUEST_CUE = /\b(speak|talk|continue|switch|reply|answer|in|mein|main|bolo|boliye|baat|language|please)\b|में|बोल|बात|भाषा/i;

export function requestedLang(text) {
  const t = String(text || '').toLowerCase().replace(/tamil\s*nadu|तमिलनाडु|तमिल नाडु/g, ' ');
  if (NEGATION.test(t)) return null;
  const words = t.split(/\s+/).filter(Boolean).length;
  for (const [code, names] of Object.entries(LANG_NAMES)) {
    const hit = names.some((n) => (/^[a-z]+$/.test(n) ? new RegExp(`\\b${n}\\b`).test(t) : t.includes(n)));
    if (hit && (REQUEST_CUE.test(t) || words <= 4)) return code;
  }
  return null;
}

// ---------- the per-turn decision ----------

// Decides which language the agent replies in this turn. Sticky by design:
// "ok", "haan" or a registration number never flip the language.
export function decideTargetLang({ detected, probability, transcript, current }) {
  const text = String(transcript || '').trim();
  if (!text) return current;

  // 1. Explicit request wins.
  const asked = requestedLang(text);
  if (asked) return asked;

  const p = typeof probability === 'number' ? probability : 0.8;
  const words = text.split(/\s+/).filter(Boolean).length;
  const script = detectLangFromText(text, LANGS[detected] ? detected : current);

  // 2. Latin script: decide from the words themselves. Speech language ID
  //    often labels Indian-accented English as Hindi, so it is not used here.
  if (script === 'en-IN') {
    if (looksEnglish(text)) return 'en-IN';
    if (looksHinglish(text)) return 'hi-IN';
    return current;
  }

  // 3. Indic script identifies the language. Hindi and Marathi share
  //    Devanagari, so only switch between those two on confident language ID.
  if (script === current) return current;
  const devanagari = ['hi-IN', 'mr-IN'];
  if (devanagari.includes(script) && devanagari.includes(current) && p < 0.6) return current;
  return words >= 2 || text.length >= 8 ? script : current;
}

export function greetingText(customer) {
  const first = customer ? customer.name.split(' ')[0] : null;
  const hello = first ? `नमस्ते ${first} जी!` : 'नमस्ते!';
  return `${hello} Maruti Motors customer care में आपका स्वागत है। मैं प्रिया, आपकी AI assistant हूँ। आप हिंदी, English या अपनी पसंद की भाषा में बात कर सकते हैं। बताइए, आज मैं आपकी क्या मदद कर सकती हूँ?`;
}

export function fallbackLine(lang) {
  if (lang === 'en-IN') return "Sorry, I'm having trouble reaching our system right now. Could you please say that again?";
  return 'माफ़ कीजिए, अभी सिस्टम से जवाब मिलने में दिक्कत आ रही है। क्या आप अपनी बात एक बार फिर बता सकते हैं?';
}