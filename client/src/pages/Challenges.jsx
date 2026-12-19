import { Award, Check, Lock } from 'lucide-react';
import { CHALLENGES, challengeBenefit } from '../../../shared/engine.js';
import { Card, Head, NeedAssessment, Page, fmt } from '../components/ui.jsx';
import { useApp } from '../lib/state.jsx';

export default function Challenges() {
  const { inputs, result, challenges, history, logChallenge, apiOk } = useApp();
  if (!inputs) return <NeedAssessment />;
  const prog = Object.fromEntries(challenges.map((c) => [c.id, c]));
  const done = CHALLENGES.filter((c) => prog[c.id]?.completedAt);
  const earned = done.reduce((t, c) => { const b = challengeBenefit(inputs, c); return { carbon: t.carbon + b.carbonKg, kwh: t.kwh + b.kwh, water: t.water + b.waterL, waste: t.waste + b.wasteKg }; }, { carbon: 0, kwh: 0, water: 0, waste: 0 });
  const best = Math.max(result.score, ...history.map((h) => h.score));
  const BADGES = [
    ['First step', 'Complete an assessment', history.length >= 1],
    ['Green 70', 'Reach a score of 70', best >= 70],
    ['Challenger', 'Complete a challenge', done.length >= 1],
    ['Planet hero', 'Complete all challenges', done.length === CHALLENGES.length],
  ];

  return (
    <Page>
      <Head eyebrow="Optional" title="Challenges" sub="Short commitments tied to measurable actions. Log each day you keep your commitment." />
      {!apiOk && <p className="text-gold text-sm mb-6">Progress is saved by the server, which is offline right now.</p>}

      <div className="grid sm:grid-cols-4 gap-3 mb-10">
        {BADGES.map(([n, d, ok]) => (
          <Card key={n} className={`text-center ${ok ? '' : 'opacity-50'}`}>
            {ok ? <Award className="mx-auto text-gold" /> : <Lock className="mx-auto text-silver" size={22} />}
            <div className="h-display text-2xl mt-2">{n}</div><div className="text-xs text-silver mt-1">{d}</div>
          </Card>
        ))}
      </div>

      <ul className="grid gap-5">
        {CHALLENGES.map((c) => {
          const p = prog[c.id], days = p?.daysDone || 0, finished = !!p?.completedAt, b = challengeBenefit(inputs, c);
          const gains = [b.carbonKg > 0 && `${fmt(b.carbonKg, 1)} kg CO2e`, b.kwh > 0 && `${fmt(b.kwh, 1)} kWh`, b.waterL > 0 && `${fmt(b.waterL)} L water`, b.wasteKg > 0 && `${fmt(b.wasteKg, 1)} kg waste`].filter(Boolean);
          return (
            <li key={c.id}>
              <Card className="grid sm:grid-cols-[1fr_auto] gap-5 items-center">
                <div>
                  <h2 className="h-display text-3xl flex items-center gap-3">{c.title}{finished && <Check className="text-emerald" size={22} aria-label="Completed" />}</h2>
                  <p className="text-sm text-silver mt-1">{c.desc}</p>
                  <p className="text-xs mt-2 text-silver/80">Estimated benefit if completed: <span className="text-emerald">{gains.length ? gains.join(' · ') : 'habit building (no directly measured saving)'}</span></p>
                  <div className="mt-4 h-1.5 bg-silver/15" role="progressbar" aria-valuemin={0} aria-valuemax={c.days} aria-valuenow={days} aria-label={`${c.title} progress`}><div className="h-full bg-emerald transition-all duration-500" style={{ width: `${(days / c.days) * 100}%` }} /></div>
                  <p className="text-xs text-silver mt-1.5">{days} / {c.days} days</p>
                </div>
                <button className="btn btn-gold" disabled={finished || !apiOk} onClick={() => logChallenge(c.id, days + 1)}>{finished ? 'Done' : 'Log a day'}</button>
              </Card>
            </li>
          );
        })}
      </ul>

      <Card className="mt-8">
        <h2 className="eyebrow mb-3">Achieved so far (completed challenges only)</h2>
        <p className="text-sm text-silver">{done.length ? `${fmt(earned.carbon, 1)} kg CO2e · ${fmt(earned.kwh, 1)} kWh · ${fmt(earned.water)} L water · ${fmt(earned.waste, 1)} kg waste avoided (modelled from your assessment).` : 'Complete a challenge to see your modelled savings here.'}</p>
      </Card>
    </Page>
  );
}
