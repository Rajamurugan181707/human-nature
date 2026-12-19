import assert from 'node:assert/strict';
import { DEFAULTS, compute, validate, applyScenario, SCENARIO_DEFAULT, recommend, project, CHALLENGES, challengeBenefit, WEIGHTS } from './engine.js';

const base = compute(DEFAULTS);
assert(base.score >= 0 && base.score <= 100);
assert.equal(Math.round(Object.values(WEIGHTS).reduce((a, b) => a + b)), 1);

// identity scenario changes nothing; inputs are not mutated
const snap = JSON.stringify(DEFAULTS);
assert.equal(compute(applyScenario(DEFAULTS, SCENARIO_DEFAULT)).score, base.score);
assert.equal(JSON.stringify(DEFAULTS), snap);

// monotonic: less electricity / more recycling / EV never lower the score or raise carbon
const less = compute(applyScenario(DEFAULTS, { ...SCENARIO_DEFAULT, elec: 30 }));
assert(less.score > base.score && less.metrics.carbonYear < base.metrics.carbonYear);
assert(compute(applyScenario(DEFAULTS, { ...SCENARIO_DEFAULT, recycling: 40 })).score > base.score);
const ev = compute({ ...DEFAULTS, transport: { ...DEFAULTS.transport, fuel: 'ev' } });
assert(ev.metrics.carbonYear < base.metrics.carbonYear);

// different users get different results
assert.notEqual(compute({ ...DEFAULTS, energy: { ...DEFAULTS.energy, kwh: 900 } }).score, base.score);

// validation rejects bad input
assert(!validate({ ...DEFAULTS, energy: { ...DEFAULTS.energy, kwh: -5 } }).ok);
assert(!validate({}).ok);
assert(validate(DEFAULTS).ok);

// recommendations ranked, projection ramps and never overshoots
const recs = recommend(DEFAULTS);
assert(recs.length > 3);
for (let k = 1; k < recs.length; k++) assert(recs[k - 1].priority >= recs[k].priority);
const p = project(DEFAULTS, recs, 365);
assert.equal(p.points[0].adopted, base.score);
assert(p.scoreAdopted > base.score && p.scoreAdopted <= 100);
assert(p.carbonAdopted < p.carbonCurrent);
assert(challengeBenefit(DEFAULTS, CHALLENGES[0]).kwh > 0);
console.log('engine ok', { score: base.score, carbonYear: base.metrics.carbonYear, top: recs.slice(0, 3).map((r) => r.id), proj: p.scoreAdopted });
