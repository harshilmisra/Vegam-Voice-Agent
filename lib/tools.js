// Agent tools: the JSON schemas the LLM sees, plus demo implementations.
// Writes go to ctx.events (WhatsApp messages and internal-system JSON records
// shown in the UI) and to ctx.state, which the browser holds and sends back
// each turn. Nothing is persisted on the server.

import {
  SKUS, MODELS, LOCATIONS, CUSTOMERS, CAP_LABELS, SERVICE_HOURS, SHOWROOM_HOURS, SEED_REQUESTS,
  geocodePincode, roadKm, mapModel, formatPhone, maskPhone, findCustomerByPhone, openRequestsFor,
} from './data';
import { todayISO, minutesNowIST, isValidISO, addDaysISO, weekday, prettyDate, toMin, to12h } from './time';
import { searchKB, KB_CATEGORIES } from './kb';

// ---------- text and number helpers ----------

// Indic digit blocks (Devanagari, Bengali, Gurmukhi, Gujarati, Odia, Tamil,
// Telugu, Kannada, Malayalam) start at code points ending in 0x66 or 0xE6,
// so (codepoint - 6) % 16 is the digit value.
const INDIC_DIGITS = /[\u0966-\u096F\u09E6-\u09EF\u0A66-\u0A6F\u0AE6-\u0AEF\u0B66-\u0B6F\u0BE6-\u0BEF\u0C66-\u0C6F\u0CE6-\u0CEF\u0D66-\u0D6F]/g;
export const asciiDigits = (s) => String(s ?? '').replace(INDIC_DIGITS, (ch) => String((ch.codePointAt(0) - 6) % 16));
const digitsOnly = (s) => asciiDigits(s).replace(/\D/g, '');
export const normalizeReg = (s) => asciiDigits(s).toUpperCase().replace(/[^A-Z0-9]/g, '');

export function spellReg(r) {
  const m = /^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{1,4})$/.exec(r || '');
  return m ? [m[1], m[2], m[3], m[4]].filter(Boolean).join(' ') : r;
}

function lev(a, b) {
  const dp = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

// Deterministic 0..1 hash: the same centre, date and time always gives the same availability.
function hash01(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

const pick = (arr, seed) => arr[Math.floor(hash01(seed) * arr.length)];
const newId = (prefix) => `${prefix}-${Math.floor(10000 + Math.random() * 90000)}`;
const istStamp = (ms) => new Date(ms).toLocaleString('en-IN', {
  timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
});

function normTime(s) {
  const m = /(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?/i.exec(asciiDigits(s));
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2] || 0);
  const ap = (m[3] || '').toLowerCase();
  if (ap === 'pm' && h < 12) h += 12;
  if (ap === 'am' && h === 12) h = 0;
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

// ---------- lookups ----------

const ALL_VEHICLES = CUSTOMERS.flatMap((c) => c.vehicles.map((v) => ({ customer: c, v })));
const findVehicle = (reg) => ALL_VEHICLES.find((x) => x.v.reg === reg) || null;
const centreById = (id) => LOCATIONS.find((l) => l.id === String(id || '').trim().toUpperCase()) || null;
const rankCentres = (from) => LOCATIONS.map((l) => ({ l, km: roadKm(from, l) })).sort((a, b) => a.km - b.km);
const missingCaps = (loc, req) => req.filter((c) => !loc.caps.includes(c)).map((c) => CAP_LABELS[c]);
const hasDemo = (loc, model) => loc.demo_fleet.some((s) => SKUS[s].model === model);
const modelList = () => Object.values(MODELS).map((m) => `${m.name} (${m.segment})`);

const SERVICE_TYPES = ['periodic_service', 'free_service', 'general_repair', 'ac_service', 'wheel_alignment', 'ev_health_check', 'body_paint', 'other'];
const serviceReqs = (sku, type) => [...SKUS[sku].requires, ...(type === 'body_paint' ? ['body'] : [])];
const label = (s) => String(s).replace(/_/g, ' ');

function serviceDue(v) {
  const interval = SKUS[v.sku].fuel === 'Electric' ? 15000 : 10000;
  const dueDate = addDaysISO(v.last_service_date, 365);
  return { due_by_date: dueDate, due_by_km: v.last_service_km + interval, overdue_by_date: dueDate < todayISO() };
}

export function vehicleInfo(v) {
  const s = SKUS[v.sku];
  const t = todayISO();
  return {
    registration_number: v.reg,
    spoken_registration: spellReg(v.reg),
    sku: v.sku,
    model: MODELS[s.model].name,
    variant: s.variant,
    fuel: s.fuel,
    colour: v.colour,
    purchased_on: v.purchase_date,
    last_service: `${v.last_service_date} at ${v.last_service_km.toLocaleString('en-IN')} km`,
    next_service: serviceDue(v),
    warranty: v.warranty_till >= t ? `active till ${v.warranty_till}` : `expired on ${v.warranty_till}`,
    extended_warranty_till: v.extended_warranty_till || null,
    battery_warranty_till: v.battery_warranty_till || null,
    roadside_assistance: v.rsa_valid_till >= t ? `active till ${v.rsa_valid_till}` : `expired on ${v.rsa_valid_till}`,
    free_services_left: v.free_services_left,
  };
}

// ---------- state and events ----------

function ensure(state) {
  state.bookings ||= [];
  state.tickets ||= [];
  state.rsa_cases ||= [];
  state.failed_verifications ||= 0;
  return state;
}

function resolveOwned(state, reg) {
  if (!state.verified) {
    return { error: { status: 'NOT_VERIFIED', next: 'Verify the caller first: ask for the vehicle registration number and call verify_caller.' } };
  }
  const r = reg ? normalizeReg(reg) : state.verified.registration_number;
  if (!state.verified.vehicles.includes(r)) {
    return { error: { status: 'VEHICLE_NOT_ON_ACCOUNT', vehicles_on_account: state.verified.vehicles.map(spellReg), next: 'Ask which of these vehicles the caller means.' } };
  }
  state.verified.registration_number = r;
  return findVehicle(r);
}

function record(ctx, system, action, payload) {
  ctx.events.push({ type: 'record', system, action, at: new Date().toISOString(), payload });
}

function whatsapp(ctx, template, lines) {
  ctx.events.push({
    type: 'whatsapp', to: formatPhone(ctx.state.caller_phone), template,
    body: lines.filter(Boolean).join('\n'), at: new Date().toISOString(),
  });
}

const sessionItems = (state) => [...state.bookings, ...state.tickets, ...state.rsa_cases];

function itemView(i) {
  return {
    id: i.id, kind: i.kind, status: i.status,
    details: i.label || i.detail,
    when: i.date ? slotOut(i.date, i.time).spoken : undefined,
  };
}

// ---------- slots ----------

const SLOT_TIMES = {
  service: ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'],
  test_drive: ['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'],
  engineer_visit: ['09:00-12:00', '12:00-15:00', '15:00-18:00'],
};
const WINDOW_DAYS = { service: 30, test_drive: 14, engineer_visit: 14 };
const LEAD_MIN = { service: 60, test_drive: 90, engineer_visit: 120 };
const BASE_BUSY = { service: 0.35, test_drive: 0.25, engineer_visit: 0.4 };

const isOpen = (purpose, date) => purpose === 'test_drive' || weekday(date) !== 'Sunday';
const slotKey = (purpose, model) => (purpose === 'test_drive' ? `test_drive:${model}` : purpose);
const spokenTime = (t) => (t.includes('-') ? `${to12h(t.split('-')[0])} to ${to12h(t.split('-')[1])}` : to12h(t));
const slotOut = (date, time) => ({ date, time, spoken: `${prettyDate(date)}, ${spokenTime(time)}` });

function checkDate(date, purpose) {
  if (!isValidISO(date)) return 'Date must be YYYY-MM-DD. Use the calendar in your instructions.';
  const t = todayISO();
  if (date < t) return `That date is in the past. Today is ${t}.`;
  const last = addDaysISO(t, WINDOW_DAYS[purpose]);
  if (date > last) return `Bookings open only up to ${WINDOW_DAYS[purpose]} days ahead (till ${last}).`;
  return null;
}

function slotFree(state, centreId, date, time, purpose, model) {
  if (!isOpen(purpose, date)) return false;
  if (date === todayISO() && toMin(time) < minutesNowIST() + LEAD_MIN[purpose]) return false;
  const key = slotKey(purpose, model);
  if (state.bookings.some((b) => b.status === 'CONFIRMED' && b.centre_id === centreId && b.date === date && b.time === time && b.slot_key === key)) {
    return false;
  }
  // Pre-filled demo load: busier on Saturdays and at 10-11 AM.
  const busy = BASE_BUSY[purpose] + (weekday(date) === 'Saturday' ? 0.25 : 0) + (/^1[01]:/.test(time) ? 0.15 : 0);
  return hash01(`${centreId}|${date}|${time}|${key}`) >= busy;
}

const freeSlots = (state, centreId, date, purpose, model) =>
  SLOT_TIMES[purpose].filter((t) => slotFree(state, centreId, date, t, purpose, model));

function snapSlot(purpose, input) {
  if (!input) return null;
  const list = SLOT_TIMES[purpose];
  if (list.includes(input)) return input;
  const t = normTime(input);
  if (!t) return null;
  const m = toMin(t);
  if (purpose === 'engineer_visit') return list.find((w) => m >= toMin(w) && m < toMin(w.split('-')[1])) || null;
  return list.reduce((best, s) => (Math.abs(toMin(s) - m) < Math.abs(toMin(best) - m) ? s : best), list[0]);
}

function alternatives(state, centreId, date, purpose, model, around) {
  const m = around ? toMin(around) : 0;
  const byCloseness = (arr) => (around ? arr.sort((a, b) => Math.abs(toMin(a) - m) - Math.abs(toMin(b) - m)) : arr);
  const out = byCloseness(freeSlots(state, centreId, date, purpose, model)).slice(0, 3).map((t) => slotOut(date, t));
  let d = date;
  for (let i = 0; i < 10 && out.length < 5; i++) {
    d = addDaysISO(d, 1);
    if (checkDate(d, purpose)) break;
    byCloseness(freeSlots(state, centreId, d, purpose, model)).slice(0, 2).forEach((t) => out.push(slotOut(d, t)));
  }
  return out.slice(0, 5);
}

// ---------- tools ----------

function verify_caller(args, ctx) {
  const { state } = ctx;
  const byPhone = findCustomerByPhone(state.caller_phone);
  const reg = normalizeReg(args.registration_number);

  if (!reg) {
    return byPhone
      ? { status: 'PHONE_MATCHED', customer_name: byPhone.name, vehicles_on_account: byPhone.vehicles.length, next: 'Ask for the registration number of the vehicle this call is about.' }
      : { status: 'PHONE_NOT_REGISTERED', next: 'Ask for the vehicle registration number. If the caller has no Maruti vehicle (for example a new buyer), continue without verification.' };
  }

  if (byPhone) {
    const own = byPhone.vehicles.find((v) => v.reg === reg);
    if (own) return markVerified(ctx, byPhone, own, 'CALLER_ID_AND_REGISTRATION');
    const near = byPhone.vehicles.filter((v) => lev(v.reg, reg) <= 2 || (reg.length >= 4 && v.reg.endsWith(reg.slice(-4))));
    if (near.length === 1) {
      return { status: 'PROBABLE_MATCH', candidate_registration: spellReg(near[0].reg), next: 'Read this number back. If the caller confirms, call verify_caller again with exactly this number.' };
    }
  }

  const other = findVehicle(reg);
  if (other) {
    const last4 = digitsOnly(args.registered_mobile_last4);
    if (last4.length === 4) {
      if (other.customer.phone.endsWith(last4)) return markVerified(ctx, other.customer, other.v, 'REGISTRATION_AND_MOBILE_LAST4');
      state.failed_verifications++;
      return {
        status: 'MOBILE_MISMATCH', attempts: state.failed_verifications,
        next: state.failed_verifications >= 2
          ? 'Do not reveal any vehicle details. Offer a transfer to a customer care executive.'
          : 'Politely ask once more for the last 4 digits of the mobile number registered with this vehicle.',
      };
    }
    return { status: 'REGISTERED_TO_OTHER_NUMBER', next: 'This vehicle is registered under a different mobile number. Do not reveal any details. Ask for the last 4 digits of the registered mobile, then call verify_caller with registered_mobile_last4.' };
  }

  state.failed_verifications++;
  return {
    status: 'NOT_FOUND', heard: spellReg(reg), attempts: state.failed_verifications,
    next: state.failed_verifications >= 2
      ? 'Offer a transfer to an executive, or continue as a new customer if the caller has no Maruti vehicle.'
      : 'Read back what you heard and ask the caller to repeat the registration number slowly, character by character.',
  };
}

function markVerified(ctx, customer, v, method) {
  const { state } = ctx;
  state.verified = {
    customer_id: customer.id, name: customer.name, registration_number: v.reg,
    vehicles: customer.vehicles.map((x) => x.reg), method, home_pincode: customer.pincode,
  };
  state.failed_verifications = 0;
  record(ctx, 'CRM', 'CALLER_VERIFIED', {
    call_id: state.call_id, customer_id: customer.id, method,
    caller_number: formatPhone(state.caller_phone), registration_number: v.reg,
  });
  const regs = new Set(state.verified.vehicles);
  const open = [
    ...openRequestsFor(customer).map(itemView),
    ...sessionItems(state).filter((i) => regs.has(i.registration_number)).map(itemView),
  ];
  return {
    status: 'VERIFIED', method,
    customer: { name: customer.name, city: customer.city, home_pincode: customer.pincode, preferred_language: customer.pref_lang },
    vehicle: vehicleInfo(v),
    other_vehicles: customer.vehicles.filter((x) => x.reg !== v.reg).map((x) => `${SKUS[x.sku].variant} (${spellReg(x.reg)})`),
    open_requests: open,
    note: method === 'REGISTRATION_AND_MOBILE_LAST4' ? 'Caller is on an unregistered number. Contact details can only be updated at a service centre.' : undefined,
  };
}

function find_nearest_centres(args, ctx) {
  const { state } = ctx;
  const pin = digitsOnly(args.pincode);
  if (!/^[1-9]\d{5}$/.test(pin)) return { status: 'INVALID_PINCODE', next: 'Ask for the 6-digit pincode again.' };
  const geo = geocodePincode(pin);
  if (!geo) {
    return { status: 'OUT_OF_DEMO_COVERAGE', covered_cities: [...new Set(LOCATIONS.map((l) => l.city))], next: 'Explain this network covers only these cities. Ask for a pincode in one of them or offer a transfer.' };
  }
  state.last_pincode = pin;

  const purpose = ['service', 'test_drive', 'engineer_visit'].includes(args.purpose) ? args.purpose : 'service';
  let req = [];
  let model = null;
  let vehicle = null;
  if (purpose === 'test_drive') {
    model = mapModel(args.model);
    if (!model) return { status: 'MODEL_REQUIRED', models: modelList(), next: 'Ask which model the caller wants to test drive.' };
  } else {
    const own = resolveOwned(state, args.registration_number);
    if (own.error) return own.error;
    vehicle = own.v;
    req = serviceReqs(vehicle.sku, args.service_type);
  }

  const maxKm = purpose === 'engineer_visit' ? 25 : Infinity;
  const all = rankCentres(geo).map(({ l, km }) => {
    if (purpose === 'test_drive') {
      const demo = l.demo_fleet.filter((s) => SKUS[s].model === model).map((s) => SKUS[s].variant);
      return { centre_id: l.id, name: l.name, address: l.address, distance_km: km, suitable: demo.length > 0, reason: demo.length ? `Demo cars: ${demo.join(', ')}` : `No ${MODELS[model].name} demo car here` };
    }
    const miss = missingCaps(l, req);
    const reason = miss.length ? `Cannot handle ${miss.join(' and ')}` : km > maxKm ? 'Outside the 25 km doorstep radius' : 'Can service this vehicle';
    return { centre_id: l.id, name: l.name, address: l.address, distance_km: km, suitable: !miss.length && km <= maxKm, reason };
  });

  const best = all.find((c) => c.suitable) || null;
  const shown = all.slice(0, 3);
  if (best && !shown.includes(best)) shown.push(best);
  const nearest = all[0];

  const out = {
    status: best ? 'OK' : 'NO_SUITABLE_CENTRE_NEARBY',
    caller_area: geo.label,
    location_approximate: geo.approx,
    centres: shown,
    recommended_centre_id: best ? best.centre_id : null,
    hours: purpose === 'test_drive' ? SHOWROOM_HOURS : SERVICE_HOURS,
  };
  if (vehicle) {
    out.vehicle_sku_check = { registration_number: spellReg(vehicle.reg), sku: vehicle.sku, variant: SKUS[vehicle.sku].variant, needs: req.map((c) => CAP_LABELS[c]) };
  }
  if (best && best.centre_id !== nearest.centre_id) {
    out.note = `Nearest centre ${nearest.name} (${nearest.distance_km} km) is not suitable: ${nearest.reason}. Recommend ${best.name} (${best.distance_km} km) and explain why.`;
  }
  if (!best) {
    out.next = purpose === 'engineer_visit'
      ? 'No doorstep visit possible here. Offer a workshop booking or roadside towing instead.'
      : 'Offer a transfer to an executive.';
  }
  return out;
}

function get_available_slots(args, ctx) {
  const { state } = ctx;
  const purpose = ['service', 'test_drive', 'engineer_visit'].includes(args.purpose) ? args.purpose : 'service';
  const loc = centreById(args.centre_id);
  if (!loc) return { status: 'UNKNOWN_CENTRE', next: 'Call find_nearest_centres first and use its centre_id.' };

  let model = null;
  if (purpose === 'test_drive') {
    model = mapModel(args.model);
    if (!model || !hasDemo(loc, model)) return { status: 'NO_DEMO_CAR', next: 'Use find_nearest_centres with purpose test_drive to find a showroom with this model.' };
  }
  const date = String(args.date || '');
  const bad = checkDate(date, purpose);
  if (bad) return { status: 'INVALID_DATE', message: bad };

  const base = { centre: loc.name, centre_id: loc.id, purpose };
  const around = args.preferred_time ? normTime(args.preferred_time) : null;

  if (!isOpen(purpose, date)) {
    return { ...base, status: 'CLOSED_ON_DATE', message: `${loc.name} workshop is closed on Sundays.`, alternatives: alternatives(state, loc.id, date, purpose, model, around) };
  }

  const want = snapSlot(purpose, args.preferred_time);
  if (want) {
    const note = around && purpose !== 'engineer_visit' && want !== around ? `No slot starts at ${to12h(around)}; nearest slot start is ${to12h(want)}.` : undefined;
    if (slotFree(state, loc.id, date, want, purpose, model)) return { ...base, status: 'AVAILABLE', slot: slotOut(date, want), note };
    return { ...base, status: 'REQUESTED_SLOT_UNAVAILABLE', requested: slotOut(date, want), alternatives: alternatives(state, loc.id, date, purpose, model, want), note };
  }

  const free = freeSlots(state, loc.id, date, purpose, model);
  if (free.length) return { ...base, status: 'AVAILABLE', date: prettyDate(date), free_slots: free.map((t) => slotOut(date, t)) };
  return { ...base, status: 'FULLY_BOOKED', date: prettyDate(date), alternatives: alternatives(state, loc.id, date, purpose, model, null) };
}

function book_service(args, ctx) {
  const { state } = ctx;
  const own = resolveOwned(state, args.registration_number);
  if (own.error) return own.error;
  const { customer, v } = own;
  const sku = SKUS[v.sku];

  const loc = centreById(args.centre_id);
  if (!loc) return { status: 'UNKNOWN_CENTRE', next: 'Call find_nearest_centres first.' };
  const type = SERVICE_TYPES.includes(args.service_type) ? args.service_type : 'periodic_service';
  if (type === 'ev_health_check' && sku.fuel !== 'Electric') return { status: 'INVALID_SERVICE_TYPE', next: 'EV health check is only for Nova EV. Use periodic_service or general_repair.' };
  if (type === 'free_service' && v.free_services_left < 1) return { status: 'NO_FREE_SERVICE_LEFT', next: 'Tell the caller no free services remain and offer a paid periodic_service.' };
  const miss = missingCaps(loc, serviceReqs(v.sku, type));
  if (miss.length) return { status: 'CENTRE_CANNOT_SERVICE', missing: miss, next: 'Pick a suitable centre from find_nearest_centres.' };

  const bad = checkDate(args.date, 'service');
  if (bad) return { status: 'INVALID_DATE', message: bad };
  const time = snapSlot('service', args.time);
  if (!time) return { status: 'INVALID_TIME', valid_times: SLOT_TIMES.service };
  if (!slotFree(state, loc.id, args.date, time, 'service')) {
    return { status: 'SLOT_UNAVAILABLE', alternatives: alternatives(state, loc.id, args.date, 'service', null, time) };
  }

  let pickup = null;
  if (args.pickup_drop) {
    const geo = geocodePincode(state.last_pincode || customer.pincode);
    const km = geo ? roadKm(geo, loc) : null;
    if (km == null || km > 15) return { status: 'PICKUP_NOT_AVAILABLE', distance_km: km, next: 'Pick-up and drop is only within 15 km of the centre. Ask if the caller will drop the car themselves.' };
    if (!args.pickup_address) return { status: 'PICKUP_ADDRESS_REQUIRED', next: 'Ask for the full pick-up address with a landmark.' };
    pickup = { address: args.pickup_address, distance_km: km, charge: 'Free' };
  }

  const summary = {
    vehicle: `${sku.variant} (${spellReg(v.reg)})`,
    centre: loc.name,
    when: slotOut(args.date, time).spoken,
    service_type: label(type),
    pickup_drop: pickup ? `Yes, from ${pickup.address}` : 'No',
  };
  if (args.customer_confirmed !== true) {
    return { status: 'NEEDS_CONFIRMATION', summary, next: 'Read this summary to the caller and get a clear yes. Then call book_service again with customer_confirmed true.' };
  }

  const id = newId('SB');
  state.bookings.push({
    id, kind: 'service', slot_key: 'service', centre_id: loc.id, date: args.date, time, status: 'CONFIRMED',
    registration_number: v.reg, phone: state.caller_phone, label: `${label(type)} at ${loc.name}`,
  });
  record(ctx, 'DMS', 'CREATE_SERVICE_BOOKING', {
    booking_id: id, status: 'CONFIRMED', channel: 'VOICE_AI', call_id: state.call_id,
    customer: { id: customer.id, name: customer.name, mobile: formatPhone(customer.phone) },
    vehicle: { registration_number: v.reg, sku: v.sku, variant: sku.variant, fuel: sku.fuel },
    service_centre: { id: loc.id, name: loc.name },
    appointment: { date: args.date, time, duration_min: 60 },
    service_type: type, concerns: args.concerns || null, pickup_drop: pickup,
    conversation_language: state.lang,
  });
  whatsapp(ctx, 'service_booking_confirmation', [
    'Maruti Motors: Service booking confirmed',
    `Booking ID: ${id}`,
    `Vehicle: ${summary.vehicle}`,
    `Centre: ${loc.name}, ${loc.address}`,
    `Date and time: ${summary.when}`,
    `Service: ${summary.service_type}`,
    pickup ? `Pick-up from: ${pickup.address}` : null,
    args.concerns ? `Concerns noted: ${args.concerns}` : null,
    'Please carry your RC and service booklet.',
    `Directions: https://maruti.example/c/${loc.id}`,
    'Reply 1 to reschedule, 2 to cancel.',
  ]);
  return { status: 'BOOKED', booking_id: id, ...summary, whatsapp_sent: true, remind_caller: 'Carry RC and service booklet. A reminder will come a day before.' };
}

function book_test_drive(args, ctx) {
  const { state } = ctx;
  const model = mapModel(args.model);
  if (!model) return { status: 'MODEL_REQUIRED', models: modelList() };
  const name = state.verified ? state.verified.name : String(args.customer_name || '').trim();
  if (!name) return { status: 'NAME_REQUIRED', next: "Ask for the caller's name." };

  const loc = centreById(args.centre_id);
  if (!loc || !hasDemo(loc, model)) return { status: 'NO_DEMO_CAR', next: 'Use find_nearest_centres with purpose test_drive.' };
  const bad = checkDate(args.date, 'test_drive');
  if (bad) return { status: 'INVALID_DATE', message: bad };
  const time = snapSlot('test_drive', args.time);
  if (!time) return { status: 'INVALID_TIME', valid_times: SLOT_TIMES.test_drive };
  if (!slotFree(state, loc.id, args.date, time, 'test_drive', model)) {
    return { status: 'SLOT_UNAVAILABLE', alternatives: alternatives(state, loc.id, args.date, 'test_drive', model, time) };
  }

  const atHome = args.location_type === 'home';
  const pin = digitsOnly(args.pincode) || state.last_pincode;
  if (atHome) {
    const geo = geocodePincode(pin);
    const km = geo ? roadKm(geo, loc) : null;
    if (km == null || km > 15) return { status: 'HOME_TEST_DRIVE_NOT_AVAILABLE', distance_km: km, next: 'Home test drives are within 15 km of the showroom. Offer a showroom test drive.' };
    if (!args.address) return { status: 'ADDRESS_REQUIRED', next: 'Ask for the full address with a landmark.' };
  }

  const variant = loc.demo_fleet.filter((s) => SKUS[s].model === model).map((s) => SKUS[s].variant)[0];
  const consultant = pick(['Rohit Sharma', 'Neha Iyer', 'Arjun Mehta', 'Fatima Shaikh', 'Vikram Rao', 'Pooja Nair'], `${loc.id}|${args.date}|${time}`);
  const summary = {
    name, model: MODELS[model].name, demo_variant: variant, showroom: loc.name,
    where: atHome ? `At home: ${args.address}` : `At the showroom: ${loc.address}`,
    when: slotOut(args.date, time).spoken,
  };
  if (args.customer_confirmed !== true) {
    return { status: 'NEEDS_CONFIRMATION', summary, next: 'Read this summary and get a clear yes. Then call book_test_drive again with customer_confirmed true.' };
  }

  const id = newId('TD');
  state.bookings.push({
    id, kind: 'test_drive', slot_key: `test_drive:${model}`, centre_id: loc.id, date: args.date, time, status: 'CONFIRMED',
    registration_number: null, phone: state.caller_phone, label: `${MODELS[model].name} test drive, ${loc.name}`,
  });
  record(ctx, 'CRM', 'CREATE_TEST_DRIVE', {
    test_drive_id: id, status: 'CONFIRMED', lead_source: 'VOICE_AI', lead_temperature: 'WARM', call_id: state.call_id,
    lead: { name, mobile: formatPhone(state.caller_phone), existing_customer_id: state.verified ? state.verified.customer_id : null, pincode: pin || null },
    model: MODELS[model].name, demo_variant: variant, showroom: { id: loc.id, name: loc.name },
    appointment: { date: args.date, time, duration_min: 30, location: atHome ? 'HOME' : 'SHOWROOM', address: atHome ? args.address : loc.address },
    sales_consultant: consultant, conversation_language: state.lang,
  });
  whatsapp(ctx, 'test_drive_confirmation', [
    `Maruti Motors: Test drive confirmed for ${name}`,
    `Reference: ${id}`,
    `Model: ${summary.model} (${variant})`,
    `Date and time: ${summary.when}`,
    summary.where,
    `Sales consultant: ${consultant}`,
    'Please carry your original driving licence.',
    'Reply 1 to reschedule, 2 to cancel.',
  ]);
  return { status: 'BOOKED', test_drive_id: id, ...summary, sales_consultant: consultant, whatsapp_sent: true, remind_caller: 'Carry the original driving licence.' };
}

const COMPLAINT_CATS = ['vehicle_issue', 'service_quality', 'billing', 'parts_delay', 'warranty_claim', 'dealership_behaviour', 'delivery_delay', 'other'];
const SLA_HOURS = { critical: 2, high: 4, medium: 24, low: 48 };
const OWNER = {
  vehicle_issue: 'Service Manager', service_quality: 'Service Manager', billing: 'Accounts', parts_delay: 'Parts Manager',
  warranty_claim: 'Warranty Desk', dealership_behaviour: 'Customer Relations Manager', delivery_delay: 'Sales Manager', other: 'Customer Relations Manager',
};

function raise_complaint(args, ctx) {
  const { state } = ctx;
  let customer = null;
  let v = null;
  if (state.verified) {
    const own = resolveOwned(state, args.registration_number);
    if (own.error) return own.error;
    ({ customer, v } = own);
  } else if (!args.customer_name) {
    return { status: 'NOT_VERIFIED', next: 'Verify the caller via the registration number. If they have no Maruti vehicle, ask their name and call again with customer_name.' };
  }
  if (!args.description) return { status: 'DESCRIPTION_REQUIRED', next: 'Ask the caller to describe the problem.' };

  const cat = COMPLAINT_CATS.includes(args.category) ? args.category : 'other';
  const sev = SLA_HOURS[args.severity] ? args.severity : 'medium';
  const geo = geocodePincode((customer && customer.pincode) || state.last_pincode);
  const centre = geo ? (rankCentres(geo).find(({ l }) => !v || !missingCaps(l, SKUS[v.sku].requires).length) || {}).l : null;
  const owner = `${OWNER[cat]}${centre ? `, ${centre.name}` : ''}`;
  const due = istStamp(Date.now() + SLA_HOURS[sev] * 3600e3);
  const related = v
    ? [...SEED_REQUESTS, ...state.tickets].filter((t) => t.registration_number === v.reg && t.kind === 'complaint' && ['OPEN', 'IN_PROGRESS'].includes(t.status))
    : [];

  const id = newId('TK');
  state.tickets.push({
    id, kind: 'complaint', status: 'OPEN', registration_number: v ? v.reg : null, phone: state.caller_phone,
    label: `${label(cat)}: ${args.description}`,
  });
  record(ctx, 'CRM', 'CREATE_TICKET', {
    ticket_id: id, status: 'OPEN', channel: 'VOICE_AI', call_id: state.call_id,
    category: cat, severity: sev, description: args.description,
    customer: customer
      ? { id: customer.id, name: customer.name, mobile: formatPhone(customer.phone) }
      : { name: args.customer_name, mobile: formatPhone(state.caller_phone), verified: false },
    vehicle: v ? { registration_number: v.reg, sku: v.sku, variant: SKUS[v.sku].variant } : null,
    assigned_to: owner, callback_due_by_ist: due, preferred_callback: args.preferred_callback || null,
    related_open_tickets: related.map((r) => r.id), conversation_language: state.lang,
  });
  whatsapp(ctx, 'complaint_registered', [
    'Maruti Motors: Your complaint is registered',
    `Ticket ID: ${id}`,
    v ? `Vehicle: ${SKUS[v.sku].variant} (${spellReg(v.reg)})` : null,
    `Issue: ${args.description}`,
    `Our team will call you by ${due}.`,
    'Reply with photos or videos of the issue to add them to this ticket.',
  ]);
  return {
    status: 'TICKET_CREATED', ticket_id: id, assigned_to: owner, callback_by: due,
    related_open_tickets: related.map(itemView), whatsapp_sent: true,
    next: cat === 'vehicle_issue' && ['high', 'critical'].includes(sev)
      ? 'Offer a doorstep engineer visit, or roadside assistance if the car cannot be driven.'
      : undefined,
  };
}

function book_engineer_visit(args, ctx) {
  const { state } = ctx;
  const own = resolveOwned(state, args.registration_number);
  if (own.error) return own.error;
  const { customer, v } = own;
  const sku = SKUS[v.sku];

  const pin = digitsOnly(args.pincode) || state.last_pincode || customer.pincode;
  const geo = geocodePincode(pin);
  if (!geo) return { status: 'LOCATION_REQUIRED', next: 'Ask for the 6-digit pincode where the car is parked.' };
  const loc = centreById(args.centre_id)
    || (rankCentres(geo).find(({ l, km }) => km <= 25 && !missingCaps(l, sku.requires).length) || {}).l;
  if (!loc) return { status: 'NOT_SERVICEABLE', next: 'No doorstep team covers this area for this vehicle. Offer a workshop booking or roadside towing.' };
  const km = roadKm(geo, loc);
  if (km > 25 || missingCaps(loc, sku.requires).length) {
    return { status: 'NOT_SERVICEABLE', distance_km: km, next: 'Use find_nearest_centres with purpose engineer_visit to pick a valid team, or offer a workshop booking.' };
  }

  const bad = checkDate(args.date, 'engineer_visit');
  if (bad) return { status: 'INVALID_DATE', message: bad };
  if (!isOpen('engineer_visit', args.date)) {
    return { status: 'CLOSED_ON_DATE', message: 'No doorstep visits on Sunday.', alternatives: alternatives(state, loc.id, args.date, 'engineer_visit', null, null) };
  }
  const win = snapSlot('engineer_visit', args.time_window);
  if (!win) return { status: 'INVALID_TIME', valid_windows: SLOT_TIMES.engineer_visit };
  if (!slotFree(state, loc.id, args.date, win, 'engineer_visit')) {
    return { status: 'SLOT_UNAVAILABLE', alternatives: alternatives(state, loc.id, args.date, 'engineer_visit', null, win) };
  }
  if (!args.address) return { status: 'ADDRESS_REQUIRED', next: 'Ask for the full address where the car is parked, with a landmark.' };

  const t = todayISO();
  const covered = v.warranty_till >= t || (v.extended_warranty_till && v.extended_warranty_till >= t);
  const charge = covered ? 'No visit charge (vehicle under warranty)' : 'Rs 499 visit charge, adjusted against any repair bill';
  const summary = {
    vehicle: `${sku.variant} (${spellReg(v.reg)})`, issue: args.issue, address: args.address,
    when: slotOut(args.date, win).spoken, team_from: loc.name, visit_charge: charge,
  };
  if (args.customer_confirmed !== true) {
    return { status: 'NEEDS_CONFIRMATION', summary, next: 'Read this summary, including the visit charge, and get a clear yes. Then call again with customer_confirmed true.' };
  }

  const id = newId('DV');
  const tech = pick(['Sanjay Kumar', 'Mohammed Arif', 'Prakash Naidu', 'Deepak Joshi', 'Kiran Patil'], id);
  state.bookings.push({
    id, kind: 'engineer_visit', slot_key: 'engineer_visit', centre_id: loc.id, date: args.date, time: win, status: 'CONFIRMED',
    registration_number: v.reg, phone: state.caller_phone, label: `Doorstep visit: ${args.issue}`,
  });
  record(ctx, 'DMS', 'CREATE_DOORSTEP_VISIT', {
    visit_id: id, status: 'CONFIRMED', channel: 'VOICE_AI', call_id: state.call_id,
    customer: { id: customer.id, name: customer.name, mobile: formatPhone(customer.phone) },
    vehicle: { registration_number: v.reg, sku: v.sku, variant: sku.variant },
    issue: args.issue, address: args.address, pincode: pin,
    window: { date: args.date, time_window: win }, dispatch_centre: { id: loc.id, name: loc.name },
    technician: tech, warranty_covered: Boolean(covered), visit_charge: charge,
    linked_ticket_id: args.linked_ticket_id || null,
  });
  whatsapp(ctx, 'doorstep_visit_confirmation', [
    'Maruti Motors: Doorstep technician visit confirmed',
    `Visit ID: ${id}`,
    `Vehicle: ${summary.vehicle}`,
    `Issue: ${args.issue}`,
    `Window: ${summary.when}`,
    `Technician: ${tech}, from ${loc.name}`,
    `Charges: ${charge}`,
    'The technician will call 30 minutes before arriving.',
  ]);
  return { status: 'BOOKED', visit_id: id, ...summary, technician: tech, whatsapp_sent: true };
}

const RSA_ISSUES = {
  flat_tyre: 'Tyre change or puncture repair on the spot',
  battery_dead: 'Battery jump-start on the spot',
  fuel_empty: 'Emergency fuel delivery (fuel cost payable)',
  ev_out_of_charge: 'Flatbed tow to the nearest fast charger or workshop',
  lockout: 'Key lockout assistance',
  breakdown: 'Mechanic on the spot, towing if needed',
  overheating: 'Mechanic on the spot, towing if needed',
  accident: 'Flatbed tow to the nearest body shop, with insurance assistance',
  other: 'Mechanic on the spot, towing if needed',
};
const TOW_LIKELY = new Set(['ev_out_of_charge', 'accident', 'breakdown', 'overheating', 'other']);

function request_roadside_assistance(args, ctx) {
  const { state } = ctx;
  // Help first: roadside works on the registration number alone, since the
  // driver may not be the owner. Unknown vehicles get paid assistance.
  const reg = normalizeReg(args.registration_number || (state.verified && state.verified.registration_number));
  if (!reg) return { status: 'REGISTRATION_REQUIRED', next: 'Ask for the vehicle registration number.' };
  const pin = digitsOnly(args.pincode);
  const geo = geocodePincode(pin);
  if (!args.location_description || !geo) {
    return { status: 'LOCATION_REQUIRED', next: 'Ask for the exact location: road or area, a nearby landmark, and the 6-digit pincode.' };
  }

  const x = findVehicle(reg);
  const sku = x ? SKUS[x.v.sku] : null;
  const issue = RSA_ISSUES[args.issue_type] ? args.issue_type : 'other';
  const safety = [];
  if (args.anyone_injured) safety.push('Tell the caller to dial 112 now for medical help. Our team is also being sent.');
  if (args.is_safe === false) safety.push('Ask everyone to move away from traffic, behind the barrier, with hazard lights on.');
  safety.push('Hazard lights on, and nobody stands behind the car.');

  const t = todayISO();
  const covered = Boolean(x && x.v.rsa_valid_till >= t);
  if (!covered && args.accept_charges !== true) {
    return {
      status: 'CHARGES_APPLY',
      reason: x ? `Roadside cover expired on ${x.v.rsa_valid_till}` : 'Vehicle not found in Maruti records',
      charges: { call_out: 'Rs 999', towing: 'Rs 45 per km', fuel: 'at actuals' },
      safety_instructions: safety,
      next: 'Explain the charges and ask if the caller agrees. If yes, call again with accept_charges true. Mention renewal is Rs 1,499 a year.',
    };
  }

  const { l: base, km } = rankCentres(geo)[0];
  const eta = Math.min(90, Math.max(20, Math.round((20 + km * 2) / 5) * 5));
  const flatbed = sku ? sku.fuel === 'Electric' || /Automatic|AMT|4x4/.test(sku.transmission) : true;
  const towTo = TOW_LIKELY.has(issue)
    ? (rankCentres(geo).find(({ l }) => !sku || !missingCaps(l, sku.requires).length) || {}).l
    : null;
  const id = newId('RSA');
  const tech = pick(['Suresh Yadav', 'Imran Khan', 'Ganesh Pillai', 'Harpreet Singh', 'Ravi Kumar', 'Anil Das'], id);
  const unit = issue === 'ev_out_of_charge' || issue === 'accident' || (TOW_LIKELY.has(issue) && flatbed) ? 'Flatbed tow truck' : 'Service van';
  const priority = args.anyone_injured || issue === 'accident' ? 'P1' : 'P2';

  state.rsa_cases.push({
    id, kind: 'roadside', status: 'DISPATCHED', registration_number: reg, phone: state.caller_phone,
    label: `${label(issue)} at ${args.location_description}`,
  });
  record(ctx, 'RSA', 'CREATE_RSA_CASE', {
    case_id: id, priority, status: 'DISPATCHED', channel: 'VOICE_AI', call_id: state.call_id,
    caller: formatPhone(state.caller_phone),
    vehicle: x ? { registration_number: reg, sku: x.v.sku, variant: sku.variant, owner_customer_id: x.customer.id } : { registration_number: reg, in_records: false },
    issue_type: issue, help: RSA_ISSUES[issue],
    location: { description: args.location_description, pincode: pin, area: geo.label },
    caller_safe: args.is_safe !== false, injuries: Boolean(args.anyone_injured),
    coverage: covered ? 'RSA_ACTIVE' : 'PAID', dispatch_from: { id: base.id, name: base.name },
    unit, technician: tech, eta_min: eta, tow_destination: towTo ? towTo.name : null,
  });
  whatsapp(ctx, 'rsa_dispatched', [
    'Maruti Roadside Assistance: Help is on the way',
    `Case ID: ${id}`,
    `${unit} with ${tech} is coming from ${base.name}.`,
    `Estimated arrival: about ${eta} minutes`,
    `Track: https://maruti.example/rsa/${id}`,
    `Share your live location: https://maruti.example/loc/${id}`,
    covered ? 'Covered under your roadside assistance.' : 'Paid assistance: Rs 999 call-out plus Rs 45 per km towing.',
    'Stay in a safe place with hazard lights on.',
  ]);
  return {
    status: 'DISPATCHED', case_id: id, help: RSA_ISSUES[issue], unit, technician: tech, eta_minutes: eta,
    tow_destination: towTo ? towTo.name : undefined, coverage: covered ? 'Covered by roadside assistance' : 'Paid assistance',
    safety_instructions: safety, whatsapp_sent: true,
  };
}

function search_knowledge_base(args) {
  return searchKB(args.query, KB_CATEGORIES.includes(args.category) ? args.category : undefined);
}

function check_request_status(args, ctx) {
  const { state } = ctx;
  const ref = String(args.reference_id || '').toUpperCase().replace(/\s/g, '');
  if (ref) {
    const s = sessionItems(state).find((i) => i.id === ref);
    if (s) return { status: 'FOUND', items: [itemView(s)] };
  }
  if (!state.verified) return { status: 'NOT_VERIFIED', next: 'Verify the caller first to check requests on their vehicles.' };
  const regs = new Set(state.verified.vehicles);
  const items = [
    ...SEED_REQUESTS.filter((r) => regs.has(r.registration_number) && (!ref || r.id === ref)),
    ...(ref ? [] : sessionItems(state).filter((i) => regs.has(i.registration_number) || i.phone === state.caller_phone)),
  ].map(itemView);
  return items.length
    ? { status: 'FOUND', items }
    : { status: 'NONE_FOUND', next: ref ? 'No such reference on this account. Ask the caller to check the ID.' : 'No open requests on this account.' };
}

function modify_booking(args, ctx) {
  const { state } = ctx;
  const id = String(args.booking_id || '').toUpperCase().replace(/\s/g, '');
  const b = state.bookings.find((x) => x.id === id && x.status === 'CONFIRMED');
  if (!b) {
    return {
      status: 'NOT_FOUND',
      active_bookings: state.bookings.filter((x) => x.status === 'CONFIRMED').map(itemView),
      next: 'In this demo only bookings made on this call can be changed. For older bookings, offer a transfer to the service advisor.',
    };
  }
  const system = b.kind === 'test_drive' ? 'CRM' : 'DMS';
  const model = b.slot_key.split(':')[1] || null;

  if (args.action === 'cancel') {
    if (args.customer_confirmed !== true) return { status: 'NEEDS_CONFIRMATION', cancel: itemView(b), next: 'Confirm the caller wants to cancel, then call again with customer_confirmed true.' };
    b.status = 'CANCELLED';
    record(ctx, system, 'CANCEL_BOOKING', { booking_id: id, call_id: state.call_id, reason: args.reason || 'Customer request' });
    whatsapp(ctx, 'booking_cancelled', ['Maruti Motors: Booking cancelled', `Booking ID: ${id}`, b.label, 'Call us anytime to book again.']);
    return { status: 'CANCELLED', booking_id: id, whatsapp_sent: true };
  }

  const bad = checkDate(args.new_date, b.kind);
  if (bad) return { status: 'INVALID_DATE', message: bad };
  const time = snapSlot(b.kind, args.new_time);
  if (!time) return { status: 'INVALID_TIME', valid_times: SLOT_TIMES[b.kind] };
  if (!slotFree(state, b.centre_id, args.new_date, time, b.kind, model)) {
    return { status: 'SLOT_UNAVAILABLE', alternatives: alternatives(state, b.centre_id, args.new_date, b.kind, model, time) };
  }
  const from = slotOut(b.date, b.time).spoken;
  const to = slotOut(args.new_date, time).spoken;
  if (args.customer_confirmed !== true) return { status: 'NEEDS_CONFIRMATION', from, to, next: 'Confirm the new time with the caller, then call again with customer_confirmed true.' };
  b.date = args.new_date;
  b.time = time;
  record(ctx, system, 'RESCHEDULE_BOOKING', { booking_id: id, call_id: state.call_id, new_date: args.new_date, new_time: time });
  whatsapp(ctx, 'booking_rescheduled', ['Maruti Motors: Booking rescheduled', `Booking ID: ${id}`, b.label, `New date and time: ${to}`]);
  return { status: 'RESCHEDULED', booking_id: id, from, to, whatsapp_sent: true };
}

function send_whatsapp_info(args, ctx) {
  const content = String(args.content || '').slice(0, 1200);
  if (!content) return { status: 'CONTENT_REQUIRED' };
  const loc = args.topic === 'centre_location' ? centreById(args.centre_id) : null;
  whatsapp(ctx, `info_${args.topic || 'general'}`, [
    `Maruti Motors: ${String(args.title || 'Information').slice(0, 80)}`,
    content,
    loc ? `${loc.name}, ${loc.address}\nDirections: https://maruti.example/c/${loc.id}` : null,
  ]);
  return { status: 'SENT', to: maskPhone(ctx.state.caller_phone) };
}

const DEPTS = {
  service_advisor: 'Service advisor desk',
  sales: 'Sales desk',
  roadside_control: 'Roadside control room',
  customer_relations: 'Customer relations',
};

function transfer_to_human(args, ctx) {
  const { state } = ctx;
  const dept = DEPTS[args.department] ? args.department : 'customer_relations';
  const wait = Math.round(30 + hash01(`${state.call_id}|${dept}`) * 90);
  const context = {
    call_id: state.call_id, queue: DEPTS[dept], reason: args.reason, summary: args.summary,
    caller: formatPhone(state.caller_phone), language: state.lang,
    verified_customer: state.verified ? { id: state.verified.customer_id, name: state.verified.name, vehicle: state.verified.registration_number } : null,
    items_created_on_call: sessionItems(state).map((i) => i.id),
  };
  state.handoff = { department: dept, at: new Date().toISOString() };
  record(ctx, 'CTI', 'WARM_TRANSFER', { ...context, est_wait_sec: wait });
  ctx.events.push({ type: 'handoff', department: DEPTS[dept], est_wait_sec: wait, context });
  return {
    status: 'TRANSFERRING', department: DEPTS[dept], estimated_wait_seconds: wait,
    next: 'Say one short line: you are connecting them to a colleague who already has all the details. Then stop.',
  };
}

const DISPOSITIONS = ['booking_made', 'ticket_raised', 'roadside_dispatched', 'info_provided', 'transferred', 'no_resolution'];

function end_call(args, ctx) {
  const { state } = ctx;
  state.ended = true;
  record(ctx, 'CRM', 'CALL_DISPOSITION', {
    call_id: state.call_id, caller: formatPhone(state.caller_phone),
    customer_id: state.verified ? state.verified.customer_id : null,
    disposition: DISPOSITIONS.includes(args.disposition) ? args.disposition : 'info_provided',
    summary: args.summary, final_language: state.lang, languages_used: state.langs_used || [state.lang],
    items_created: sessionItems(state).map((i) => ({ id: i.id, kind: i.kind, status: i.status })),
    transferred: Boolean(state.handoff), ended_at: new Date().toISOString(),
  });
  ctx.events.push({ type: 'end_call' });
  return { status: 'ENDED', next: "Say a short, warm goodbye in the caller's language." };
}

// ---------- schemas ----------

const S = (description, extra = {}) => ({ type: 'string', description, ...extra });
const B = (description) => ({ type: 'boolean', description });
const fn = (name, description, properties, required = []) => ({
  type: 'function',
  function: { name, description, parameters: { type: 'object', properties, required } },
});

export const TOOL_SCHEMAS = [
  fn('verify_caller',
    'Verify the caller. The calling number is already known to the system; pass the vehicle registration number the caller gives. Required before service bookings, complaints, engineer visits and status checks. Not needed for test drives, FAQs or roadside emergencies.',
    {
      registration_number: S('Registration number in Latin capitals and digits without spaces, e.g. DL3CBJ4521. Convert spoken Hindi or regional letters and numbers.'),
      registered_mobile_last4: S('Last 4 digits of the registered mobile. Only when a previous verify_caller result asked for it.'),
    }),
  fn('find_nearest_centres',
    'Find the nearest Maruti centres for a pincode. For service or engineer_visit it also checks the verified vehicle SKU against each workshop. For test_drive it checks demo-car availability for the model.',
    {
      pincode: S('6-digit pincode'),
      purpose: S('Why a centre is needed', { enum: ['service', 'test_drive', 'engineer_visit'] }),
      service_type: S('For service', { enum: SERVICE_TYPES }),
      registration_number: S('Optional. Defaults to the verified vehicle.'),
      model: S('For test_drive: Chakra, Kaveri, Sahyadri or Nova EV'),
    }, ['pincode', 'purpose']),
  fn('get_available_slots',
    'Check availability at a centre on a date. With preferred_time it says whether that time is free and suggests the closest alternatives if not.',
    {
      centre_id: S('centre_id from find_nearest_centres'),
      purpose: S('Booking type', { enum: ['service', 'test_drive', 'engineer_visit'] }),
      date: S('YYYY-MM-DD, taken from the calendar in your instructions'),
      preferred_time: S('Optional. HH:MM 24-hour, e.g. 15:00. For engineer_visit use 09:00-12:00, 12:00-15:00 or 15:00-18:00.'),
      model: S('Required for test_drive'),
    }, ['centre_id', 'purpose', 'date']),
  fn('book_service',
    'Book a workshop slot for the verified vehicle. First call with customer_confirmed false to get a summary; read it out; call again with true only after a clear yes. Writes to the dealer system and sends WhatsApp.',
    {
      centre_id: S('centre_id'),
      date: S('YYYY-MM-DD'),
      time: S('HH:MM 24-hour slot start'),
      service_type: S('Type of service', { enum: SERVICE_TYPES }),
      registration_number: S('Optional. Defaults to the verified vehicle.'),
      concerns: S('Problems the caller wants checked, in English'),
      pickup_drop: B('Caller wants free pick-up and drop'),
      pickup_address: S('Full pick-up address with landmark, if pickup_drop'),
      customer_confirmed: B('True only after the caller said yes to the read-back summary'),
    }, ['centre_id', 'date', 'time', 'service_type', 'customer_confirmed']),
  fn('book_test_drive',
    'Book a test drive at a showroom or at home. Works for new prospects without verification. Same two-step confirmation as book_service.',
    {
      model: S('Chakra, Kaveri, Sahyadri or Nova EV'),
      centre_id: S('Showroom centre_id from find_nearest_centres (purpose test_drive)'),
      date: S('YYYY-MM-DD'),
      time: S('HH:MM 24-hour'),
      location_type: S('Where', { enum: ['showroom', 'home'] }),
      address: S('Full address with landmark, for home test drives'),
      pincode: S('Caller pincode'),
      customer_name: S('Caller name, if not verified'),
      customer_confirmed: B('True only after the caller said yes to the read-back summary'),
    }, ['model', 'centre_id', 'date', 'time', 'location_type', 'customer_confirmed']),
  fn('raise_complaint',
    'Raise a complaint ticket in the CRM and send the ticket ID on WhatsApp. Severity: critical = safety risk or car immobile; high = major fault or repeat issue; medium = normal; low = feedback.',
    {
      category: S('Complaint type', { enum: COMPLAINT_CATS }),
      severity: S('Severity', { enum: ['low', 'medium', 'high', 'critical'] }),
      description: S('Short summary of the complaint, in English'),
      registration_number: S('Optional. Defaults to the verified vehicle.'),
      customer_name: S('Only if the caller has no Maruti vehicle'),
      preferred_callback: S('Preferred callback time, if given'),
    }, ['category', 'severity', 'description']),
  fn('book_engineer_visit',
    'Book a doorstep technician visit for the verified vehicle (within 25 km of a capable centre). Two-step confirmation; includes the visit charge.',
    {
      date: S('YYYY-MM-DD'),
      time_window: S('Visit window', { enum: SLOT_TIMES.engineer_visit }),
      issue: S('Problem to inspect, in English'),
      address: S('Where the car is parked, with landmark'),
      pincode: S('6-digit pincode of that address'),
      centre_id: S('Optional dispatching centre_id from find_nearest_centres (purpose engineer_visit)'),
      registration_number: S('Optional. Defaults to the verified vehicle.'),
      linked_ticket_id: S('Complaint ticket ID, if one was raised'),
      customer_confirmed: B('True only after the caller said yes to the read-back summary'),
    }, ['date', 'time_window', 'issue', 'customer_confirmed']),
  fn('request_roadside_assistance',
    'Dispatch 24x7 roadside help. Does not need verification. Ask about safety first. If the result is CHARGES_APPLY, explain the charges and call again with accept_charges true only if the caller agrees.',
    {
      issue_type: S('Problem', { enum: Object.keys(RSA_ISSUES) }),
      location_description: S('Road or area and a nearby landmark'),
      pincode: S('6-digit pincode of the location'),
      registration_number: S('Vehicle needing help. Defaults to the verified vehicle.'),
      is_safe: B('Caller and passengers are in a safe place away from traffic'),
      anyone_injured: B('Anyone hurt'),
      accept_charges: B('Caller agreed to paid assistance charges'),
    }, ['issue_type', 'location_description', 'pincode']),
  fn('search_knowledge_base',
    'Search the Maruti FAQ for policies, prices, vehicle features and troubleshooting steps. Write the query as English keywords. Always search before answering product, policy or how-to questions.',
    {
      query: S('English keywords, e.g. "car not starting" or "EV charging time"'),
      category: S('Optional filter', { enum: KB_CATEGORIES }),
    }, ['query']),
  fn('check_request_status',
    'Check open bookings, tickets, job cards and roadside cases for the verified caller, or one item by reference ID.',
    { reference_id: S('Booking, ticket or job card ID, if the caller has one') }),
  fn('modify_booking',
    'Reschedule or cancel a booking made on this call. Two-step confirmation.',
    {
      booking_id: S('Booking, test drive or visit ID'),
      action: S('What to do', { enum: ['reschedule', 'cancel'] }),
      new_date: S('YYYY-MM-DD, for reschedule'),
      new_time: S('HH:MM 24-hour, or an engineer window, for reschedule'),
      reason: S('Cancellation reason, if given'),
      customer_confirmed: B('True only after the caller confirmed'),
    }, ['booking_id', 'action', 'customer_confirmed']),
  fn('send_whatsapp_info',
    'Send information to the caller on WhatsApp, such as troubleshooting steps, a feature guide or a centre location. Offer this after explaining multi-step instructions.',
    {
      topic: S('Message type', { enum: ['troubleshooting_steps', 'feature_guide', 'centre_location', 'policy_info', 'general'] }),
      title: S('Short title'),
      content: S("Message text in the caller's language. Short numbered steps where relevant."),
      centre_id: S('For centre_location'),
    }, ['topic', 'title', 'content']),
  fn('transfer_to_human',
    'Warm-transfer the call to a human with a context summary. Use when the caller asks for a person twice or insists, when there is a safety emergency beyond roadside help, a legal or media threat, or after two failed attempts at the same task.',
    {
      department: S('Queue', { enum: Object.keys(DEPTS) }),
      reason: S('Why the transfer is happening'),
      summary: S('2 to 3 lines in English for the human agent: caller, vehicle, issue, what was already done'),
    }, ['department', 'reason', 'summary']),
  fn('end_call',
    'End the call after the caller confirms they need nothing else. Writes the call disposition to the CRM.',
    {
      disposition: S('Outcome', { enum: DISPOSITIONS }),
      summary: S('One-line English summary of the call'),
    }, ['disposition', 'summary']),
];

const IMPL = {
  verify_caller, find_nearest_centres, get_available_slots, book_service, book_test_drive,
  raise_complaint, book_engineer_visit, request_roadside_assistance, search_knowledge_base,
  check_request_status, modify_booking, send_whatsapp_info, transfer_to_human, end_call,
};

export async function runTool(name, args, ctx) {
  const f = IMPL[name];
  if (!f) return { status: 'UNKNOWN_TOOL', available: Object.keys(IMPL) };
  ensure(ctx.state);
  try {
    return f(args || {}, ctx);
  } catch (e) {
    return { status: 'TOOL_ERROR', message: String((e && e.message) || e) };
  }
}