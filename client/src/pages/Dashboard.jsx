import { CartesianGrid, Legend, Line, LineChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CATEGORIES } from '../../../shared/engine.js';
import { Card, Head, NeedAssessment, Num, Page, fmt, go, sign } from '../components/ui.jsx';
import { useApp } from '../lib/state.jsx';

const date = (d) => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const tip = { contentStyle: { background: '#080808', border: '1px solid #D4AF37' } };
const cap = (s) => s[0].toUpperCase() + s.slice(1);

export default function Dashboard() {
  const { inputs, result, history, removeAssessment, loadAssessment } = useApp();
  if (!inputs) return <NeedAssessment />;
  const rows = history.length ? history : [{ id: 'now', createdAt: new Date().toISOString(), score: result.score, categories: result.categories, metrics: result.metrics, inputs }];
  const first = rows[0], last = rows[rows.length - 1], prev = rows[rows.length - 2] || last;
  const line = rows.map((h, i) => ({ n: `#${i + 1} ${date(h.createdAt)}`, score: h.score, carbon: h.metrics.carbonYear }));
  const radar = CATEGORIES.map((c) => ({ c: cap(c), First: first.categories[c], Latest: last.categories[c] }));
  const cards = [
    ['Sustainability score', last.score, prev.score, 0, '/100', 1],
    ['Carbon footprint', last.metrics.carbonYear, prev.metrics.carbonYear, 0, ' kg CO2e/yr', -1],
    ['Electricity', last.metrics.kwhPerPersonMonth, prev.metrics.kwhPerPersonMonth, 1, ' kWh/person/mo', -1],
    ['Water', last.metrics.waterLitresDay, prev.metrics.waterLitresDay, 0, ' L/day', -1],
    ['Waste', last.metrics.wasteKgWeek, prev.metrics.wasteKgWeek, 1, ' kg/week', -1],
  ];

  return (
    <Page wide>
      <Head eyebrow="Analytics" title="Your dashboard" sub={rows.length > 1 ? `${rows.length} assessments tracked. Changes compare your latest with the one before.` : 'Retake the assessment over time to see your trend. Your first one is recorded.'} />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4 mb-8">
        {cards.map(([n, v, p, dp, unit, good]) => {
          const d = v - p, better = Math.abs(d) < 0.05 ? null : d * good > 0;
          return (
            <Card key={n}>
              <div className="eyebrow mb-3">{n}</div>
              <div className="h-display text-4xl"><Num v={v} dp={dp} /></div>
              <div className="text-xs text-silver">{unit}</div>
              <div className={`text-xs mt-2 ${better === null ? 'text-silver/80' : better ? 'text-emerald' : 'text-gold'}`}>{rows.length > 1 ? `${sign(d, dp)} vs previous` : 'baseline'}</div>
            </Card>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        <Card>
          <h2 className="eyebrow mb-4">Score &amp; carbon trend</h2>
          <div className="h-72"><ResponsiveContainer>
            <LineChart data={line}>
              <CartesianGrid stroke="rgb(192 192 192 / .12)" vertical={false} />
              <XAxis dataKey="n" stroke="#C0C0C0" tick={{ fontSize: 11 }} /><YAxis yAxisId="s" domain={[0, 100]} stroke="#00C781" tick={{ fontSize: 11 }} /><YAxis yAxisId="c" orientation="right" stroke="#D4AF37" tick={{ fontSize: 11 }} />
              <Tooltip {...tip} /><Legend />
              <Line yAxisId="s" dataKey="score" name="Score" stroke="#00C781" strokeWidth={3} />
              <Line yAxisId="c" dataKey="carbon" name="kg CO2e/yr" stroke="#D4AF37" strokeWidth={2} strokeDasharray="5 4" />
            </LineChart>
          </ResponsiveContainer></div>
        </Card>
        <Card>
          <h2 className="eyebrow mb-4">Category performance</h2>
          <div className="h-72"><ResponsiveContainer>
            <RadarChart data={radar}>
              <PolarGrid stroke="rgb(192 192 192 / .2)" /><PolarAngleAxis dataKey="c" stroke="#C0C0C0" tick={{ fontSize: 12, fill: '#C0C0C0' }} /><PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
              {rows.length > 1 && <Radar name="First" dataKey="First" stroke="#C0C0C0" fill="#C0C0C0" fillOpacity={0.12} />}
              <Radar name="Latest" dataKey="Latest" stroke="#00C781" fill="#00C781" fillOpacity={0.3} />
              <Legend /><Tooltip {...tip} />
            </RadarChart>
          </ResponsiveContainer></div>
        </Card>
      </div>

      <Card className="overflow-x-auto">
        <h2 className="eyebrow mb-4">Assessment history</h2>
        <table className="w-full text-sm min-w-[520px]">
          <thead><tr className="text-left text-[0.65rem] tracking-widest uppercase text-silver"><th className="pb-3 font-normal">Date</th><th className="pb-3 font-normal">Score</th><th className="pb-3 font-normal">Carbon (kg/yr)</th><th className="pb-3" /></tr></thead>
          <tbody>
            {[...rows].reverse().map((h) => (
              <tr key={h.id} className="border-t border-gold/15">
                <td className="py-3">{new Date(h.createdAt).toLocaleString()}</td><td>{fmt(h.score)}</td><td>{fmt(h.metrics.carbonYear)}</td>
                <td className="text-right space-x-4 whitespace-nowrap">
                  {h.id !== 'now' && <><button className="text-xs tracking-widest uppercase text-gold hover:text-white" onClick={() => { loadAssessment(h); go('/results'); }}>Open</button>
                  <button className="text-xs tracking-widest uppercase text-silver hover:text-gold" onClick={() => window.confirm('Delete this assessment?') && removeAssessment(h.id)}>Delete</button></>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <button className="btn btn-gold mt-6" onClick={() => go('/assess')}>Retake assessment</button>
      </Card>
    </Page>
  );
}
