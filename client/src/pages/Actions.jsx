import { ArrowRight } from 'lucide-react';
import { Card, Head, NeedAssessment, Page, fmt, go } from '../components/ui.jsx';
import { useApp } from '../lib/state.jsx';

const LEVEL = ['', 'Easy', 'Moderate', 'Hard'];

export default function Actions() {
  const { inputs, recs, result } = useApp();
  if (!inputs) return <NeedAssessment />;
  return (
    <Page>
      <Head eyebrow="Personalised" title="Your best next moves" sub={`Ranked by score gain per unit of effort. Each effect is computed by re-scoring your answers with that one change (current score ${fmt(result.score)}).`} />
      {!recs.length && <p className="text-silver">No applicable improvements found. Your answers already sit at the best end of every scale we measure.</p>}
      <ol className="grid gap-5">
        {recs.map((r, i) => {
          const e = r.effect;
          const gains = [
            e.carbonYear < -0.5 && `${fmt(-e.carbonYear)} kg CO2e/yr`, e.kwh < -0.05 && `${fmt(-e.kwh, 1)} kWh/person/month`,
            e.water < -0.5 && `${fmt(-e.water)} L/day`, e.waste < -0.05 && `${fmt(-e.waste, 1)} kg waste/week`,
          ].filter(Boolean);
          return (
            <li key={r.id}>
              <Card className="grid sm:grid-cols-[auto_1fr_auto] gap-5 items-start">
                <div className="h-display text-6xl text-gold/80 leading-none">{String(i + 1).padStart(2, '0')}</div>
                <div>
                  <h2 className="h-display text-3xl">{r.title}</h2>
                  <p className="text-sm text-silver mt-3"><span className="text-white">Problem:</span> {r.problem}</p>
                  <p className="text-sm text-silver mt-1.5"><span className="text-white">Do this:</span> {r.action}</p>
                  <p className="text-sm text-silver mt-1.5"><span className="text-white">Estimated benefit:</span> <span className="text-emerald">{gains.length ? gains.join(' · ') : 'improves habits score (no direct measured saving)'}</span></p>
                </div>
                <div className="sm:text-right text-sm">
                  <div className="h-display text-4xl text-emerald">+{fmt(e.score, 1)}</div>
                  <div className="text-[0.65rem] tracking-widest uppercase text-silver">score points</div>
                  <div className={`mt-3 inline-block text-[0.65rem] tracking-widest uppercase px-2 py-1 border ${r.difficulty === 1 ? 'border-emerald/60 text-emerald' : r.difficulty === 2 ? 'border-gold/60 text-gold' : 'border-silver/50 text-silver'}`}>{LEVEL[r.difficulty]}</div>
                </div>
              </Card>
            </li>
          );
        })}
      </ol>
      <p className="text-xs text-silver/80 mt-6">Effects are modelled estimates, not guarantees. Difficulty is a general judgement, not personalised.</p>
      {recs.length > 0 && <button className="btn btn-gold mt-8" onClick={() => go('/future')}>Project the top three <ArrowRight size={16} /></button>}
    </Page>
  );
}
