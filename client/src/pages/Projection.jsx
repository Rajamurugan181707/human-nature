import { useMemo, useState } from 'react';
import { Area, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { HORIZONS, RAMP_DAYS, UNCERTAINTY, project } from '../../../shared/engine.js';
import { Card, Head, NeedAssessment, Page, fmt, go } from '../components/ui.jsx';
import { useApp } from '../lib/state.jsx';

export default function Projection() {
  const { inputs, recs } = useApp();
  const [h, setH] = useState(90);
  const p = useMemo(() => (inputs ? project(inputs, recs, h) : null), [inputs, recs, h]);
  if (!inputs) return <NeedAssessment />;
  if (!recs.length) return <Page><Head eyebrow="Future" title="Already doing great" sub="No applicable improvements were found for your answers, so there is nothing to project." /></Page>;

  const data = p.points.map((x) => ({ ...x, band: [x.low, x.high] }));
  const top = recs.slice(0, 3);

  return (
    <Page wide>
      <Head eyebrow="Future projection" title="Two possible futures" sub="Continue as you are, or adopt your top three recommendations. Scenarios, not predictions." />

      <Card className="mb-6 flex flex-wrap gap-2 items-center">
        <span className="eyebrow mr-3">Horizon</span>
        {HORIZONS.map(([d, l]) => (
          <button key={d} onClick={() => setH(d)} aria-pressed={h === d} className={`px-4 py-2 text-sm border transition-colors ${h === d ? 'bg-gold text-ink border-gold' : 'border-silver/30 text-silver hover:border-gold'}`}>{l}</button>
        ))}
      </Card>

      <div className="grid lg:grid-cols-[1.6fr_1fr] gap-6">
        <Card>
          <h2 className="eyebrow mb-4">Sustainability score over {HORIZONS.find(([d]) => d === h)[1]}</h2>
          <div className="h-80">
            <ResponsiveContainer>
              <ComposedChart data={data}>
                <CartesianGrid stroke="rgb(192 192 192 / .12)" vertical={false} />
                <XAxis dataKey="day" stroke="#C0C0C0" tick={{ fontSize: 12 }} unit="d" /><YAxis domain={[0, 100]} stroke="#C0C0C0" tick={{ fontSize: 12 }} />
                <Tooltip contentStyle={{ background: '#080808', border: '1px solid #D4AF37' }} formatter={(v) => (Array.isArray(v) ? `${v[0]}–${v[1]}` : v)} />
                <Legend />
                <Area dataKey="band" name={`Uncertainty (±${UNCERTAINTY * 100}% of change)`} stroke="none" fill="#00C781" fillOpacity={0.18} />
                <Line dataKey="current" name="Continue current habits" stroke="#C0C0C0" strokeWidth={2} dot={false} strokeDasharray="5 4" />
                <Line dataKey="adopted" name="Adopt recommendations" stroke="#00C781" strokeWidth={3} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <div className="grid gap-6 content-start">
          <Card>
            <h2 className="eyebrow mb-4">After {HORIZONS.find(([d]) => d === h)[1]}</h2>
            <dl className="grid gap-4 text-sm">
              <div className="flex justify-between"><dt className="text-silver">Score, current habits</dt><dd>{fmt(p.base.score)}</dd></div>
              <div className="flex justify-between"><dt className="text-silver">Score, with changes</dt><dd className="text-emerald">{fmt(p.scoreAdopted)}</dd></div>
              <div className="flex justify-between"><dt className="text-silver">Carbon emitted, current</dt><dd>{fmt(p.carbonCurrent)} kg</dd></div>
              <div className="flex justify-between"><dt className="text-silver">Carbon emitted, with changes</dt><dd className="text-emerald">{fmt(p.carbonAdopted)} kg</dd></div>
              <div className="flex justify-between border-t border-gold/20 pt-4"><dt>Carbon avoided (range)</dt><dd className="text-gold">{fmt(p.savedLow)}–{fmt(p.savedHigh)} kg</dd></div>
            </dl>
          </Card>
          <Card>
            <h2 className="eyebrow mb-3">Changes assumed</h2>
            <ol className="list-decimal list-inside text-sm text-silver grid gap-1.5">{top.map((r) => <li key={r.id}>{r.title}</li>)}</ol>
            <button className="text-xs tracking-widest uppercase text-gold mt-4 hover:text-white" onClick={() => go('/actions')}>See details</button>
          </Card>
        </div>
      </div>

      <Card className="mt-6">
        <h2 className="eyebrow mb-3">Assumptions &amp; uncertainty</h2>
        <ul className="text-sm text-silver grid gap-2 list-disc list-inside">
          <li>New habits are phased in linearly over {RAMP_DAYS} days, then held constant.</li>
          <li>The shaded band assumes the real effect of the changes could be ±{UNCERTAINTY * 100}% of the modelled effect. This is an assumption, not a statistical confidence interval.</li>
          <li>Your answers are treated as constant. Seasons, prices, grid decarbonisation and life changes are not modelled.</li>
          <li>Emission factors are rounded published averages; see the methodology on the Score page.</li>
        </ul>
      </Card>
    </Page>
  );
}
