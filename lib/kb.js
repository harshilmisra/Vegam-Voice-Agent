// FICTIONAL DEMO CONTENT for the fictional "Maruti Motors" brand.
// Policies, prices and specifications are placeholders. Replace with the
// OEM's approved content before any real use.

export const KB_CATEGORIES = ['service', 'warranty', 'roadside', 'test_drive', 'sales', 'ev', 'features', 'troubleshooting'];

export const KB = [
  // ---------- service ----------
  {
    id: 'svc-interval', cat: 'service',
    q: 'How often should I service my car?',
    a: 'Petrol, diesel and CNG models need a periodic service every 10,000 km or 12 months, whichever comes first. Nova EV needs one every 15,000 km or 12 months. Heavy traffic, dusty roads or frequent fully loaded highway trips may need an earlier engine-oil change.',
    tags: ['service interval', 'schedule', 'when due', 'next service', 'periodic', 'kab karwani', 'km'],
  },
  {
    id: 'svc-free', cat: 'service',
    q: 'How many free services do I get?',
    a: 'Every new Maruti car gets 3 free services: 1st at 1,000 km or 1 month, 2nd at 5,000 km or 6 months, 3rd at 10,000 km or 12 months, whichever comes first. Labour is free; engine oil, filters and other consumables are charged. A free service lapses if not taken within its window.',
    tags: ['free service', 'complimentary', 'muft', 'first service', 'labour'],
  },
  {
    id: 'svc-cost', cat: 'service',
    q: 'How much does a periodic service cost?',
    a: 'Typical periodic service estimates including GST: Chakra Rs 3,800 to 5,200; Kaveri Rs 4,500 to 6,200; Sahyadri petrol Rs 5,500 to 7,500; Sahyadri diesel Rs 6,500 to 9,000; Nova EV Rs 2,200 to 3,500. The final bill depends on parts that need replacement. The service advisor shares an estimate on WhatsApp, and no extra work is done without your approval.',
    tags: ['price', 'cost', 'estimate', 'charges', 'kitna', 'kharcha', 'bill', 'rate'],
  },
  {
    id: 'svc-duration', cat: 'service',
    q: 'How long does a service take?',
    a: 'A periodic service takes 4 to 6 hours; cars dropped before 11 AM are usually ready the same evening. Express Service finishes a routine periodic service in about 2 hours when no extra repairs are needed. Body and paint jobs take 2 to 5 working days depending on the damage.',
    tags: ['time', 'duration', 'how long', 'same day', 'express', 'kitna time', 'delivery'],
  },
  {
    id: 'svc-pickup', cat: 'service',
    q: 'Do you offer pick-up and drop for service?',
    a: 'Yes. Free pick-up and drop is available within 15 km of the service centre and must be booked at least 4 hours ahead. Our driver carries an ID and a job card. Please keep valuables out of the car.',
    tags: ['pickup', 'pick up', 'drop', 'doorstep', 'ghar se', 'collect car', 'driver'],
  },
  {
    id: 'svc-docs', cat: 'service',
    q: 'What should I bring for a service?',
    a: 'Bring the RC or a copy, the service booklet if you have one, and your last job card. For a warranty repair, also carry the purchase invoice. Remove valuables before handing over the car.',
    tags: ['documents', 'papers', 'rc', 'booklet', 'what to bring', 'kya lana'],
  },
  {
    id: 'svc-hours-payment', cat: 'service',
    q: 'What are the workshop timings and payment options?',
    a: 'Service centres are open Monday to Saturday, 9 AM to 6:30 PM, and closed on Sunday. Showrooms are open every day, 10 AM to 7:30 PM. You can pay by UPI, debit or credit card, net banking or cash. Estimates and final bills are shared on WhatsApp.',
    tags: ['timing', 'hours', 'open', 'sunday', 'holiday', 'payment', 'upi', 'card', 'cash'],
  },
  {
    id: 'svc-tracking', cat: 'service',
    q: 'How can I track my car while it is in the workshop?',
    a: 'You get WhatsApp updates at each stage: job card opened, estimate approval, work in progress, washing, and ready for delivery. You can also call with the job card number or registration number for the current status.',
    tags: ['status', 'track', 'update', 'job card', 'ready', 'kab milegi', 'workshop'],
  },

  // ---------- warranty ----------
  {
    id: 'war-standard', cat: 'warranty',
    q: 'What warranty do I get on my car?',
    a: 'Standard warranty is 3 years or 100,000 km, whichever comes first, and covers manufacturing defects in parts and workmanship. On Nova EV, the high-voltage battery and motor are covered for 8 years or 160,000 km.',
    tags: ['warranty', 'guarantee', 'coverage', 'battery warranty', 'years'],
  },
  {
    id: 'war-extended', cat: 'warranty',
    q: 'Can I buy an extended warranty?',
    a: 'Yes. Extended warranty stretches cover up to 5 years or 125,000 km. It can be bought any time before the standard warranty ends; after the first year it needs a short vehicle inspection at a service centre.',
    tags: ['extended warranty', 'extend', 'ew', 'buy warranty', 'badhana'],
  },
  {
    id: 'war-exclusions', cat: 'warranty',
    q: 'What is not covered under warranty?',
    a: 'Not covered: normal wear-and-tear parts such as brake pads, clutch plate, wiper blades and bulbs; tyres (covered by the tyre maker); damage from accidents, flooding or non-genuine accessories; and cars used commercially without declaration.',
    tags: ['not covered', 'exclusion', 'wear and tear', 'clutch', 'brake pad', 'tyres', 'claim rejected'],
  },
  {
    id: 'war-claim', cat: 'warranty',
    q: 'How do I make a warranty claim?',
    a: 'Book a service visit and mention the warranty concern. The service advisor inspects the car and raises the claim; parts approval usually takes 1 to 2 working days. Approved warranty repairs are free of cost.',
    tags: ['warranty claim', 'claim', 'free repair', 'defect', 'replace under warranty'],
  },

  // ---------- roadside ----------
  {
    id: 'rsa-cover', cat: 'roadside',
    q: 'What does roadside assistance cover?',
    a: '24x7 roadside assistance is included for the warranty period, anywhere in India. It covers flat-tyre help, battery jump-start, emergency fuel delivery (you pay only for fuel, up to 5 litres), key lockout help, minor on-spot repairs, and towing up to 50 km to the nearest Maruti workshop. Nova EV, automatics and 4x4s are always moved on a flatbed.',
    tags: ['roadside assistance', 'rsa', 'breakdown', 'towing', 'tow', 'help on road', 'flatbed', 'emergency'],
  },
  {
    id: 'rsa-renew', cat: 'roadside',
    q: 'My roadside assistance has expired. What now?',
    a: 'Roadside assistance can be renewed for Rs 1,499 a year at any Maruti centre. Without active cover we still help on a paid basis: Rs 999 call-out charge plus Rs 45 per km for towing, and fuel at actuals.',
    tags: ['rsa expired', 'renew', 'renewal', 'paid assistance', 'charges', 'expire'],
  },
  {
    id: 'rsa-safety', cat: 'roadside',
    q: 'What should I do if my car breaks down on the road?',
    a: 'Switch on hazard lights and move to the left shoulder if you can. Get everyone out on the side away from traffic and stand behind the barrier. Place the warning triangle about 50 metres behind the car. Do not stand behind the car. If anyone is hurt, dial 112 first.',
    tags: ['breakdown safety', 'highway', 'stuck', 'stranded', 'band ho gayi', 'safe', 'accident'],
  },

  // ---------- test drive and sales ----------
  {
    id: 'td-booking', cat: 'test_drive',
    q: 'How do I book a test drive?',
    a: 'Test drives are free and take about 30 minutes. You can take one at the showroom, or at home if you are within 15 km of the showroom. A sales consultant accompanies every test drive.',
    tags: ['test drive', 'trial', 'demo drive', 'home test drive', 'chala ke dekhna'],
  },
  {
    id: 'td-docs', cat: 'test_drive',
    q: 'What do I need for a test drive?',
    a: 'The person driving must carry an original, valid driving licence and be at least 18. For a home test drive, the licence holder must be present. Test drives run on public roads chosen by the showroom.',
    tags: ['driving licence', 'license', 'dl', 'documents', 'age', 'requirement'],
  },
  {
    id: 'sales-lineup', cat: 'sales',
    q: 'Which models do you sell and what do they cost?',
    a: 'Indicative ex-showroom prices: Chakra hatchback (1.2 petrol manual or AMT, and CNG) Rs 6.2 to 8.4 lakh; Kaveri sedan (1.5 petrol manual or automatic) Rs 9.5 to 13.2 lakh; Sahyadri mid-size SUV (1.5 turbo petrol, 2.0 diesel manual or automatic, and diesel automatic 4x4) Rs 14.5 to 22.9 lakh; Nova EV compact electric SUV (Standard and Long Range) Rs 15.9 to 19.8 lakh. On-road price depends on city and insurance; the showroom shares an exact quote.',
    tags: ['models', 'price', 'cost', 'lakh', 'variants', 'buy', 'new car', 'kimat', 'on road', 'lineup', 'chakra', 'kaveri', 'sahyadri', 'nova'],
  },

  // ---------- EV ----------
  {
    id: 'ev-charging', cat: 'ev',
    q: 'How long does Nova EV take to charge?',
    a: 'With the 7.4 kW home wallbox, 0 to 100 percent takes about 5.5 hours (Standard Range) or 7.5 hours (Long Range). On a 60 kW DC fast charger, 10 to 80 percent takes about 40 minutes (SR) or 50 minutes (LR). The portable 15 A charger takes 14 to 18 hours. Scheduled charging is under Settings, then EV, then Charging schedule, or in the Maruti Connect app.',
    tags: ['charging time', 'charge', 'charger', 'fast charging', 'wallbox', 'dc', 'home charging', 'schedule charging'],
  },
  {
    id: 'ev-range', cat: 'ev',
    q: 'Why is my EV range lower than expected?',
    a: 'Claimed range is 320 km (SR) and 450 km (LR). Real range drops with high speed, heavy AC use, full load and low tyre pressure. To improve it: use Eco mode, set regeneration to level 3, pre-cool the cabin while plugged in, keep tyres at 36 psi cold, and hold steady speeds around 80 km/h on highways.',
    tags: ['range', 'mileage', 'km per charge', 'battery drain', 'efficiency', 'range kam'],
  },
  {
    id: 'ev-regen', cat: 'ev',
    q: 'How does regenerative braking work on Nova EV?',
    a: 'Use the paddles behind the steering wheel to choose regeneration level 0 to 3. Level 3 gives near one-pedal driving in city traffic. Regeneration does not hold the car on a slope, so use the brake to stop fully.',
    tags: ['regen', 'regenerative', 'one pedal', 'paddle', 'braking'],
  },

  // ---------- features ----------
  {
    id: 'feat-bluetooth', cat: 'features',
    q: 'How do I connect my phone via Bluetooth?',
    a: 'On the touchscreen go to Settings, then Connections, then Bluetooth, then Add device. On your phone, select MARUTI followed by four digits and confirm the PIN shown on both screens. Up to 5 phones can be stored and 2 connected at once.',
    tags: ['bluetooth', 'pair', 'connect phone', 'mobile connect', 'calls', 'music'],
  },
  {
    id: 'feat-projection', cat: 'features',
    q: 'Does my car support Android Auto and Apple CarPlay?',
    a: 'Kaveri, Sahyadri and Nova EV support wireless Android Auto and Apple CarPlay; Chakra supports them with a cable through the USB-C port. For first-time setup, keep the phone unlocked with Bluetooth and Wi-Fi on, and accept the prompts on the phone.',
    tags: ['android auto', 'carplay', 'apple', 'wireless', 'projection', 'maps on screen'],
  },
  {
    id: 'feat-app', cat: 'features',
    q: 'What can I do with the Maruti Connect app?',
    a: 'Maruti Connect lets you lock or unlock remotely, pre-cool the cabin (automatic and EV models), see live location, set geo-fence and speed alerts, view trip history and book service. Activate it with your registered mobile number. The connected-car subscription is free for the first 3 years.',
    tags: ['app', 'connected car', 'remote', 'location', 'geofence', 'maruti connect', 'pre cool'],
  },
  {
    id: 'feat-cruise', cat: 'features',
    q: 'How do I use cruise control?',
    a: 'Available on Kaveri automatic, Sahyadri and Nova EV. Press the cruise button on the right steering spoke, reach a speed above 40 km/h, then press SET minus. Use plus and minus to adjust. Pressing the brake or CANCEL switches it off.',
    tags: ['cruise control', 'cruise', 'highway speed', 'set speed'],
  },
  {
    id: 'feat-tpms', cat: 'features',
    q: 'What tyre pressure should I keep?',
    a: 'Recommended cold pressures: Chakra 33 psi, Kaveri 35 psi, Sahyadri 35 psi, Nova EV 36 psi. The label is also on the driver door frame. The TPMS screen shows each tyre; after inflating, the warning clears within a few minutes of driving. After rotating tyres, reset under Settings, then Vehicle, then TPMS.',
    tags: ['tyre pressure', 'tire', 'tpms', 'psi', 'air', 'hawa'],
  },
  {
    id: 'feat-keyless', cat: 'features',
    q: 'How does push-button start work, and what if the key battery is dead?',
    a: 'Press the brake (automatic) or clutch (manual) and press START. If the key battery is weak and the car says key not detected, hold the key fob against the START button and press it. The fob uses a CR2032 coin cell. A mechanical key inside the fob opens the driver door.',
    tags: ['push button', 'keyless', 'key fob', 'key not detected', 'remote battery', 'chabi'],
  },
  {
    id: 'feat-modes', cat: 'features',
    q: 'What do the drive modes, hill hold and 4x4 settings do?',
    a: 'Eco, Normal and Sport modes change throttle and gearshift response. Hill hold keeps the car still for about 2 seconds when you move from brake to accelerator on a slope. Sahyadri 4x4 adds Snow, Mud and Sand modes; select 4L only at a standstill in Neutral, for steep or slippery crawling.',
    tags: ['drive mode', 'eco', 'sport', 'hill hold', '4x4', '4wd', 'terrain', 'esp'],
  },
  {
    id: 'feat-cng', cat: 'features',
    q: 'How does the CNG system work on Chakra CNG?',
    a: 'The car starts on petrol and switches to CNG automatically after a few seconds. The CNG button on the dashboard switches fuels manually. Always refuel CNG with the engine off and everyone out of the car. The CNG cylinder must be hydro-tested every 3 years by law.',
    tags: ['cng', 'gas', 'switch fuel', 'hydro test', 'cylinder'],
  },

  // ---------- troubleshooting ----------
  {
    id: 'ts-no-start', cat: 'troubleshooting',
    q: 'My car is not starting',
    a: 'Most no-start cases come from gear position, a weak key battery or a weak 12V battery.',
    steps: [
      'Automatic or AMT: put the gear in P. Manual: neutral with the clutch fully pressed.',
      'Press the brake firmly while pressing START.',
      'If the screen says key not detected, hold the key fob against the START button and press it.',
      'Check the dashboard lights. Very dim or no lights, or only a clicking sound, means the 12V battery is weak.',
      'If the engine cranks but does not start, wait 30 seconds before trying again. Diesel: wait for the glow-plug light to go off. Do not crank more than 3 times.',
    ],
    escalate: 'No dashboard lights, a clicking sound, or still not starting after 3 attempts.',
    action: 'roadside_assistance',
    tags: ['not starting', 'wont start', 'start nahi', 'start problem', 'dead', 'crank', 'self nahi'],
  },
  {
    id: 'ts-battery', cat: 'troubleshooting',
    q: 'The 12V battery is dead',
    a: 'A dead 12V battery usually comes from lights or accessories left on, the car parked for over 2 weeks, or a battery older than 3 years.',
    steps: [
      'Switch off all lights and accessories.',
      'Do not try to push-start an automatic, AMT or EV.',
      'Roadside assistance can do a safe jump-start.',
      'After a jump-start, drive for at least 30 minutes without switching off.',
    ],
    escalate: 'The battery goes flat again within a few days.',
    action: 'roadside_assistance',
    tags: ['battery dead', 'battery down', 'jump start', 'battery khatam', 'discharge', '12v'],
  },
  {
    id: 'ts-check-engine', cat: 'troubleshooting',
    q: 'The engine check light is on',
    a: 'A steady amber engine light means the car has logged a fault; it is usually safe to drive gently to a workshop within a few days. A flashing light means an engine misfire and can damage the catalytic converter.',
    steps: [
      'Check that the fuel cap is closed tightly; a loose cap can trigger the light.',
      'If the light is steady and the car drives normally, book a service visit.',
      'If the light is flashing, or the car shakes or loses power, slow down and stop at a safe place.',
    ],
    escalate: 'Light flashing, power loss or shaking.',
    action: 'service_booking, or roadside_assistance if flashing',
    tags: ['check engine', 'engine light', 'mil', 'warning light', 'yellow light', 'malfunction'],
  },
  {
    id: 'ts-overheat', cat: 'troubleshooting',
    q: 'The engine is overheating or the temperature warning is on',
    a: 'Overheating can quickly damage the engine. Safety comes first.',
    steps: [
      'Stop at a safe place as soon as possible and switch off the AC.',
      'Let the engine idle for 1 minute, then switch it off.',
      'Do not open the radiator or coolant cap while hot; hot coolant can cause severe burns.',
      'After 30 minutes, check the coolant level in the reservoir against the MIN mark.',
    ],
    escalate: 'Coolant low or leaking, steam, or the warning comes back. Do not drive further.',
    action: 'roadside_assistance',
    tags: ['overheating', 'overheat', 'temperature', 'garam', 'steam', 'dhuan', 'coolant', 'radiator'],
  },
  {
    id: 'ts-red-warning', cat: 'troubleshooting',
    q: 'A red oil pressure or brake warning light is on',
    a: 'A red warning light means stop. Driving on can cause serious engine damage or unsafe braking.',
    steps: [
      'Stop safely and switch off the engine.',
      'Brake warning: check that the parking brake is fully released. If the light stays on, do not drive.',
      'Oil warning: wait 5 minutes and check the dipstick. Do not drive with this light on, even if the oil level looks fine.',
    ],
    escalate: 'Any red oil or brake light that stays on.',
    action: 'roadside_assistance',
    tags: ['red light', 'oil pressure', 'oil light', 'brake light', 'brake warning', 'brake fail'],
  },
  {
    id: 'ts-ac', cat: 'troubleshooting',
    q: 'The AC is not cooling',
    a: 'Weak cooling is often a setting or a blocked cabin filter.',
    steps: [
      'Make sure the AC button is on, the temperature is at its lowest and the fan is at medium or high.',
      'Use recirculation mode on hot days, and open the windows for the first minute to let hot air out.',
      'If airflow is weak from all vents, the cabin filter may be clogged.',
    ],
    escalate: 'Still warm air after 10 minutes, a bad smell, or water dripping inside the cabin.',
    action: 'service_booking (ac_service)',
    tags: ['ac', 'aircon', 'cooling', 'thanda nahi', 'ac not working', 'hot air'],
  },
  {
    id: 'ts-tyre', cat: 'troubleshooting',
    q: 'Flat tyre or low tyre pressure warning',
    a: 'Check whether a tyre is actually flat before driving further.',
    steps: [
      'Check the TPMS screen to see which tyre is low.',
      'If it is only slightly low, drive slowly to the nearest air pump and inflate to the pressure on the door label.',
      'If the tyre is flat, switch on hazard lights and stop on firm, level ground away from traffic.',
      'Chakra, Kaveri and Sahyadri carry a spare under the boot floor. Nova EV has a puncture repair kit and compressor.',
    ],
    escalate: 'On a highway, in an unsafe location, no spare, or unable to change it.',
    action: 'roadside_assistance',
    tags: ['flat tyre', 'puncture', 'tyre burst', 'tpms warning', 'pankchar', 'spare wheel', 'stepney'],
  },
  {
    id: 'ts-infotainment', cat: 'troubleshooting',
    q: 'The touchscreen is frozen or blank',
    a: 'A restart usually fixes a frozen screen.',
    steps: [
      'Press and hold the volume or power knob for 10 seconds until the screen restarts.',
      'If it is still frozen, switch off the car, lock it, wait 5 minutes and start again.',
      'Ask for a software update check at your next service.',
    ],
    escalate: 'The problem keeps coming back, or the screen flickers.',
    action: 'service_booking or raise_complaint',
    tags: ['screen', 'infotainment', 'touchscreen', 'hang', 'freeze', 'blank', 'display', 'music system'],
  },
  {
    id: 'ts-bluetooth', cat: 'troubleshooting',
    q: 'My phone will not connect to the car',
    a: 'Pairing problems are usually solved by pairing again.',
    steps: [
      'Turn Bluetooth off and on again on the phone.',
      'Delete MARUTI from the phone, and delete the phone from the car under Settings, then Connections, then Bluetooth.',
      'Pair again, and make sure no other stored phone is connecting at the same time.',
    ],
    escalate: 'Still fails after pairing again.',
    action: 'service_booking',
    tags: ['bluetooth not connecting', 'phone not connecting', 'pairing failed', 'carplay not working', 'android auto not working'],
  },
  {
    id: 'ts-ev-charging', cat: 'troubleshooting',
    q: 'My Nova EV is not charging',
    a: 'Most charging stops are caused by the charger, the plug, or a charging schedule.',
    steps: [
      'Check that the charger is powered and its light is on.',
      'Push the plug in fully until it clicks and the port light turns on.',
      'Check that a charging schedule is not delaying the start, under Settings, then EV, then Charging schedule.',
      'Try another charger or socket if possible.',
    ],
    escalate: 'The car shows a charging fault message, or will not charge on any charger.',
    action: 'engineer_visit',
    tags: ['not charging', 'charging problem', 'charge nahi', 'charger not working', 'ev charging fault'],
  },
  {
    id: 'ts-brake-noise', cat: 'troubleshooting',
    q: 'There is noise when braking',
    a: 'A light squeal on the first few stops after rain or overnight parking is normal surface rust. Grinding or a metallic sound means worn brake pads.',
    steps: [
      'If the squeal goes away after a few stops, no action is needed.',
      'If there is grinding, pedal vibration, or the car pulls to one side while braking, avoid long drives.',
    ],
    escalate: 'Grinding, pulling to one side, or a soft brake pedal.',
    action: 'service_booking',
    tags: ['brake noise', 'squeal', 'grinding', 'brake sound', 'awaaz'],
  },
  {
    id: 'ts-dpf', cat: 'troubleshooting',
    q: 'The DPF warning light is on (diesel)',
    a: 'The diesel particulate filter cleans itself during steady, faster drives. Short city trips can fill it.',
    steps: [
      'When safe, drive at a steady 60 km/h or more for 15 to 20 minutes on a highway (manual: 3rd gear or higher).',
      'Avoid switching the engine off while the light is on.',
    ],
    escalate: 'The light stays on after the drive, or starts flashing.',
    action: 'service_booking',
    tags: ['dpf', 'particulate filter', 'diesel light', 'regeneration'],
  },
  {
    id: 'ts-amt', cat: 'troubleshooting',
    q: 'The AMT gearbox feels jerky',
    a: 'An AMT briefly pauses power during each gear change; this is normal.',
    steps: [
      'Ease off the accelerator slightly as the gear changes.',
      'In slow traffic, use creep: release the brake and let the car move without pressing the accelerator.',
      'Use manual mode (plus and minus) on climbs.',
    ],
    escalate: 'A gear warning light, or the car does not move in D.',
    action: 'service_booking, or roadside_assistance if the car does not move',
    tags: ['amt', 'jerk', 'jerky', 'gear shift', 'automatic gearbox', 'jhatka'],
  },
];

// ---------- lightweight retrieval ----------
// Weighted keyword match (tags 3, question 2, answer 1) with prefix matching
// and a few English/Hinglish synonyms. Enough for ~40 entries; swap for
// embeddings once the KB grows (see ARCHITECTURE.md).

const STOP = new Set([
  'the', 'a', 'an', 'is', 'are', 'am', 'my', 'i', 'to', 'of', 'in', 'on', 'for', 'and', 'or', 'how', 'what',
  'do', 'does', 'did', 'can', 'could', 'it', 'its', 'with', 'me', 'please', 'not', 'be', 'will', 'should',
  'when', 'why', 'at', 'this', 'that', 'from', 'about', 'your', 'you', 'there', 'have', 'has', 'get', 'want',
  'need', 'car', 'vehicle', 'maruti', 'gaadi', 'kya', 'hai', 'ka', 'ki', 'ke', 'mera', 'meri', 'mere', 'kaise',
  'se', 'ko', 'mein', 'hain', 'ho', 'raha', 'rahi', 'nahi', 'na', 'aur', 'bhi',
]);

const SYN = {
  puncture: ['flat', 'tyre'], tire: ['tyre'], tires: ['tyre'], flat: ['puncture'],
  overheat: ['temperature', 'coolant'], hot: ['overheat', 'temperature'], heating: ['overheat'],
  price: ['cost', 'estimate'], cost: ['price'], expensive: ['cost'],
  breakdown: ['roadside', 'towing'], tow: ['towing', 'roadside'], rsa: ['roadside'], stuck: ['roadside', 'breakdown'],
  mileage: ['range', 'efficiency'], carplay: ['projection'], android: ['projection'],
  license: ['licence'], licence: ['license'], aircon: ['ac'], cooling: ['ac'],
  screen: ['infotainment', 'display'], display: ['screen'], guarantee: ['warranty'],
};

function tokens(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/)
    .filter((t) => t.length > 1 && !STOP.has(t));
}

const INDEX = KB.map((e) => ({
  e,
  fields: [
    [new Set(tokens(e.tags.join(' '))), 3],
    [new Set(tokens(e.q)), 2],
    [new Set(tokens(`${e.a} ${(e.steps || []).join(' ')}`)), 1],
  ],
}));

function matches(qt, set) {
  if (set.has(qt)) return true;
  if (qt.length < 4) return false;
  for (const t of set) if (t.length >= 4 && (t.startsWith(qt) || qt.startsWith(t))) return true;
  return false;
}

export function searchKB(query, category) {
  const base = tokens(query);
  const qts = new Set(base.flatMap((t) => [t, ...(SYN[t] || [])]));
  if (!qts.size) return { status: 'EMPTY_QUERY', next: 'Search again with English keywords.' };

  const scored = INDEX.map(({ e, fields }) => {
    let score = 0;
    for (const qt of qts) {
      for (const [set, w] of fields) {
        if (matches(qt, set)) { score += w; break; } // fields are ordered by weight
      }
    }
    if (category && e.cat === category) score += 2;
    return { e, score };
  })
    .filter((x) => x.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  if (!scored.length) {
    return { status: 'NO_MATCH', next: 'Say you do not have that information. Do not guess. Offer to raise a query or transfer to an executive.' };
  }
  return {
    status: 'OK',
    results: scored.map(({ e }) => ({
      id: e.id, category: e.cat, question: e.q, answer: e.a,
      steps: e.steps, escalate_if: e.escalate, suggested_action: e.action,
    })),
  };
}