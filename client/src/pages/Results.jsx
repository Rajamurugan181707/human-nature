import { motion } from 'framer-motion';
import { ArrowRight, Droplets, Flame, Trash2, Zap } from 'lucide-react';
import { BOUNDS, CATEGORIES, FACTORS, INNER_WEIGHTS, WEIGHTS, highlights } from '../../../shared/engine.js';
import { Basis, Card, Head, NeedAssessment, Num, Page, ScoreRing, fmt, go } from '../components/ui.jsx';
import { useApp } from '../lib/state.jsx';

const cap = (s) => s[0].toUpperCase() + s.slice(1);

function Tile({ icon: Icon, label, value, unit, note }) {
  return (
    <Card>
      <Icon size={18} className="text-emerald mb-4" />
      <div className="h-display text-5xl"><Num v={value} dp={value < 100 ? 1 : 0} /></div>
      <div className="text-xs text-silver mt-1">{unit}</div>
      <div className="eyebrow mt-4">{label}</div>
      <p className="text-xs text-silver/80 mt-1">{note}</p>
    </Card>
  );
}

export default function Results() {
  const { result: r, inputs } = useApp();
  if (!r) return <NeedAssessment />;
  const m = r.metrics, h = highlights(r);
  const parts = [['Electricity', m.carbon.electricity], ['Travel', m.carbon.transport], ['Diet', m.carbon.diet]];
  const total = m.carbonYear || 1;

  return (
    <Page wide>
      <Head eyebrow="Your results" title="Your sustainability score" sub="Every number below comes from your answers and the documented methodology at the bottom of this page." />

      <div className="grid lg:grid-cols-[auto_1fr] gap-8 mb-8">
        <Card className="grid place-items-center p-10"><ScoreRing value={r.score} size={260} /></Card>
        <Card>
          <h2 className="eyebrow mb-5">Category scores · weighted</h2>
          <ul className="grid gap-5">
            {CATEGORIES.map((c) => (
              <li key={c}>
                <div className="flex justify-between text-sm mb-1.5"><span>{cap(c)} <span className="text-silver/80 text-xs">· weight {WEIGHTS[c] * 100}%</span></span><span className="text-gold"><Num v={r.categories[c]} dp={0} />/100</span></div>
                <div className="h-1.5 bg-silver/15"><motion.div className="h-full bg-emerald" initial={{ width: 0 }} animate={{ width: `${r.categories[c]}%` }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }} /></div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <h2 className="eyebrow mb-4 mt-12">Your footprint · four separate measurements</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <Tile icon={Flame} label="Carbon" value={m.carbonYear} unit="kg CO2e / year" note="Electricity + travel + diet only" />
        <Tile icon={Zap} label="Electricity" value={m.kwhPerPersonMonth} unit="kWh / person / month" note={`Household: ${inputs.energy.kwh} kWh ÷ ${inputs.energy.household}`} />
        <Tile icon={Droplets} label="Water" value={m.waterLitresDay} unit="litres / day" note="As you entered it" />
        <Tile icon={Trash2} label="Waste" value={m.wasteKgWeek} unit="kg / week" note="As you entered it" />
      </div>
      <Card className="mb-12">
        <h3 className="text-sm font-medium mb-4">Where your carbon comes from <Basis kind="estimated" /></h3>
        <div className="flex h-3 w-full overflow-hidden mb-3" role="img" aria-label="Carbon split by source">
          {parts.map(([n, v], i) => <div key={n} style={{ width: `${(v / total) * 100}%` }} className={['bg-gold', 'bg-emerald', 'bg-silver'][i]} />)}
        </div>
        <ul className="flex flex-wrap gap-x-8 gap-y-2 text-sm text-silver">
          {parts.map(([n, v], i) => <li key={n}><span className={`inline-block w-2.5 h-2.5 mr-2 ${['bg-gold', 'bg-emerald', 'bg-silver'][i]}`} />{n}: <span className="text-white">{fmt(v)}</span> kg ({fmt((v / total) * 100)}%)</li>)}
        </ul>
      </Card>

      <div className="grid md:grid-cols-2 gap-6 mb-12">
        {[['Strongest habits', h.strengths, 'text-emerald'], ['Biggest areas to improve', h.improve, 'text-gold']].map(([t, list, col]) => (
          <Card key={t}>
            <h2 className={`eyebrow mb-4 ${col}`}>{t}</h2>
            <ul className="grid gap-3">
              {list.map((f) => (
                <li key={f.category + f.id} className="flex items-center justify-between gap-3 text-sm">
                  <span>{f.label} <span className="text-silver/80">· {f.category}</span></span>
                  <span className="flex items-center gap-3"><Basis kind={f.basis} /><span className="w-10 text-right">{fmt(f.score)}</span></span>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap gap-4 mb-16">
        <button className="btn btn-gold" onClick={() => go('/simulate')}>Try the what-if simulator <ArrowRight size={16} /></button>
        <button className="btn btn-line" onClick={() => go('/actions')}>See recommendations</button>
        <button className="btn btn-line" onClick={() => go('/assess')}>Edit my answers</button>
      </div>

      <Card>
        <h2 className="h-display text-4xl mb-4">How this score is calculated</h2>
        <div className="grid md:grid-cols-2 gap-8 text-sm text-silver leading-relaxed">
          <div>
            <p><strong className="text-white">1. Normalise.</strong> Each factor is mapped to 0-100 between a documented best and worst value (below). <Basis kind="measured" /> factors use a number you typed; <Basis kind="estimated" /> factors derive from choices.</p>
            <p className="mt-3"><strong className="text-white">2. Combine.</strong> Factors are weighted inside each category, then categories are weighted into the overall score: {CATEGORIES.map((c) => `${cap(c)} ${WEIGHTS[c] * 100}%`).join(', ')}. The weights are design choices, not scientific constants.</p>
            <p className="mt-3"><strong className="text-white">3. Convert to carbon.</strong> Only electricity, travel and diet are converted, using rounded published averages. Water, waste and electricity stay in their own units.</p>
            <p className="mt-3 text-gold">Emission factors are approximate and vary by country and year.</p>
          </div>
          <div>
            <h3 className="eyebrow mb-3">Factors used</h3>
            <ul className="space-y-2 text-xs">
              <li>Grid: {FACTORS.grid.v} kg CO2e/kWh. {FACTORS.grid.src}</li>
              <li>Car/bus/rail/bike: {FACTORS.km.src}</li>
              <li>Diet: {FACTORS.diet.src}</li>
            </ul>
            <h3 className="eyebrow mt-5 mb-3">Best → worst bounds</h3>
            <ul className="space-y-2 text-xs">{Object.values(BOUNDS).map(([a, b, note]) => <li key={note}>{a} → {b}: {note}</li>)}</ul>
            <h3 className="eyebrow mt-5 mb-3">Factor weights inside categories</h3>
            <ul className="space-y-1 text-xs">{CATEGORIES.map((c) => <li key={c}>{cap(c)}: {r.factors[c].map((f, k) => `${f.label} ${INNER_WEIGHTS[c][k]}%`).join(' · ')}</li>)}</ul>
          </div>
        </div>
      </Card>
    </Page>
  );
}
