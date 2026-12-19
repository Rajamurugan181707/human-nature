import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Car, Check, Droplets, Recycle, ShoppingBag, Zap } from 'lucide-react';
import { DEFAULTS, DIETS, OPTIONS, validate } from '../../../shared/engine.js';
import { Card, Head, Page, Tip, go } from '../components/ui.jsx';
import { useApp } from '../lib/state.jsx';

// ---- small form controls ----
const Label = ({ id, children, tip }) => <label htmlFor={id} className="relative block text-sm font-medium mb-2">{children}{tip && <Tip text={tip} />}</label>;
const Err = ({ id, msg }) => (msg ? <p id={`${id}-err`} role="alert" className="text-xs text-gold mt-1.5">{msg}</p> : null);

function NumField({ id, label, tip, unit, value, onChange, error }) {
  return (
    <div>
      <Label id={id} tip={tip}>{label}</Label>
      <div className={`flex items-center border bg-ink ${error ? 'border-gold' : 'border-silver/30 focus-within:border-gold'}`}>
        <input id={id} type="number" inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} className="w-full bg-transparent px-4 py-3 outline-none" />
        {unit && <span className="pr-4 text-xs text-silver whitespace-nowrap">{unit}</span>}
      </div>
      <Err id={id} msg={error} />
    </div>
  );
}

function Slide({ id, label, tip, unit = '%', value, onChange, min = 0, max = 100, step = 1 }) {
  return (
    <div>
      <Label id={id} tip={tip}>{label}: <span className="text-gold">{Number(value).toFixed(step < 1 ? 1 : 0)}{unit}</span></Label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

function Chips({ label, tip, options, value, onChange, multi }) {
  const toggle = (k) => onChange(multi ? (value.includes(k) ? value.filter((x) => x !== k) : [...value, k]) : k);
  const on = (k) => (multi ? value.includes(k) : value === k);
  return (
    <fieldset>
      <legend className="relative text-sm font-medium mb-2">{label}{tip && <Tip text={tip} />}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([k, l]) => (
          <button key={k} type="button" role={multi ? 'checkbox' : 'radio'} aria-checked={on(k)} onClick={() => toggle(k)}
            className={`min-h-11 px-4 py-2 text-sm border transition-colors ${on(k) ? 'bg-gold text-ink border-gold' : 'border-silver/30 text-silver hover:border-gold hover:text-white'}`}>{l}</button>
        ))}
      </div>
    </fieldset>
  );
}

// ---- steps ----
const STEPS = [
  { key: 'energy', title: 'Energy', icon: Zap, intro: 'Your household electricity and how you save it.' },
  { key: 'water', title: 'Water', icon: Droplets, intro: 'Daily consumption and conservation habits.' },
  { key: 'transport', title: 'Transport', icon: Car, intro: 'How far you travel and how.' },
  { key: 'waste', title: 'Waste', icon: Recycle, intro: 'What you throw away and what you recycle.' },
  { key: 'lifestyle', title: 'Lifestyle', icon: ShoppingBag, intro: 'Shopping, reusables and food.' },
];

function Fields({ k, d, set, err }) {
  const e = (n) => err[`${k}.${n}`];
  const s = (n) => (v) => set(k, n, v);
  if (k === 'energy') return (<>
    <NumField id="kwh" label="Monthly household electricity" tip="Find this on your electricity bill (kWh, not cost)." unit="kWh / month" value={d.kwh} onChange={s('kwh')} error={e('kwh')} />
    <NumField id="household" label="People in household" tip="Electricity is divided per person for scoring." unit="people" value={d.household} onChange={s('household')} error={e('household')} />
    <Slide id="renewable" label="Renewable share of your electricity" tip="Green tariff or on-site solar. If unsure, leave your best estimate." value={d.renewable} onChange={s('renewable')} />
    <Chips multi label="Energy-saving practices" options={OPTIONS.energyPractices} value={d.practices} onChange={s('practices')} />
  </>);
  if (k === 'water') return (<>
    <NumField id="litres" label="Water used per person per day" tip="Typical showers use 40-80 L; a full day is often 100-200 L. Use your bill if it shows litres." unit="litres / day" value={d.litres} onChange={s('litres')} error={e('litres')} />
    <Chips multi label="Conservation habits" options={OPTIONS.waterHabits} value={d.habits} onChange={s('habits')} />
    <Chips multi label="Water-intensive activities you do" options={OPTIONS.waterIntensive} value={d.intensive} onChange={s('intensive')} />
  </>);
  if (k === 'transport') return (<>
    <NumField id="km" label="Daily travel distance" tip="Average kilometres you travel per day, all trips combined." unit="km / day" value={d.km} onChange={s('km')} error={e('km')} />
    <Chips label="Main way you travel" options={OPTIONS.modes} value={d.mode} onChange={s('mode')} />
    {d.mode === 'car' && <>
      <Chips label="Vehicle fuel type" options={OPTIONS.fuels} value={d.fuel} onChange={s('fuel')} />
      <Slide id="pub" label="Days per week you use public transport instead" unit=" days" min={0} max={7} step={1} value={d.publicDays} onChange={s('publicDays')} />
    </>}
  </>);
  if (k === 'waste') return (<>
    <NumField id="kgWeek" label="Waste you generate per person per week" tip="A typical full kitchen bin is 3-5 kg. Divide household waste by people." unit="kg / week" value={d.kgWeek} onChange={s('kgWeek')} error={e('kgWeek')} />
    <Slide id="recycling" label="Share of your waste that you recycle" value={d.recycling} onChange={s('recycling')} />
    <Slide id="foodWaste" label="Share of food you buy that is thrown away" tip="Honest estimate: leftovers, spoiled or unused food." max={60} value={d.foodWaste} onChange={s('foodWaste')} />
    <Chips label="Waste segregation" options={OPTIONS.segregation} value={d.segregation} onChange={s('segregation')} />
  </>);
  return (<>
    <NumField id="purchases" label="New non-food items bought per month" tip="Clothes, gadgets, home goods, etc." unit="items / month" value={d.purchases} onChange={s('purchases')} error={e('purchases')} />
    <Chips multi label="Reusable products you use regularly" options={OPTIONS.reusables} value={d.reusable} onChange={s('reusable')} />
    <Chips label="Food consumption pattern" tip="Used to estimate diet emissions (UK dietary groups, Scarborough 2014)." options={DIETS} value={d.diet} onChange={s('diet')} />
    <Chips label="Consumption habits" options={OPTIONS.consumption} value={d.consumption} onChange={s('consumption')} />
  </>);
}

export default function Assess() {
  const { inputs, submit } = useApp();
  const [draft, setDraft] = useState(() => structuredClone(inputs || DEFAULTS));
  const [step, setStep] = useState(0);
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);
  const review = step === STEPS.length;

  const set = (cat, key, val) => { setDraft((d) => ({ ...d, [cat]: { ...d[cat], [key]: val } })); setErr((e) => ({ ...e, [`${cat}.${key}`]: undefined })); };
  const next = () => {
    const bad = Object.fromEntries(Object.entries(validate(draft).errors).filter(([k]) => k.startsWith(`${STEPS[step].key}.`)));
    setErr(bad);
    if (!Object.keys(bad).length) { setStep(step + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  };
  const finish = async () => {
    setBusy(true);
    const v = await submit(draft);
    setBusy(false);
    if (v.ok) go('/results'); else { setErr(v.errors); setStep(STEPS.findIndex((s) => Object.keys(v.errors).some((k) => k.startsWith(s.key)))); }
  };

  return (
    <Page>
      <Head eyebrow={review ? 'Review' : `Step ${step + 1} of ${STEPS.length}`} title={review ? 'Check your answers' : STEPS[step].title} sub={review ? 'Edit anything, then see your score.' : STEPS[step].intro} />

      <ol className="flex gap-2 mb-8" aria-label="Progress">
        {[...STEPS, { title: 'Review' }].map((s, i) => (
          <li key={s.title} className="flex-1">
            <button onClick={() => i <= step && setStep(i)} disabled={i > step} aria-label={`${s.title}${i < step ? ' (done)' : ''}`} aria-current={i === step ? 'step' : undefined}
              className={`block w-full h-1 ${i < step ? 'bg-emerald' : i === step ? 'bg-gold' : 'bg-silver/20'}`} />
            <span className="hidden sm:block text-[0.65rem] tracking-widest uppercase text-silver mt-2">{s.title}</span>
          </li>
        ))}
      </ol>

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.3 }}>
          {review ? (
            <div className="grid gap-4">
              {STEPS.map((s, i) => (
                <Card key={s.key} className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="h-display text-2xl flex items-center gap-2"><s.icon size={18} className="text-emerald" />{s.title}</h3>
                    <p className="text-sm text-silver mt-2">{summary(s.key, draft[s.key])}</p>
                  </div>
                  <button className="text-xs tracking-widest uppercase text-gold hover:text-white shrink-0" onClick={() => setStep(i)}>Edit</button>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="grid gap-7"><Fields k={STEPS[step].key} d={draft[STEPS[step].key]} set={set} err={err} /></Card>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="flex justify-between mt-8">
        <button className="btn btn-line" disabled={step === 0} onClick={() => setStep(step - 1)}><ArrowLeft size={16} /> Back</button>
        {review
          ? <button className="btn btn-gold" disabled={busy} onClick={finish}>{busy ? 'Calculating…' : 'See my score'} <Check size={16} /></button>
          : <button className="btn btn-gold" onClick={next}>Next <ArrowRight size={16} /></button>}
      </div>
    </Page>
  );
}

const label = (opts, k) => opts.find(([x]) => x === k)?.[1] || k;
function summary(k, d) {
  if (k === 'energy') return `${d.kwh} kWh/month for ${d.household} people · ${d.renewable}% renewable · ${d.practices.length}/5 saving practices`;
  if (k === 'water') return `${d.litres} L/person/day · ${d.habits.length}/4 habits · ${d.intensive.length} intensive activities`;
  if (k === 'transport') return `${d.km} km/day by ${label(OPTIONS.modes, d.mode).toLowerCase()}${d.mode === 'car' ? ` (${d.fuel}), public transport ${d.publicDays} day(s)/week` : ''}`;
  if (k === 'waste') return `${d.kgWeek} kg/week · ${d.recycling}% recycled · ${d.foodWaste}% food wasted · segregation: ${d.segregation}`;
  return `${d.purchases} new items/month · ${d.reusable.length}/4 reusables · ${label(DIETS, d.diet)} · ${d.consumption} consumption`;
}
