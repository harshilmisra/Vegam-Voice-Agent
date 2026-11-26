// Demo guide content: test scenarios, quick phrases, test pincodes and presenter FAQ.
// Matches lib/data.js and lib/kb.js. All data is fictional.

export function plateText(reg) {
  const m = /^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{1,4})$/.exec(reg || '');
  return m ? [m[1], m[2], m[3], m[4]].filter(Boolean).join(' ') : reg;
}

export const SCENARIOS = [
  {
    id: 'service-booking',
    title: 'Service booking, end to end',
    lang: 'hi-IN',
    caller: '9810000001',
    proves: ['Caller ID plus registration check', 'Nearest centre and SKU check', 'Slot alternatives', 'Read-back before booking', 'Dealer system record and WhatsApp'],
    steps: [
      { say: 'मेरी Sahyadri की सर्विस करवानी है।', expect: 'Asks for the registration number.' },
      { say: 'D L 3 C B J 4 5 2 1', lang: 'en-IN', expect: 'Verifies Amit and his Sahyadri diesel automatic. May mention his open complaint.' },
      { say: 'पिनकोड 110017, नॉर्मल सर्विस', expect: 'Recommends Maruti Motors Okhla.' },
      { say: 'शनिवार सुबह 10 बजे', expect: 'Saturday mornings are mostly full, so it offers nearby times.' },
      { do: 'Pick one of the times offered, and ask for pick-up from Malviya Nagar.', expect: 'Confirms free pick-up and reads back the booking summary.' },
      { say: 'हाँ, बुक कर दीजिए।', expect: 'Gives the booking ID and says the WhatsApp confirmation is sent.' },
    ],
    show: 'The Activity timeline, the dealer system record under Records, and the WhatsApp preview.',
  },
  {
    id: 'cng-centre',
    title: 'Nearest centre cannot service the car',
    lang: 'mr-IN',
    caller: '9820000002',
    proves: ['Marathi', 'SKU-to-workshop check', 'Explains a farther centre'],
    steps: [
      { say: 'माझ्या गाडीची सर्विस बुक करायची आहे.', expect: 'Switches to Marathi and asks for the registration number.' },
      { say: 'M H 1 2 Q W 7 7 8 8', lang: 'en-IN', expect: 'Verifies Sneha and her Chakra CNG.' },
      { say: 'पिनकोड 411057', expect: 'Explains that Hinjewadi cannot service CNG kits and recommends Hadapsar.' },
      { do: 'Ask for pick-up and drop.', expect: 'Explains pick-up is only offered within 15 km of the centre.' },
    ],
    show: 'The centre check under Activity: the nearest centre is marked unsuitable, with the reason.',
  },
  {
    id: 'four-by-four',
    title: 'Special vehicle, special workshop',
    lang: 'kn-IN',
    caller: '9880000005',
    proves: ['Kannada', '4x4 capability check'],
    steps: [
      { say: 'ನನ್ನ ಗಾಡಿ ಸರ್ವೀಸ್ ಮಾಡಿಸಬೇಕು.', expect: 'Switches to Kannada and asks for the registration number.' },
      { say: 'K A 0 5 M N 3 3 4 4', lang: 'en-IN', expect: 'Verifies Manjunath and his Sahyadri 4x4.' },
      { say: 'ಪಿನ್ ಕೋಡ್ 560078', expect: 'Recommends Whitefield over the nearer JP Nagar, which cannot service 4x4 drivetrains.' },
    ],
    show: 'The centre and vehicle check under Activity.',
  },
  {
    id: 'test-drive',
    title: 'Home test drive for a new buyer',
    lang: 'en-IN',
    caller: '9900012345',
    proves: ['New caller, no verification needed', 'Demo car availability', '15 km home radius', 'CRM lead'],
    steps: [
      { say: 'I would like a home test drive of the Nova EV this Sunday.', expect: 'Switches to English and asks for name and pincode.' },
      { say: 'My name is Rahul, pincode 110017.', expect: 'Finds Okhla, which has a Nova EV demo car.' },
      { say: 'Around 11 in the morning, at B-12 Shivalik Road, Malviya Nagar.', expect: 'Checks the slot and reads back the booking.' },
      { say: 'Yes, please book it.', expect: 'Gives the test drive ID and reminds Rahul to carry his driving licence.' },
    ],
    show: 'The CRM test-drive record with the assigned sales consultant.',
  },
  {
    id: 'roadside',
    title: 'Flat tyre on the highway',
    lang: 'ta-IN',
    caller: '9840000003',
    proves: ['Tamil', 'Safety questions first', 'Coverage check', 'Dispatch with arrival time'],
    steps: [
      { say: 'என் கார் டயர் பஞ்சர் ஆகிவிட்டது, நான் ஹைவேயில் இருக்கிறேன்.', expect: 'Switches to Tamil and asks whether everyone is safe.' },
      { say: 'எல்லாரும் பாதுகாப்பாக இருக்கிறோம், யாருக்கும் அடிபடவில்லை.', expect: 'Asks for the vehicle number and the exact location.' },
      { say: 'T N 0 9 C X 4 4 5 5, OMR Perungudi toll அருகில், பின்கோடு 600096', expect: 'Dispatches help under active roadside cover, with a case ID and arrival time.' },
    ],
    show: 'The roadside platform record, and the tracking link in the WhatsApp preview.',
  },
  {
    id: 'paid-roadside',
    title: 'Troubleshooting, then paid roadside help',
    lang: 'gu-IN',
    caller: '9870000007',
    proves: ['Gujarati', 'Step-by-step troubleshooting', 'Expired cover: charges and consent'],
    steps: [
      { say: 'મારી ગાડી ચાલુ નથી થતી.', expect: 'Guides one step at a time from the FAQ.' },
      { say: 'હજી પણ ચાલુ નથી થતી.', expect: 'Offers roadside assistance.' },
      { say: 'G J 0 1 R T 5 5 6 6, SG Highway, પિનકોડ 380015', expect: 'Explains the roadside cover has expired and quotes the charges.' },
      { say: 'હા, ચાર્જ મંજૂર છે.', expect: 'Dispatches paid assistance.' },
    ],
    show: 'The FAQ search under Activity, and paid coverage in the roadside record.',
  },
  {
    id: 'status-complaint',
    title: 'Workshop status, then a complaint',
    lang: 'te-IN',
    caller: '9850000004',
    proves: ['Telugu', 'Live job status', 'Complaint ticket with callback time'],
    steps: [
      { say: 'నా కారు ఎప్పుడు రెడీ అవుతుంది?', expect: 'Switches to Telugu and asks for the registration number.' },
      { say: 'T S 0 9 E Z 2 2 1 0', lang: 'en-IN', expect: 'Reads out job card JC-7781: final road test and wash, ready today at 6 PM.' },
      { say: 'సర్వీస్ తర్వాత AC సరిగ్గా పనిచేయడం లేదు, కంప్లైంట్ ఇవ్వాలి.', expect: 'Raises a complaint ticket and gives the callback time.' },
    ],
    show: 'The CRM ticket under Records.',
  },
  {
    id: 'feature-help',
    title: 'Feature help with a WhatsApp follow-up',
    lang: 'bn-IN',
    caller: '9830000006',
    proves: ['Bengali', 'FAQ-guided help', 'WhatsApp info'],
    steps: [
      { say: 'আমার ফোন গাড়ির সাথে ব্লুটুথে কানেক্ট হচ্ছে না।', expect: 'Switches to Bengali and walks through re-pairing, one step at a time.' },
      { say: 'হ্যাঁ, স্টেপগুলো হোয়াটসঅ্যাপে পাঠিয়ে দিন।', expect: 'Sends the steps on WhatsApp.' },
    ],
    show: 'The WhatsApp preview.',
  },
  {
    id: 'engineer-visit',
    title: 'EV charging fault, doorstep engineer',
    lang: 'en-IN',
    caller: '9840000003',
    proves: ['Troubleshooting leading to an engineer visit', 'Visit charge based on warranty'],
    steps: [
      { say: 'My Nova EV is not charging at home.', expect: 'Switches to English, asks for the registration number, then suggests checks.' },
      { say: 'T N 0 9 C X 4 4 5 5', expect: 'Verifies Karthik.' },
      { say: 'I tried another socket and the car shows a charging fault.', expect: 'Offers a doorstep engineer visit.' },
      { say: 'Tomorrow morning, at 14 Rajan Street, T Nagar, pincode 600017.', expect: 'Confirms the time window and says there is no visit charge under warranty.' },
      { say: 'Yes, confirm it.', expect: 'Gives the visit ID.' },
    ],
    show: 'The dealer system doorstep-visit record.',
  },
  {
    id: 'language-switch',
    title: 'Switching languages mid-call',
    lang: 'hi-IN',
    caller: '9810000001',
    proves: ['Detects the language from speech', 'Honours explicit language requests'],
    steps: [
      { say: 'Hi, I want to book a service for my car.', lang: 'en-IN', expect: 'Switches to English.' },
      { say: 'अब हिंदी में बात कीजिए।', expect: 'Switches back to Hindi.' },
      { say: 'தமிழில் பேசலாமா?', lang: 'ta-IN', expect: 'Switches to Tamil.' },
    ],
    show: 'The language name under the orb, and the switch markers in the conversation.',
  },
  {
    id: 'handoff',
    title: 'Caller insists on a human',
    lang: 'hi-IN',
    caller: '9810000001',
    proves: ['Offers help once', 'Warm transfer with a summary'],
    steps: [
      { say: 'मुझे किसी executive से बात करनी है।', expect: 'Offers once to help.' },
      { say: 'नहीं, मुझे executive से ही बात करनी है।', expect: 'Transfers the call with a summary for the executive.' },
    ],
    show: 'The transfer banner, and the contact centre record under Records.',
  },
];

export const QUICK_PHRASES = [
  { label: 'Book a service', lang: 'hi-IN', text: 'मेरी गाड़ी की सर्विस बुक करनी है, शनिवार सुबह 10 बजे।' },
  { label: 'Home test drive', lang: 'en-IN', text: 'I want a home test drive of the Nova EV this weekend.' },
  { label: 'Car not starting', lang: 'hi-IN', text: 'Meri car start nahi ho rahi, dashboard ki lights bhi dim hain.' },
  { label: 'Flat tyre, Tamil', lang: 'ta-IN', text: 'என் கார் டயர் பஞ்சர் ஆகிவிட்டது, நான் ஹைவேயில் இருக்கிறேன்.' },
  { label: 'AC complaint, Telugu', lang: 'te-IN', text: 'సర్వీస్ తర్వాత నా కారు AC సరిగ్గా పనిచేయడం లేదు, కంప్లైంట్ ఇవ్వాలి.' },
  { label: 'Bluetooth help, Marathi', lang: 'mr-IN', text: 'माझा फोन कारला ब्लूटूथने कसा जोडायचा?' },
  { label: 'EV not charging, Kannada', lang: 'kn-IN', text: 'ನನ್ನ ನೋವಾ EV ಚಾರ್ಜ್ ಆಗುತ್ತಿಲ್ಲ, ಏನು ಮಾಡಬೇಕು?' },
  { label: 'Ask for a person', lang: 'hi-IN', text: 'मुझे किसी executive से बात करनी है।' },
];

export const TEST_PINCODES = [
  { pin: '110017', area: 'Malviya Nagar, New Delhi' },
  { pin: '110020', area: 'Okhla, New Delhi' },
  { pin: '122002', area: 'DLF Phase 3, Gurugram' },
  { pin: '201301', area: 'Sector 18, Noida' },
  { pin: '400053', area: 'Andheri West, Mumbai' },
  { pin: '400703', area: 'Vashi, Navi Mumbai' },
  { pin: '411057', area: 'Hinjewadi, Pune' },
  { pin: '411028', area: 'Hadapsar, Pune' },
  { pin: '560034', area: 'Koramangala, Bengaluru' },
  { pin: '560066', area: 'Whitefield, Bengaluru' },
  { pin: '560078', area: 'JP Nagar, Bengaluru' },
  { pin: '600017', area: 'T Nagar, Chennai' },
  { pin: '600096', area: 'Perungudi, Chennai' },
  { pin: '500081', area: 'Madhapur, Hyderabad' },
  { pin: '700091', area: 'Salt Lake, Kolkata' },
  { pin: '380015', area: 'Satellite, Ahmedabad' },
  { pin: '226010', area: 'Gomti Nagar, Lucknow' },
  { pin: '302017', area: 'Malviya Nagar, Jaipur' },
];

export const PRESENTER_FAQ = [
  {
    q: `Is any of this real customer data?`,
    a: `No. The brand, customers, vehicles, centres, prices and policies are fictional. WhatsApp messages and system writes are shown as previews and are not sent anywhere.`,
  },
  {
    q: `Which AI models does it use?`,
    a: `Three Sarvam AI models. Saaras v3 turns speech into text and detects the language. Sarvam-105B runs the conversation and decides which actions to take. Bulbul v3 speaks the replies in the voice Priya. Verification, slots, bookings and records are handled by regular code, not AI.`,
  },
  {
    q: `How does it switch languages?`,
    a: `Every turn, the app looks at what the caller just said: the script of the words, common English words, and the speech engine's language guess. Clear requests such as "English mein baat kijiye" switch immediately. Short words like "ok" or a registration number never flip the language. If a reply comes out in the wrong language, it is rewritten before it is spoken.`,
  },
  {
    q: `Can the agent make up a slot, price or booking?`,
    a: `No. Slots, centres, prices, policies and IDs come only from the system and the FAQ. Every booking needs two steps in code: a read-back summary, then a clear yes from the caller.`,
  },
  {
    q: `How is the caller verified?`,
    a: `By the calling number plus the vehicle registration number. If the vehicle belongs to a different number, the agent asks for the last 4 digits of the registered mobile and shares nothing until it matches. Roadside help skips verification, because the driver may not be the owner.`,
  },
  {
    q: `Why does a reply take a few seconds?`,
    a: `Each turn runs listen, think and speak one after another, and the agent may check the system more than once. A short filler line plays while it works. Live streaming of speech in both directions is the next step to cut this delay.`,
  },
  {
    q: `What happens if the caller insists on a human?`,
    a: `The agent offers once to help. If the caller asks again, it transfers the call and hands the executive a short summary, which appears under Records.`,
  },
  {
    q: `What would a call cost to run?`,
    a: `An estimated ₹1.95 per minute in model fees for a typical call, at Sarvam's pay-as-you-go prices checked in November 2026. Most of that is the voice; switching to Bulbul v4 Flash brings it to about ₹1.50. The phone line and hosting are extra.`,
  },
  {
    q: `Can it take real phone calls?`,
    a: `Not in this demo, which runs in the browser and picks the calling number from a list. In production it would connect through a telephony provider, or run on Sarvam's managed voice-agent platform.`,
  },
  {
    q: `Which systems are simulated?`,
    a: `The dealer management system, CRM, roadside dispatch, WhatsApp Business and the contact-centre transfer. Slots are generated per centre and date, with Saturday mornings deliberately busier.`,
  },
];