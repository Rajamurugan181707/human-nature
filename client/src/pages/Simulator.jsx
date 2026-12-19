import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { RotateCcw, Save, Trash2 } from 'lucide-react';
import { SCENARIO_CONTROLS, SCENARIO_DEFAULT, applyScenario, compute, delta } from '../../../shared/engine.js';
import { Card, Head, NeedAssessment, Num, Page, ScoreRing, fmt, sign } from '../components/ui.jsx';
import { useApp } from '../lib/state.jsx';

const PRESETS = [
  ['Quick wins', { elec: 10, foodWaste: 30, recycling: 20 }],
  ['Greener commute', { publicShift: 70, renewable: 20 }],
  ['Conscious consumer', { purchases: 40, foodWaste: 50, water: 15 }],
];
const ROWS = [
  ['Sustainability score', (x) => x.score, 0, '/100', 1],
  ['Carbon emissions', (x) => x.metrics.carbonYear, 0, ' kg CO2e/yr', -1],
  ['Electricity usage', (x) => x.metrics.kwhPerPersonMonth, 1, ' kWh/person/mo', -1],
  ['Water consumption', (x) => x.metrics.waterLitresDay, 0, ' L/day', -1],
  ['Waste generation', (x) => x.metrics.wasteKgWeek, 1, ' kg/week', -1],
];

export default function Simulator() {
  const { inputs, result: base } = useApp();
  const [s, setS] = useState(SCENARIO_DEFAULT);
  const [saved, setSaved] = useState([]);
  const sim = useMemo(() => (inputs ? compute(applyScenario(inputs, s)) : null), [inputs, s]);
  if (!inputs) return <NeedAssessment />;
  const d = delta(base, sim);
  const changed = Object.values(s).some(Boolean);
  const chart = [{ name: 'Current', score: base.score }, ...saved.map((x) => ({ name: x.name, score: x.score })), ...(changed ? [{ name: 'Live', score: sim.score }] : [])];

  const save = () => saved.length < 3 && setSaved([...saved, { name: `Scenario ${'ABC'[saved.length]}`, score: sim.score, carbon: sim.metrics.carbonYear, s }]);

  return (
    <Page wide>
      <Head eyebrow="Signature feature" title="What if…?" sub="Change habits and watch everything recalculate. These are scenarios built from your data, not guaranteed outcomes." />

      {/* single-column layouts: keep the live result visible while dragging sliders */}
      <div className="xl:hidden sticky top-[72px] z-30 -mx-5 sm:-mx-8 px-5 sm:px-8 py-3 mb-6 bg-ink/95 backdrop-blur border-b border-gold/20 flex items-center justify-between text-sm" aria-live="polite">
        <span>Score <span className="text-silver">{fmt(base.score)}</span> → <span className="text-gold h-display text-2xl"><Num v={sim.score} dp={0} /></span></span>
        <span className={d.carbonYear < 0 ? 'text-emerald' : 'text-silver'}>{sign(d.carbonYear, 0)} kg CO2e/yr</span>
      </div>

      <div className="grid xl:grid-cols-[1fr_1.1fr] gap-8">
        <Card className="grid gap-7 content-start">
          <div className="flex flex-wrap gap-2 items-center">
            <span className="eyebrow mr-2">Presets</span>
            {PRESETS.map(([n, p]) => <button key={n} className="text-xs px-3 py-1.5 border border-silver/30 hover:border-gold hover:text-gold transition-colors" onClick={() => setS({ ...SCENARIO_DEFAULT, ...p })}>{n}</button>)}
          </div>
          {SCENARIO_CONTROLS.map((c) => (
            <div key={c.key}>
              <label htmlFor={c.key} className="flex justify-between text-sm mb-2"><span>{c.label}</span><span className="text-gold">{s[c.key]}{c.unit}</span></label>
              <input id={c.key} type="range" min={0} max={c.max} step={c.step} value={s[c.key]} onChange={(e) => setS({ ...s, [c.key]: Number(e.target.value) })} />
            </div>
          ))}
          {inputs.transport.mode !== 'car' && s.publicShift > 0 && <p className="text-xs text-gold">Your main mode is not a car, so shifting car trips has no effect.</p>}
          <div className="flex gap-3">
            <button className="btn btn-line" onClick={() => setS(SCENARIO_DEFAULT)} disabled={!changed}><RotateCcw size={15} /> Reset</button>
            <button className="btn btn-gold" onClick={save} disabled={!changed || saved.length >= 3}><Save size={15} /> Save scenario</button>
          </div>
        </Card>

        <div className="grid gap-6 content-start">
          <Card className="flex flex-wrap items-center justify-around gap-6">
            <ScoreRing value={base.score} size={150} label="Current" stroke={8} />
            <span className="h-display text-4xl text-gold">→</span>
            <ScoreRing value={sim.score} size={150} label="Simulated" stroke={8} />
          </Card>

          <Card className="overflow-x-auto">
            <table className="w-full text-sm min-w-[460px]">
              <thead><tr className="text-left text-[0.65rem] tracking-widest uppercase text-silver"><th className="pb-3 font-normal">Metric</th><th className="pb-3 font-normal">Current</th><th className="pb-3 font-normal">Simulated</th><th className="pb-3 font-normal text-right">Change</th></tr></thead>
              <tbody>
                {ROWS.map(([name, get, dp, unit, good]) => {
                  const a = get(base), b = get(sim), diff = b - a, better = Math.abs(diff) < 0.05 ? null : diff * good > 0;
                  return (
                    <tr key={name} className="border-t border-gold/15">
                      <td className="py-3">{name}</td><td className="text-silver">{fmt(a, dp)}{unit}</td>
                      <td><Num v={b} dp={dp} />{unit}</td>
                      <td className={`text-right ${better === null ? 'text-silver' : better ? 'text-emerald' : 'text-gold'}`}>{sign(diff, dp)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="mt-4 text-sm">
              {changed ? <>Estimated savings: <span className="text-emerald">{fmt(-d.carbonYear)} kg CO2e/yr</span>, <span className="text-emerald">{fmt(-d.kwh, 1)} kWh/person/month</span>, <span className="text-emerald">{fmt(-d.water)} L/day</span>, <span className="text-emerald">{fmt(-d.waste, 1)} kg waste/week</span>.</> : 'Move a slider to see your estimated savings.'}
            </p>
            <p className="mt-2 text-xs text-silver/80">Estimates only. Real savings depend on follow-through, region and household.</p>
          </Card>
        </div>
      </div>

      <Card className="mt-8">
        <div className="flex items-center justify-between mb-4"><h2 className="eyebrow">Scenario comparison · score</h2>{saved.length > 0 && <button className="text-xs text-silver hover:text-gold flex items-center gap-1" onClick={() => setSaved([])}><Trash2 size={13} /> Clear</button>}</div>
        <div className="h-64">
          <ResponsiveContainer>
            <BarChart data={chart}>
              <CartesianGrid stroke="rgb(192 192 192 / .12)" vertical={false} />
              <XAxis dataKey="name" stroke="#C0C0C0" tick={{ fontSize: 12 }} /><YAxis domain={[0, 100]} stroke="#C0C0C0" tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={{ background: '#080808', border: '1px solid #D4AF37' }} cursor={{ fill: 'rgb(212 175 55 / .08)' }} />
              <Bar dataKey="score" radius={0}>{chart.map((c) => <Cell key={c.name} fill={c.name === 'Current' ? '#C0C0C0' : c.name === 'Live' ? '#D4AF37' : '#00C781'} />)}</Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        {saved.length === 0 && <p className="text-xs text-silver/80 mt-2">Save up to three scenarios to compare them side by side.</p>}
      </Card>
    </Page>
  );
}
