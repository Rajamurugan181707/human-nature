// HUMAN NATURE calculation engine. Pure functions, no UI/DB. Shared by client and server.
// Every constant is documented in FACTORS/BOUNDS. Emission factors are rounded published
// averages (they vary by country/year) - the UI labels them "approximate".

export const FACTORS = {
  grid: { v: 0.48, unit: 'kg CO2e/kWh', src: 'Global average grid intensity (Ember / IEA, c.2023). Varies widely by country.' },
  evKwhPerKm: { v: 0.17, unit: 'kWh/km', src: 'Typical electric car consumption (15-20 kWh/100 km); emissions use the grid factor above.' },
  km: { // kg CO2e per passenger-km
    petrol: 0.17, diesel: 0.17, hybrid: 0.11, bus: 0.10, rail: 0.04, two: 0.11, active: 0,
    src: 'UK DEFRA GHG conversion factors (rounded averages).',
  },
  diet: { // kg CO2e per person per day
    meatHeavy: 7.19, meatMedium: 5.63, meatLow: 4.67, pescatarian: 3.91, vegetarian: 3.81, vegan: 2.89,
    src: 'Scarborough et al. 2014, Climatic Change 125 (UK dietary groups).',
  },
  foodShareOfWaste: { v: 0.3, src: 'ASSUMPTION: food is ~30% of household waste by weight (varies by region).' },
  practiceSaving: { v: 0.03, src: 'ASSUMPTION: each extra energy-saving practice trims ~3% of electricity use.' },
};

export const DIETS = [
  ['meatHeavy', 'Meat in most meals'], ['meatMedium', 'Meat most days'], ['meatLow', 'Meat a few times a week'],
  ['pescatarian', 'Fish, no other meat'], ['vegetarian', 'Vegetarian'], ['vegan', 'Vegan'],
];

// Normalisation bounds: value at which a factor scores 100 (best) and 0 (worst).
// best/worst are design choices anchored to published reference points, not emission factors.
export const BOUNDS = {
  kwhPP: [30, 400, 'Per-person electricity, kWh/month. World average is ~280 (IEA).'],
  transportKg: [0, 10, 'Transport CO2e, kg/day. 10 kg is roughly a 60 km daily solo car commute.'],
  litres: [50, 300, 'Water, litres/person/day. WHO treats ~100 L as adequate access.'],
  wasteKg: [0.1, 2, 'Waste, kg/person/day. World average 0.74 (World Bank, What a Waste 2.0).'],
  dietKg: [2.89, 7.19, 'Diet CO2e kg/day (Scarborough 2014 vegan..meat-heavy).'],
  purchases: [0, 30, 'New (non-food) items bought per month.'],
  foodWaste: [0, 40, '% of food bought that is thrown away.'],
};

export const WEIGHTS = { energy: 0.25, transport: 0.25, water: 0.15, waste: 0.15, lifestyle: 0.2 };
export const CATEGORIES = Object.keys(WEIGHTS);

export const OPTIONS = {
  energyPractices: [['led', 'LED lighting'], ['unplug', 'Unplug idle devices'], ['efficient', 'Efficient appliances'], ['thermostat', 'Smart/managed heating & cooling'], ['insulation', 'Insulated home']],
  waterHabits: [['showers', 'Short showers'], ['leaks', 'Leaks fixed'], ['rainwater', 'Rainwater harvesting'], ['fullLoads', 'Full loads only']],
  waterIntensive: [['garden', 'Garden watering'], ['pool', 'Swimming pool'], ['carwash', 'Home car washing']],
  modes: [['car', 'Car'], ['bus', 'Bus'], ['rail', 'Train / metro'], ['two', 'Motorbike / scooter'], ['active', 'Walk / cycle']],
  fuels: [['petrol', 'Petrol'], ['diesel', 'Diesel'], ['hybrid', 'Hybrid'], ['ev', 'Electric']],
  segregation: [['none', 'None'], ['partial', 'Partial'], ['full', 'Full']],
  reusables: [['bottle', 'Bottle'], ['bag', 'Shopping bag'], ['cup', 'Coffee cup'], ['container', 'Food container']],
  consumption: [['minimal', 'Minimal - repair & reuse'], ['moderate', 'Moderate'], ['high', 'High - frequent upgrades']],
};

export const DEFAULTS = {
  energy: { kwh: 300, household: 3, renewable: 10, practices: ['led'] },
  water: { litres: 150, habits: [], intensive: [] },
  transport: { km: 20, mode: 'car', fuel: 'petrol', publicDays: 1 },
  waste: { kgWeek: 5, recycling: 30, foodWaste: 20, segregation: 'partial' },
  lifestyle: { purchases: 8, reusable: ['bag'], diet: 'meatMedium', consumption: 'moderate' },
};

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lin = (v, [best, worst]) => clamp(((worst - v) / (worst - best)) * 100, 0, 100);
const r1 = (x) => Math.round(x * 10) / 10;
const frac = (arr, opts) => (arr || []).filter((x) => opts.some(([k]) => k === x)).length / opts.length;

// ---------- validation (trust boundary: used by the form and by the server) ----------
const num = (v, lo, hi, name, errors) => {
  const n = Number(v);
  if (v === '' || v === null || v === undefined || !Number.isFinite(n) || n < lo || n > hi) { errors[name] = `Enter a number between ${lo} and ${hi}`; return lo; }
  return n;
};
const pick = (v, opts, name, errors) => { if (!opts.some(([k]) => k === v)) { errors[name] = 'Choose an option'; return opts[0][0]; } return v; };
const many = (v, opts) => (Array.isArray(v) ? v.filter((x) => opts.some(([k]) => k === x)) : []);

export function validate(i = {}) {
  const e = {};
  const en = i.energy || {}, wa = i.water || {}, tr = i.transport || {}, ws = i.waste || {}, li = i.lifestyle || {};
  const clean = {
    energy: { kwh: num(en.kwh, 0, 5000, 'energy.kwh', e), household: Math.round(num(en.household, 1, 20, 'energy.household', e)), renewable: num(en.renewable, 0, 100, 'energy.renewable', e), practices: many(en.practices, OPTIONS.energyPractices) },
    water: { litres: num(wa.litres, 5, 1000, 'water.litres', e), habits: many(wa.habits, OPTIONS.waterHabits), intensive: many(wa.intensive, OPTIONS.waterIntensive) },
    transport: { km: num(tr.km, 0, 500, 'transport.km', e), mode: pick(tr.mode, OPTIONS.modes, 'transport.mode', e), fuel: pick(tr.fuel, OPTIONS.fuels, 'transport.fuel', e), publicDays: num(tr.publicDays, 0, 7, 'transport.publicDays', e) },
    waste: { kgWeek: num(ws.kgWeek, 0, 100, 'waste.kgWeek', e), recycling: num(ws.recycling, 0, 100, 'waste.recycling', e), foodWaste: num(ws.foodWaste, 0, 60, 'waste.foodWaste', e), segregation: pick(ws.segregation, OPTIONS.segregation, 'waste.segregation', e) },
    lifestyle: { purchases: num(li.purchases, 0, 100, 'lifestyle.purchases', e), reusable: many(li.reusable, OPTIONS.reusables), diet: pick(li.diet, DIETS, 'lifestyle.diet', e), consumption: pick(li.consumption, OPTIONS.consumption, 'lifestyle.consumption', e) },
  };
  return { ok: Object.keys(e).length === 0, errors: e, clean };
}

// ---------- core calculation ----------
export function compute(i) {
  const { energy: en, water: wa, transport: tr, waste: ws, lifestyle: li } = i;
  const gridEff = FACTORS.grid.v * (1 - en.renewable / 100);

  const kwhPP = en.kwh / en.household;
  const elecKgMonth = kwhPP * gridEff;

  const carF = tr.fuel === 'ev' ? FACTORS.evKwhPerKm.v * FACTORS.grid.v : FACTORS.km[tr.fuel];
  const pub = tr.publicDays / 7;
  const transportKgDay = tr.mode === 'car'
    ? tr.km * ((1 - pub) * carF + pub * FACTORS.km.bus)
    : tr.km * FACTORS.km[tr.mode];

  const dietKgDay = FACTORS.diet[li.diet];
  const carbon = { electricity: elecKgMonth * 12, transport: transportKgDay * 365, diet: dietKgDay * 365 };
  const carbonYear = carbon.electricity + carbon.transport + carbon.diet;
  const wasteKgDay = ws.kgWeek / 7;

  // factor scores (0-100); basis = measured (user typed a number) or estimated (derived from choices)
  const f = (id, label, score, basis) => ({ id, label, score: r1(score), basis });
  const segScore = { none: 0, partial: 55, full: 100 }[ws.segregation];
  const consScore = { minimal: 100, moderate: 55, high: 10 }[li.consumption];
  const waterHabit = frac(wa.habits, OPTIONS.waterHabits) * 100;
  const waterIntensive = 100 - frac(wa.intensive, OPTIONS.waterIntensive) * 100;

  const factors = {
    energy: [
      f('kwh', 'Electricity use', lin(kwhPP, BOUNDS.kwhPP), 'measured'),
      f('renewable', 'Renewable share', en.renewable, 'measured'),
      f('practices', 'Energy-saving practices', frac(en.practices, OPTIONS.energyPractices) * 100, 'estimated'),
    ],
    transport: [
      f('transportCo2', 'Travel emissions', lin(transportKgDay, BOUNDS.transportKg), 'estimated'),
    ],
    water: [
      f('litres', 'Water use', lin(wa.litres, BOUNDS.litres), 'measured'),
      f('habits', 'Conservation habits', waterHabit, 'estimated'),
      f('intensive', 'Water-intensive activities', waterIntensive, 'estimated'),
    ],
    waste: [
      f('amount', 'Waste generated', lin(wasteKgDay, BOUNDS.wasteKg), 'measured'),
      f('recycling', 'Recycling rate', ws.recycling, 'measured'),
      f('food', 'Food waste', lin(ws.foodWaste, BOUNDS.foodWaste), 'measured'),
      f('segregation', 'Waste segregation', segScore, 'estimated'),
    ],
    lifestyle: [
      f('diet', 'Food choices', lin(dietKgDay, BOUNDS.dietKg), 'estimated'),
      f('purchases', 'Shopping frequency', lin(li.purchases, BOUNDS.purchases), 'measured'),
      f('reusable', 'Reusable products', frac(li.reusable, OPTIONS.reusables) * 100, 'estimated'),
      f('consumption', 'Consumption habits', consScore, 'estimated'),
    ],
  };
  // within-category weights
  const inner = { energy: [0.5, 0.3, 0.2], transport: [1], water: [0.5, 0.3, 0.2], waste: [0.4, 0.25, 0.2, 0.15], lifestyle: [0.4, 0.25, 0.2, 0.15] };
  const categories = {};
  for (const c of CATEGORIES) categories[c] = r1(factors[c].reduce((s, x, k) => s + x.score * inner[c][k], 0));
  const score = r1(CATEGORIES.reduce((s, c) => s + categories[c] * WEIGHTS[c], 0));

  return {
    score, categories, factors,
    metrics: {
      carbonYear: r1(carbonYear), carbon: Object.fromEntries(Object.entries(carbon).map(([k, v]) => [k, r1(v)])),
      kwhPerPersonMonth: r1(kwhPP), waterLitresDay: r1(wa.litres), wasteKgWeek: r1(ws.kgWeek), transportKgDay: r1(transportKgDay),
    },
  };
}

export const INNER_WEIGHTS = { energy: [50, 30, 20], transport: [100], water: [50, 30, 20], waste: [40, 25, 20, 15], lifestyle: [40, 25, 20, 15] };

// strongest / weakest individual factors for the results page
export function highlights(r) {
  const all = CATEGORIES.flatMap((c) => r.factors[c].map((x) => ({ ...x, category: c })));
  const s = [...all].sort((a, b) => b.score - a.score);
  return { strengths: s.slice(0, 3), improve: s.slice(-3).reverse() };
}

// ---------- what-if scenarios ----------
export const SCENARIO_DEFAULT = { elec: 0, publicShift: 0, foodWaste: 0, recycling: 0, purchases: 0, water: 0, renewable: 0 };
export const SCENARIO_CONTROLS = [
  { key: 'elec', label: 'Reduce electricity use', unit: '%', max: 50, step: 1 },
  { key: 'renewable', label: 'Raise renewable share', unit: ' pts', max: 100, step: 5 },
  { key: 'publicShift', label: 'Shift car trips to public transport', unit: '%', max: 100, step: 5 },
  { key: 'foodWaste', label: 'Reduce food waste', unit: '%', max: 100, step: 5 },
  { key: 'recycling', label: 'Increase recycling', unit: ' pts', max: 100, step: 5 },
  { key: 'purchases', label: 'Cut unnecessary purchases', unit: '%', max: 80, step: 5 },
  { key: 'water', label: 'Reduce water use', unit: '%', max: 50, step: 1 },
];

export function applyScenario(i, s) {
  const o = structuredClone(i);
  o.energy.kwh = i.energy.kwh * (1 - s.elec / 100);
  o.energy.renewable = clamp(i.energy.renewable + s.renewable, 0, 100);
  o.transport.publicDays = i.transport.publicDays + (7 - i.transport.publicDays) * (s.publicShift / 100);
  o.waste.kgWeek = i.waste.kgWeek * (1 - FACTORS.foodShareOfWaste.v * (s.foodWaste / 100));
  o.waste.foodWaste = i.waste.foodWaste * (1 - s.foodWaste / 100);
  o.waste.recycling = clamp(i.waste.recycling + s.recycling, 0, 100);
  o.lifestyle.purchases = i.lifestyle.purchases * (1 - s.purchases / 100);
  o.water.litres = i.water.litres * (1 - s.water / 100);
  return o;
}

export function delta(base, next) {
  const b = base.metrics, n = next.metrics;
  return {
    score: r1(next.score - base.score), carbonYear: r1(n.carbonYear - b.carbonYear),
    kwh: r1(n.kwhPerPersonMonth - b.kwhPerPersonMonth), water: r1(n.waterLitresDay - b.waterLitresDay), waste: r1(n.wasteKgWeek - b.wasteKgWeek),
  };
}

// ---------- recommendations (computed from the user's answers, ranked by score gain / effort) ----------
const nextDiet = (d) => DIETS[Math.min(DIETS.length - 1, DIETS.findIndex(([k]) => k === d) + 1)][0];
const all = (opts) => opts.map(([k]) => k);
const scen = (s) => (i) => applyScenario(i, { ...SCENARIO_DEFAULT, ...s });

const CANDIDATES = [
  { id: 'elec20', difficulty: 1, title: 'Cut electricity use by 20%', applies: (i) => i.energy.kwh / i.energy.household > 80,
    problem: (i) => `You use ${r1(i.energy.kwh / i.energy.household)} kWh per person each month.`, action: 'Switch off standby loads, use efficient settings and shift heavy appliance use.', patch: scen({ elec: 20 }) },
  { id: 'practices', difficulty: 1, title: 'Adopt the missing energy-saving practices', applies: (i) => i.energy.practices.length < 5,
    problem: (i) => `You use ${i.energy.practices.length} of 5 listed energy-saving practices.`, action: 'Add the remaining practices (LEDs, unplugging, efficient appliances, managed heating/cooling, insulation).',
    patch: (i) => { const o = structuredClone(i); const miss = 5 - i.energy.practices.length; o.energy.practices = all(OPTIONS.energyPractices); o.energy.kwh = i.energy.kwh * (1 - FACTORS.practiceSaving.v * miss); return o; } },
  { id: 'renewable', difficulty: 2, title: 'Move 50 points of your supply to renewables', applies: (i) => i.energy.renewable < 50,
    problem: (i) => `Only ${i.energy.renewable}% of your electricity is renewable.`, action: 'Choose a green tariff, install rooftop solar or join a community renewable scheme.', patch: scen({ renewable: 50 }) },
  { id: 'public', difficulty: 2, title: 'Take public transport on more days', applies: (i) => i.transport.mode === 'car' && i.transport.publicDays < 5 && i.transport.km > 0,
    problem: (i) => `You travel ${i.transport.km} km/day mostly by car and use public transport ${i.transport.publicDays} day(s)/week.`, action: 'Move half of your remaining car days to bus or rail.', patch: scen({ publicShift: 50 }) },
  { id: 'cleanCar', difficulty: 3, title: 'Switch to a hybrid or electric vehicle', applies: (i) => i.transport.mode === 'car' && ['petrol', 'diesel'].includes(i.transport.fuel),
    problem: (i) => `Your ${i.transport.fuel} car is your highest-emission travel option.`, action: 'When replacing your car, choose an EV or hybrid (or car-share for occasional trips).',
    patch: (i) => ({ ...i, transport: { ...i.transport, fuel: 'ev' } }) },
  { id: 'diet', difficulty: 2, title: 'Move one step down the meat ladder', applies: (i) => i.lifestyle.diet !== 'vegan',
    problem: (i) => `Your diet is estimated at ${FACTORS.diet[i.lifestyle.diet]} kg CO2e/day.`, action: 'Replace some meat meals with plant-based meals (e.g. a few meat-free days a week).',
    patch: (i) => ({ ...i, lifestyle: { ...i.lifestyle, diet: nextDiet(i.lifestyle.diet) } }) },
  { id: 'food', difficulty: 1, title: 'Halve your food waste', applies: (i) => i.waste.foodWaste > 8,
    problem: (i) => `About ${i.waste.foodWaste}% of the food you buy is thrown away.`, action: 'Plan meals, store food properly, freeze leftovers and compost scraps.', patch: scen({ foodWaste: 50 }) },
  { id: 'recycling', difficulty: 1, title: 'Raise recycling to at least 80%', applies: (i) => i.waste.recycling < 80,
    problem: (i) => `You recycle ${i.waste.recycling}% of your waste.`, action: 'Learn your local recycling rules and set up separate bins.', patch: (i) => ({ ...i, waste: { ...i.waste, recycling: 80 } }) },
  { id: 'segregation', difficulty: 1, title: 'Segregate all waste at source', applies: (i) => i.waste.segregation !== 'full',
    problem: (i) => `Waste segregation is "${i.waste.segregation}".`, action: 'Separate organic, recyclable and residual waste.', patch: (i) => ({ ...i, waste: { ...i.waste, segregation: 'full' } }) },
  { id: 'purchases', difficulty: 2, title: 'Buy 30% fewer new items', applies: (i) => i.lifestyle.purchases > 5,
    problem: (i) => `You buy about ${i.lifestyle.purchases} new items a month.`, action: 'Repair, borrow or buy second-hand first; wait 48 hours before non-essential purchases.', patch: scen({ purchases: 30 }) },
  { id: 'reusables', difficulty: 1, title: 'Carry the reusable basics', applies: (i) => i.lifestyle.reusable.length < 4,
    problem: (i) => `You use ${i.lifestyle.reusable.length} of 4 reusable products.`, action: 'Add a bottle, bag, cup and food container to your daily kit.',
    patch: (i) => ({ ...i, lifestyle: { ...i.lifestyle, reusable: all(OPTIONS.reusables) } }) },
  { id: 'waterHabits', difficulty: 1, title: 'Build water-saving habits', applies: (i) => i.water.habits.length < 4 || i.water.litres > 120,
    problem: (i) => `You use ${i.water.litres} L/day and ${i.water.habits.length} of 4 conservation habits.`, action: 'Shorten showers, fix leaks, run only full loads and capture rainwater (modelled as -20% water use).',
    patch: (i) => ({ ...i, water: { ...i.water, litres: i.water.litres * 0.8, habits: all(OPTIONS.waterHabits) } }) },
];

export function recommend(i, base = compute(i)) {
  return CANDIDATES.filter((c) => c.applies(i)).map((c) => {
    const d = delta(base, compute(c.patch(i)));
    return { id: c.id, title: c.title, problem: c.problem(i), action: c.action, difficulty: c.difficulty, effect: d, priority: d.score / c.difficulty, patch: c.patch };
  }).filter((r) => r.effect.score > 0.2 || r.effect.carbonYear < -1).sort((a, b) => b.priority - a.priority);
}

// ---------- projection: linear habit ramp to the target over RAMP_DAYS ----------
export const RAMP_DAYS = 90;
export const UNCERTAINTY = 0.15; // assumed +/-15% on the projected CHANGE; a stated assumption, not a statistical interval
export const HORIZONS = [[30, '30 days'], [90, '90 days'], [180, '6 months'], [365, '1 year']];

export function project(i, recs, horizon, topN = 3) {
  const base = compute(i);
  let cur = i;
  for (const r of recs.slice(0, topN)) cur = r.patch(cur);
  const tgt = compute(cur);
  const steps = 12, points = [];
  for (let k = 0; k <= steps; k++) {
    const d = Math.round((horizon * k) / steps), a = Math.min(1, d / RAMP_DAYS), ds = (tgt.score - base.score) * a;
    points.push({ day: d, current: base.score, adopted: r1(base.score + ds), low: r1(base.score + ds * (1 - UNCERTAINTY)), high: r1(base.score + ds * (1 + UNCERTAINTY)) });
  }
  const dailySaving = (base.metrics.carbonYear - tgt.metrics.carbonYear) / 365;
  let saved = 0;
  for (let d = 1; d <= horizon; d++) saved += dailySaving * Math.min(1, d / RAMP_DAYS);
  const baseCum = (base.metrics.carbonYear / 365) * horizon;
  return {
    points, base, target: tgt, adoptedIds: recs.slice(0, topN).map((r) => r.id),
    carbonCurrent: r1(baseCum), carbonAdopted: r1(baseCum - saved),
    savedLow: r1(saved * (1 - UNCERTAINTY)), savedHigh: r1(saved * (1 + UNCERTAINTY)),
    scoreAdopted: r1(base.score + (tgt.score - base.score) * Math.min(1, horizon / RAMP_DAYS)),
  };
}

// ---------- challenges: benefit is computed by the engine, scaled to the challenge length ----------
export const CHALLENGES = [
  { id: 'elec', title: 'Power down', days: 30, desc: 'Use 10% less electricity for 30 days.', patch: scen({ elec: 10 }) },
  { id: 'plastic', title: 'Plastic-free fortnight', days: 14, desc: 'Carry reusables and avoid single-use plastics for 14 days.', patch: (i) => ({ ...i, lifestyle: { ...i.lifestyle, reusable: all(OPTIONS.reusables) } }) },
  { id: 'transit', title: 'Public transport week', days: 7, desc: 'Take public transport every day for 7 days.', patch: scen({ publicShift: 100 }) },
  { id: 'food', title: 'Zero-waste kitchen', days: 21, desc: 'Cut food waste by 50% for 21 days.', patch: scen({ foodWaste: 50 }) },
  { id: 'shop', title: 'Buy nothing new', days: 14, desc: 'Cut new purchases by 50% for 14 days.', patch: scen({ purchases: 50 }) },
];
export function challengeBenefit(i, ch) {
  const d = delta(compute(i), compute(ch.patch(i)));
  return { carbonKg: r1(Math.max(0, -d.carbonYear) * (ch.days / 365)), kwh: r1(Math.max(0, -d.kwh) * (ch.days / 30)), waterL: r1(Math.max(0, -d.water) * ch.days), wasteKg: r1(Math.max(0, -d.waste) * (ch.days / 7)) };
}
