// FICTIONAL DEMO DATA. The brand, customers, centres, slots, prices and
// policies are invented. Geocodes are approximate.

export const MODELS = {
  CHAKRA: { name: 'Chakra', segment: 'Hatchback' },
  KAVERI: { name: 'Kaveri', segment: 'Sedan' },
  SAHYADRI: { name: 'Sahyadri', segment: 'Mid-size SUV' },
  NOVA: { name: 'Nova EV', segment: 'Electric compact SUV' },
};

// `requires` = workshop capabilities needed to service this SKU.
export const SKUS = {
  'CHK-P-MT': { model: 'CHAKRA', variant: 'Chakra 1.2 Petrol Manual', fuel: 'Petrol', transmission: 'Manual', requires: ['petrol'] },
  'CHK-P-AMT': { model: 'CHAKRA', variant: 'Chakra 1.2 Petrol AMT', fuel: 'Petrol', transmission: 'AMT', requires: ['petrol'] },
  'CHK-CNG-MT': { model: 'CHAKRA', variant: 'Chakra 1.2 CNG Manual', fuel: 'CNG', transmission: 'Manual', requires: ['petrol', 'cng'] },
  'KAV-P-MT': { model: 'KAVERI', variant: 'Kaveri 1.5 Petrol Manual', fuel: 'Petrol', transmission: 'Manual', requires: ['petrol'] },
  'KAV-P-AT': { model: 'KAVERI', variant: 'Kaveri 1.5 Petrol Automatic', fuel: 'Petrol', transmission: 'Automatic', requires: ['petrol'] },
  'SHY-P-MT': { model: 'SAHYADRI', variant: 'Sahyadri 1.5 Turbo Petrol Manual', fuel: 'Petrol', transmission: 'Manual', requires: ['petrol'] },
  'SHY-D-MT': { model: 'SAHYADRI', variant: 'Sahyadri 2.0 Diesel Manual', fuel: 'Diesel', transmission: 'Manual', requires: ['diesel'] },
  'SHY-D-AT': { model: 'SAHYADRI', variant: 'Sahyadri 2.0 Diesel Automatic', fuel: 'Diesel', transmission: 'Automatic', requires: ['diesel'] },
  'SHY-D-AT-4X4': { model: 'SAHYADRI', variant: 'Sahyadri 2.0 Diesel Automatic 4x4', fuel: 'Diesel', transmission: 'Automatic 4x4', requires: ['diesel', 'awd'] },
  'NOVA-EV-SR': { model: 'NOVA', variant: 'Nova EV Standard Range', fuel: 'Electric', transmission: 'Single-speed', requires: ['ev_hv'] },
  'NOVA-EV-LR': { model: 'NOVA', variant: 'Nova EV Long Range', fuel: 'Electric', transmission: 'Single-speed', requires: ['ev_hv'] },
};

export const CAP_LABELS = {
  petrol: 'petrol engines',
  diesel: 'diesel engines',
  cng: 'CNG kit servicing',
  ev_hv: 'high-voltage EV servicing',
  awd: '4x4 drivetrain servicing',
  body: 'body and paint work',
};

export const SERVICE_HOURS = 'Mon-Sat 9:00 AM to 6:30 PM, closed Sunday';
export const SHOWROOM_HOURS = 'All days 10:00 AM to 7:30 PM';

// 3S dealerships (sales + service). caps = workshop capability, demo_fleet = test-drive cars.
export const LOCATIONS = [
  { id: 'VGM-DEL-OKH', name: 'Maruti Motors Okhla', city: 'New Delhi', address: 'Plot 14, Okhla Industrial Area Phase 1, New Delhi 110020', lat: 28.5355, lon: 77.2732, caps: ['petrol', 'diesel', 'cng', 'ev_hv', 'body'], demo_fleet: ['CHK-P-AMT', 'KAV-P-AT', 'SHY-D-AT', 'NOVA-EV-LR'] },
  { id: 'VGM-GGN-S18', name: 'Maruti Motors Gurugram Sector 18', city: 'Gurugram', address: 'Plot 51, Sector 18, Gurugram 122015', lat: 28.495, lon: 77.07, caps: ['petrol', 'diesel', 'ev_hv', 'awd'], demo_fleet: ['SHY-D-AT-4X4', 'SHY-P-MT', 'NOVA-EV-LR'] },
  { id: 'VGM-NOI-S63', name: 'Maruti Motors Noida Sector 63', city: 'Noida', address: 'C-42, Sector 63, Noida 201301', lat: 28.6208, lon: 77.3812, caps: ['petrol', 'cng', 'body'], demo_fleet: ['CHK-P-MT', 'CHK-CNG-MT', 'KAV-P-MT'] },
  { id: 'VGM-MUM-AND', name: 'Maruti Motors Andheri West', city: 'Mumbai', address: 'Unit 3, Link Road, Andheri West, Mumbai 400053', lat: 19.1364, lon: 72.8296, caps: ['petrol', 'diesel', 'cng', 'ev_hv', 'awd', 'body'], demo_fleet: ['CHK-P-AMT', 'KAV-P-AT', 'SHY-D-AT', 'NOVA-EV-LR'] },
  { id: 'VGM-MUM-VSH', name: 'Maruti Motors Vashi', city: 'Navi Mumbai', address: 'Plot 7, Sector 19, Vashi, Navi Mumbai 400703', lat: 19.0771, lon: 72.9986, caps: ['petrol', 'diesel', 'cng', 'body'], demo_fleet: ['CHK-CNG-MT', 'KAV-P-AT', 'SHY-D-MT'] },
  { id: 'VGM-PUN-HIN', name: 'Maruti Motors Hinjewadi', city: 'Pune', address: 'Survey 112, Phase 1, Hinjewadi, Pune 411057', lat: 18.5913, lon: 73.7389, caps: ['petrol', 'diesel', 'ev_hv'], demo_fleet: ['NOVA-EV-SR', 'SHY-P-MT', 'KAV-P-MT'] },
  { id: 'VGM-PUN-HDP', name: 'Maruti Motors Hadapsar', city: 'Pune', address: 'Plot 22, Hadapsar Industrial Estate, Pune 411028', lat: 18.5089, lon: 73.926, caps: ['petrol', 'diesel', 'cng', 'awd', 'body'], demo_fleet: ['CHK-CNG-MT', 'SHY-D-AT-4X4', 'CHK-P-AMT'] },
  { id: 'VGM-BLR-WFD', name: 'Maruti Motors Whitefield', city: 'Bengaluru', address: '18, ITPL Main Road, Whitefield, Bengaluru 560066', lat: 12.9698, lon: 77.75, caps: ['petrol', 'diesel', 'ev_hv', 'awd'], demo_fleet: ['NOVA-EV-LR', 'SHY-D-AT-4X4', 'KAV-P-AT'] },
  { id: 'VGM-BLR-JPN', name: 'Maruti Motors JP Nagar', city: 'Bengaluru', address: '24th Main, JP Nagar 2nd Phase, Bengaluru 560078', lat: 12.9063, lon: 77.5857, caps: ['petrol', 'diesel', 'cng', 'body'], demo_fleet: ['CHK-P-AMT', 'SHY-D-AT', 'CHK-CNG-MT'] },
  { id: 'VGM-CHN-GDY', name: 'Maruti Motors Guindy', city: 'Chennai', address: 'Plot 9, SIDCO Industrial Estate, Guindy, Chennai 600032', lat: 13.0067, lon: 80.2206, caps: ['petrol', 'diesel', 'cng', 'ev_hv', 'body'], demo_fleet: ['NOVA-EV-SR', 'KAV-P-AT', 'CHK-P-MT'] },
  { id: 'VGM-HYD-KDP', name: 'Maruti Motors Kondapur', city: 'Hyderabad', address: 'Plot 31, Botanical Garden Road, Kondapur, Hyderabad 500084', lat: 17.4622, lon: 78.3568, caps: ['petrol', 'diesel', 'ev_hv', 'awd', 'body'], demo_fleet: ['SHY-D-AT', 'NOVA-EV-LR', 'KAV-P-AT'] },
  { id: 'VGM-KOL-SLT', name: 'Maruti Motors Salt Lake', city: 'Kolkata', address: 'Block EP, Sector V, Salt Lake, Kolkata 700091', lat: 22.5726, lon: 88.4339, caps: ['petrol', 'diesel', 'cng', 'body'], demo_fleet: ['CHK-P-AMT', 'KAV-P-MT', 'SHY-D-MT'] },
  { id: 'VGM-AMD-SGH', name: 'Maruti Motors SG Highway', city: 'Ahmedabad', address: 'Near Sola Bridge, SG Highway, Ahmedabad 380054', lat: 23.0395, lon: 72.5112, caps: ['petrol', 'diesel', 'cng', 'ev_hv'], demo_fleet: ['CHK-CNG-MT', 'NOVA-EV-SR', 'SHY-D-AT'] },
  { id: 'VGM-LKO-GMN', name: 'Maruti Motors Gomti Nagar', city: 'Lucknow', address: 'Vibhuti Khand, Gomti Nagar, Lucknow 226010', lat: 26.8467, lon: 81.0058, caps: ['petrol', 'diesel', 'cng'], demo_fleet: ['CHK-P-MT', 'KAV-P-MT', 'SHY-D-MT'] },
  { id: 'VGM-JAI-MLV', name: 'Maruti Motors Malviya Nagar', city: 'Jaipur', address: 'JLN Marg, Malviya Nagar, Jaipur 302017', lat: 26.8549, lon: 75.8243, caps: ['petrol', 'diesel', 'cng', 'awd'], demo_fleet: ['CHK-P-MT', 'SHY-D-AT-4X4'] },
];

// Approximate geocodes: exact pincodes first, then 3-digit prefix centroids.
const PINCODES = {
  '110001': { label: 'Connaught Place, New Delhi', lat: 28.6315, lon: 77.2167 },
  '110017': { label: 'Malviya Nagar, New Delhi', lat: 28.5335, lon: 77.2109 },
  '110020': { label: 'Okhla, New Delhi', lat: 28.5355, lon: 77.2732 },
  '122002': { label: 'DLF Phase 3, Gurugram', lat: 28.474, lon: 77.0919 },
  '201301': { label: 'Noida Sector 18', lat: 28.5706, lon: 77.3218 },
  '400001': { label: 'Fort, Mumbai', lat: 18.9322, lon: 72.8347 },
  '400053': { label: 'Andheri West, Mumbai', lat: 19.1364, lon: 72.8296 },
  '400076': { label: 'Powai, Mumbai', lat: 19.1176, lon: 72.906 },
  '400703': { label: 'Vashi, Navi Mumbai', lat: 19.0771, lon: 72.9986 },
  '411001': { label: 'Pune Camp', lat: 18.5158, lon: 73.8786 },
  '411028': { label: 'Hadapsar, Pune', lat: 18.5089, lon: 73.926 },
  '411038': { label: 'Kothrud, Pune', lat: 18.5074, lon: 73.8077 },
  '411057': { label: 'Hinjewadi, Pune', lat: 18.5913, lon: 73.7389 },
  '560001': { label: 'MG Road, Bengaluru', lat: 12.9716, lon: 77.5946 },
  '560034': { label: 'Koramangala, Bengaluru', lat: 12.9352, lon: 77.6245 },
  '560066': { label: 'Whitefield, Bengaluru', lat: 12.9698, lon: 77.75 },
  '560078': { label: 'JP Nagar, Bengaluru', lat: 12.9063, lon: 77.5857 },
  '600017': { label: 'T Nagar, Chennai', lat: 13.0418, lon: 80.2341 },
  '600032': { label: 'Guindy, Chennai', lat: 13.0067, lon: 80.2206 },
  '600096': { label: 'Perungudi, Chennai', lat: 12.9611, lon: 80.241 },
  '500003': { label: 'Secunderabad', lat: 17.4399, lon: 78.4983 },
  '500081': { label: 'Madhapur, Hyderabad', lat: 17.4483, lon: 78.3915 },
  '500084': { label: 'Kondapur, Hyderabad', lat: 17.4622, lon: 78.3568 },
  '700019': { label: 'Ballygunge, Kolkata', lat: 22.5262, lon: 88.3639 },
  '700091': { label: 'Salt Lake, Kolkata', lat: 22.5726, lon: 88.4339 },
  '380015': { label: 'Satellite, Ahmedabad', lat: 23.03, lon: 72.52 },
  '380054': { label: 'Bodakdev, Ahmedabad', lat: 23.0395, lon: 72.5112 },
  '226010': { label: 'Gomti Nagar, Lucknow', lat: 26.8467, lon: 81.0058 },
  '302017': { label: 'Malviya Nagar, Jaipur', lat: 26.8549, lon: 75.8243 },
};

const PREFIXES = {
  110: { label: 'Delhi', lat: 28.6139, lon: 77.209 },
  121: { label: 'Faridabad', lat: 28.4089, lon: 77.3178 },
  122: { label: 'Gurugram', lat: 28.4595, lon: 77.0266 },
  201: { label: 'Noida / Ghaziabad', lat: 28.5355, lon: 77.391 },
  400: { label: 'Mumbai', lat: 19.076, lon: 72.8777 },
  401: { label: 'Mira-Bhayandar / Vasai', lat: 19.2813, lon: 72.8557 },
  410: { label: 'Panvel', lat: 18.9894, lon: 73.1175 },
  411: { label: 'Pune', lat: 18.5204, lon: 73.8567 },
  412: { label: 'Pimpri-Chinchwad', lat: 18.6298, lon: 73.7997 },
  560: { label: 'Bengaluru', lat: 12.9716, lon: 77.5946 },
  562: { label: 'Bengaluru Rural', lat: 13.1, lon: 77.6 },
  600: { label: 'Chennai', lat: 13.0827, lon: 80.2707 },
  603: { label: 'Chengalpattu', lat: 12.69, lon: 79.98 },
  500: { label: 'Hyderabad', lat: 17.385, lon: 78.4867 },
  700: { label: 'Kolkata', lat: 22.5726, lon: 88.3639 },
  711: { label: 'Howrah', lat: 22.5958, lon: 88.2636 },
  380: { label: 'Ahmedabad', lat: 23.0225, lon: 72.5714 },
  382: { label: 'Gandhinagar', lat: 23.2156, lon: 72.6369 },
  226: { label: 'Lucknow', lat: 26.8467, lon: 80.9462 },
  302: { label: 'Jaipur', lat: 26.9124, lon: 75.7873 },
};

export const CUSTOMERS = [
  {
    id: 'CUST-1001', name: 'Amit Verma', phone: '9810000001', pref_lang: 'hi-IN', pincode: '110017', city: 'New Delhi',
    demo_note: 'Sahyadri diesel AT + Nova EV, open complaint',
    vehicles: [
      { reg: 'DL3CBJ4521', sku: 'SHY-D-AT', colour: 'Graphite Grey', purchase_date: '2023-08-12', last_service_date: '2026-03-10', last_service_km: 31200, warranty_till: '2026-08-11', extended_warranty_till: '2028-08-11', rsa_valid_till: '2028-08-11', free_services_left: 0 },
      { reg: 'DL8CAF0099', sku: 'NOVA-EV-LR', colour: 'Pearl White', purchase_date: '2025-11-02', last_service_date: '2026-05-14', last_service_km: 6100, warranty_till: '2028-11-01', battery_warranty_till: '2033-11-01', rsa_valid_till: '2028-11-01', free_services_left: 2 },
    ],
  },
  {
    id: 'CUST-1002', name: 'Sneha Kulkarni', phone: '9820000002', pref_lang: 'mr-IN', pincode: '411057', city: 'Pune',
    demo_note: 'Chakra CNG, nearest centre lacks CNG',
    vehicles: [{ reg: 'MH12QW7788', sku: 'CHK-CNG-MT', colour: 'Fire Red', purchase_date: '2024-06-20', last_service_date: '2025-12-18', last_service_km: 18400, warranty_till: '2027-06-19', rsa_valid_till: '2027-06-19', free_services_left: 0 }],
  },
  {
    id: 'CUST-1003', name: 'Karthik Raman', phone: '9840000003', pref_lang: 'ta-IN', pincode: '600017', city: 'Chennai',
    demo_note: 'Nova EV',
    vehicles: [{ reg: 'TN09CX4455', sku: 'NOVA-EV-SR', colour: 'Ocean Blue', purchase_date: '2025-02-14', last_service_date: '2026-02-20', last_service_km: 11800, warranty_till: '2028-02-13', battery_warranty_till: '2033-02-13', rsa_valid_till: '2028-02-13', free_services_left: 1 }],
  },
  {
    id: 'CUST-1004', name: 'Priyanka Reddy', phone: '9850000004', pref_lang: 'te-IN', pincode: '500081', city: 'Hyderabad',
    demo_note: 'Kaveri AT, car in workshop now',
    vehicles: [{ reg: 'TS09EZ2210', sku: 'KAV-P-AT', colour: 'Silky Silver', purchase_date: '2022-09-30', last_service_date: '2025-10-05', last_service_km: 41900, warranty_till: '2025-09-29', rsa_valid_till: '2025-09-29', free_services_left: 0 }],
  },
  {
    id: 'CUST-1005', name: 'Manjunath Gowda', phone: '9880000005', pref_lang: 'kn-IN', pincode: '560078', city: 'Bengaluru',
    demo_note: 'Sahyadri 4x4, nearest centre lacks 4x4',
    vehicles: [{ reg: 'KA05MN3344', sku: 'SHY-D-AT-4X4', colour: 'Forest Green', purchase_date: '2024-01-18', last_service_date: '2025-11-22', last_service_km: 27300, warranty_till: '2027-01-17', rsa_valid_till: '2027-01-17', free_services_left: 0 }],
  },
  {
    id: 'CUST-1006', name: 'Ananya Bose', phone: '9830000006', pref_lang: 'bn-IN', pincode: '700091', city: 'Kolkata',
    demo_note: 'Chakra AMT',
    vehicles: [{ reg: 'WB02AK6789', sku: 'CHK-P-AMT', colour: 'Sunset Orange', purchase_date: '2025-07-07', last_service_date: '2026-01-12', last_service_km: 4800, warranty_till: '2028-07-06', rsa_valid_till: '2028-07-06', free_services_left: 2 }],
  },
  {
    id: 'CUST-1007', name: 'Rajesh Patel', phone: '9870000007', pref_lang: 'gu-IN', pincode: '380054', city: 'Ahmedabad',
    demo_note: 'Chakra petrol, roadside cover expired',
    vehicles: [{ reg: 'GJ01RT5566', sku: 'CHK-P-MT', colour: 'Arctic White', purchase_date: '2021-04-10', last_service_date: '2025-08-30', last_service_km: 58200, warranty_till: '2024-04-09', rsa_valid_till: '2024-04-09', free_services_left: 0 }],
  },
];

// Pre-existing open items, so status checks have something real to find.
export const SEED_REQUESTS = [
  { id: 'JC-7781', kind: 'workshop_job', registration_number: 'TS09EZ2210', status: 'IN_PROGRESS', detail: 'Periodic service plus front brake pads at Maruti Motors Kondapur. Stage: final road test and wash. Promised delivery today 6:00 PM. Approved estimate Rs 6,850.' },
  { id: 'TK-1093', kind: 'complaint', registration_number: 'DL3CBJ4521', status: 'IN_PROGRESS', detail: 'Infotainment screen flicker. Replacement display ordered; workshop will call to schedule fitment within 2 working days.' },
];

// ---------- helpers ----------

export function geocodePincode(pin) {
  const p = String(pin || '');
  if (PINCODES[p]) return { ...PINCODES[p], approx: false };
  const pre = PREFIXES[p.slice(0, 3)];
  return pre ? { ...pre, label: `${pre.label} (pincode ${p})`, approx: true } : null;
}

// Straight-line distance x 1.3 as a rough road-distance estimate, in km.
export function roadKm(a, b) {
  const R = 6371;
  const rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)) * 1.3 * 10) / 10;
}

export function mapModel(s) {
  if (!s) return null;
  const t = String(s).toUpperCase().replace(/[^A-Z]/g, '');
  return ['CHAKRA', 'KAVERI', 'SAHYADRI', 'NOVA'].find((k) => t.startsWith(k)) || null;
}

export function normalizePhone(s) {
  let d = String(s || '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}

export const formatPhone = (p) => (p ? `+91 ${p.slice(0, 5)} ${p.slice(5)}` : 'unknown');
export const maskPhone = (p) => (p ? `+91 XXXXXX${p.slice(-4)}` : 'unknown');
export const findCustomerByPhone = (p) => CUSTOMERS.find((c) => c.phone === p) || null;

export function openRequestsFor(customer) {
  if (!customer) return [];
  const regs = new Set(customer.vehicles.map((v) => v.reg));
  return SEED_REQUESTS.filter((r) => regs.has(r.registration_number));
}

export const DEMO_CALLERS = CUSTOMERS.map((c) => ({
  phone: c.phone,
  name: c.name,
  label: `${c.name} (${c.city}) - ${c.demo_note}`,
}));