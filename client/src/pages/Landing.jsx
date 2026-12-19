import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { ArrowRight, Car, Droplets, Recycle, ShoppingBag, Zap } from 'lucide-react';
import { ChapterDots, DrawLine, Reveal, ScoreRing, go } from '../components/ui.jsx';

const CHAPTERS = [['top', 'Introduction'], ['gap', 'The gap'], ['cloud', 'The story'], ['lenses', 'Five lenses'], ['whatif', 'What-if simulator'], ['science', 'The science']];
import { FACTORS, WEIGHTS } from '../../../shared/engine.js';

// Each hero image maps to an assessment category: click to learn more, like Getty's artworks.
const PLATES = [
  { src: 'canopy', cls: 'hidden lg:block left-[46%] bottom-[3%] w-24 sm:w-32', speed: -120, rot: -4, cat: 'Waste', blurb: 'Forests absorb carbon, but landfill and food waste release it. Waste is 15% of your score: amount, recycling, food waste and segregation.', alt: 'Misty forest canopy seen from above' },
  { src: 'wind', cls: 'hidden sm:block right-[4%] top-[12%] w-24 sm:w-36', speed: -200, rot: 5, cat: 'Energy', blurb: 'Electricity and its source is 25% of your score. Renewable share and saving habits matter as much as how much you use.', alt: 'Wind turbines on a hill at sunset' },
  { src: 'sapling', cls: 'hidden lg:block left-[8%] bottom-[8%] w-24 sm:w-36', speed: -80, rot: 3, cat: 'Lifestyle', blurb: 'What you buy, carry and eat is 20% of your score: shopping frequency, reusables, diet and consumption habits.', alt: 'A hand holding soil with a young plant' },
  { src: 'hills', cls: 'hidden lg:block right-[6%] bottom-[10%] w-28 sm:w-44', speed: -160, rot: -3, cat: 'Transport', blurb: 'How far and how you travel is 25% of your score. Mode, fuel type and public transport days change it the most.', alt: 'A lone figure on sunlit green hills' },
];

function PlateDialog({ p, onClose }) {
  useEffect(() => { const f = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, [onClose]);
  return (
    <motion.div className="fixed inset-0 z-[75] grid place-items-center p-5 bg-ink/85 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div role="dialog" aria-modal="true" aria-label={p.cat} onClick={(e) => e.stopPropagation()} initial={{ y: 30, scale: 0.96 }} animate={{ y: 0, scale: 1 }} exit={{ y: 20, opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="panel max-w-3xl w-full grid sm:grid-cols-[1fr_1.2fr] overflow-hidden">
        <img src={`/img/${p.src}.jpg`} alt={p.alt} className="w-full h-56 sm:h-full object-cover" />
        <div className="p-6 sm:p-8">
          <p className="eyebrow mb-3">Category</p>
          <h2 className="h-display text-5xl">{p.cat}</h2>
          <p className="text-silver mt-4 leading-relaxed text-sm">{p.blurb}</p>
          <div className="flex gap-3 mt-7 flex-wrap">
            <button autoFocus className="btn btn-gold" onClick={() => go('/assess')}>Assess {p.cat.toLowerCase()} <ArrowRight size={16} /></button>
            <button className="btn btn-line" onClick={onClose}>Close</button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ---- scroll-scrubbed image field (after Getty "Tracing Art"): images drift at different speeds while a story advances ----
const CLOUD = [
  { src: 'canopy', x: 6, y: 12, w: 16, from: 260, to: -380, r: -4 },
  { src: 'wind', x: 74, y: 8, w: 15, from: 380, to: -520, r: 5 },
  { src: 'sapling', x: 12, y: 58, w: 14, from: 200, to: -300, r: 3 },
  { src: 'hills', x: 78, y: 52, w: 17, from: 320, to: -460, r: -3 },
  { src: 'tree', x: 40, y: 4, w: 11, from: 480, to: -640, r: 2 },
  { src: 'wind', x: 58, y: 72, w: 11, from: 560, to: -700, r: -5 },
  { src: 'canopy', x: 28, y: 74, w: 10, from: 420, to: -560, r: 4 },
  { src: 'sapling', x: 88, y: 28, w: 9, from: 600, to: -720, r: -2 },
];
const STORY = ['Every switch, trip and meal leaves a mark.', 'Together they add up: electricity, water, waste, travel.', 'Change a few, and the future looks different.'];

function Drift({ it, p }) {
  const y = useTransform(p, [0, 1], [it.from, it.to]);
  const opacity = useTransform(p, [0, 0.12, 0.88, 1], [0, 0.9, 0.9, 0]);
  return <motion.img src={`/img/${it.src}.jpg`} alt="" loading="lazy" style={{ left: `${it.x}%`, top: `${it.y}%`, width: `${it.w}%`, minWidth: 64, y, opacity, rotate: it.r }}
    className="absolute aspect-[3/4] object-cover border border-gold/30 grayscale-[.4] shadow-xl shadow-black" />;
}
function Line({ i, p }) {
  const a = i / 3;
  const opacity = useTransform(p, [a, a + 0.05, a + 0.28, a + 0.33], [0, 1, 1, i === 2 ? 1 : 0]);
  const y = useTransform(p, [a, a + 0.05], [20, 0]);
  return <motion.p style={{ opacity, y }} className="absolute inset-x-0 font-serif text-2xl sm:text-4xl leading-snug text-center px-6">{STORY[i]}</motion.p>;
}
function Cloud() {
  const ref = useRef(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const focusScale = useTransform(p, [0, 1], [0.88, 1.08]);
  const focusY = useTransform(p, [0, 1], [60, -60]);
  return (
    <section id="cloud" ref={ref} className="relative z-10 h-[320vh]" aria-label="Story: how everyday actions add up">
      <div className="sticky top-0 h-screen overflow-hidden">
        {CLOUD.map((it, i) => <Drift key={i} it={it} p={p} />)}
        <motion.img src="/img/tree.jpg" alt="A person meditating beneath a large tree in rays of light" loading="lazy" style={{ scale: focusScale, y: focusY }}
          className="absolute left-1/2 top-[14%] -translate-x-1/2 w-[min(46vw,300px)] aspect-[3/4] object-cover border border-gold/60 shadow-2xl shadow-black" />
        <div className="absolute inset-x-0 bottom-[20%] h-28">{STORY.map((_, i) => <Line key={i} i={i} p={p} />)}</div>
        <div className="absolute inset-x-6 sm:inset-x-[20%] bottom-[9%] flex items-center gap-4 text-[0.65rem] tracking-[0.25em] uppercase text-silver">
          <span>Today</span><div className="relative flex-1 h-px bg-silver/25"><motion.div style={{ scaleX: p }} className="absolute inset-0 bg-gold origin-left" /></div><span>1 year</span>
        </div>
      </div>
    </section>
  );
}

const CATS = [
  [Zap, 'Energy', 'Electricity, renewables, household size, saving habits'],
  [Droplets, 'Water', 'Daily use, conservation habits, water-intensive activities'],
  [Car, 'Transport', 'Distance, mode, fuel type, public transport days'],
  [Recycle, 'Waste', 'Amount, recycling, food waste, segregation'],
  [ShoppingBag, 'Lifestyle', 'Shopping, reusables, diet, consumption habits'],
];

// ---- Getty "Tracing Art" opening, replicated: title splits -> images stream along an S-curve ->
// compress into one stacked pile -> pile bursts outward into a field. One timed timeline on load; scroll then drifts the field away. ----
const SRCS = ['canopy', 'wind', 'sapling', 'hills', 'tree'];
const INFO = Object.fromEntries([...PLATES, { src: 'tree', cat: 'Water', blurb: 'Healthy ecosystems depend on clean, plentiful water. Water is 15% of your score: how much you use, your conservation habits and water-intensive activities.', alt: 'A person meditating under a large tree in rays of light' }].map((p) => [p.src, p]));
const rnd = (i, n) => { const x = Math.sin(i * 97.13 + n * 31.7) * 10000; return x - Math.floor(x); };
const TILES = Array.from({ length: 30 }, (_, i) => {
  let x = 4 + rnd(i, 1) * 90, y = 6 + rnd(i, 2) * 84;
  if (Math.abs(x - 50) < 24 && Math.abs(y - 50) < 22) y = Math.min(94, Math.max(4, y < 50 ? y - 26 : y + 26)); // keep the text zone clear
  return { src: SRCS[i % 5], x, y, w: 64 + rnd(i, 3) * 120, ar: [0.75, 1, 1.3, 0.62][i % 4], z: 0.4 + rnd(i, 4) * 1.1, rot: (rnd(i, 5) - 0.5) * 14,
    ox: rnd(i, 6) * 100, oy: rnd(i, 7) * 100, t: 6 + rnd(i, 8) * 8, jx: (rnd(i, 9) - 0.5) * 36, jy: (rnd(i, 10) - 0.5) * 36, jr: (rnd(i, 11) - 0.5) * 24 };
});

const sm = (a, b, v) => Math.min(1, Math.max(0, (v - a) / (b - a)));
const eo = (x) => 1 - (1 - x) ** 3;
const eio = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const pathPt = (u, vp) => ({ x: vp.w / 2 + Math.sin(u * Math.PI * 2) * Math.min(vp.w * 0.14, 110), y: vp.h * (0.24 + 0.5 * u) });

// where a tile is at intro time v (0..1): path -> pile -> field
function place(t, i, N, v, vp) {
  const bt = 0.06 + (i / N) * 0.28, slot = i / (N - 1);
  const u = slot * eo(sm(bt, bt + 0.22, v));
  let P = pathPt(u, vp), sc = 0.3, rot = Math.sin(u * 9) * 8;
  const op0 = sm(bt, bt + 0.03, v);
  const c = eio(sm(0.5, 0.72, v));
  P = { x: P.x + (vp.w / 2 + t.jx - P.x) * c, y: P.y + (vp.h / 2 + t.jy - P.y) * c };
  sc += (0.55 - sc) * c; rot += (t.jr - rot) * c;
  const e = eo(sm(0.72, 1, v));
  P = { x: P.x + ((t.x / 100) * vp.w - P.x) * e, y: P.y + ((t.y / 100) * vp.h - P.y) * e };
  sc += (0.7 + t.z * 0.35 - sc) * e; rot += (t.rot - rot) * e;
  const fin = 0.55 + 0.4 * Math.min(1, t.z / 1.3);
  return { P, sc, rot, op: op0 * (1 - (1 - fin) * e), live: sm(0.85, 1, v) };
}

function useViewport() {
  const [v, setV] = useState({ w: 1280, h: 800 });
  useEffect(() => { const f = () => setV({ w: window.innerWidth, h: window.innerHeight }); f(); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  return v;
}

function Tile({ t, i, intro, p, mx, my, vp, onOpen }) {
  const reduce = useReducedMotion();
  const st = useTransform(intro, (v) => place(t, i, TILES.length, v, vp));
  const x = useTransform([st, mx], ([s, m]) => s.P.x - t.w / 2 + m * t.z * 36 * s.live);
  const y = useTransform([st, my, p], ([s, m, pp]) => s.P.y - t.w / t.ar / 2 + m * t.z * 36 * s.live - pp * t.z * vp.h * 0.9 * s.live);
  const scale = useTransform(st, (s) => s.sc);
  const rotate = useTransform(st, (s) => s.rot);
  const opacity = useTransform([st, p], ([s, pp]) => s.op * Math.min(1, (1 - pp) / 0.3));
  const pointerEvents = useTransform(intro, (v) => (v > 0.95 ? 'auto' : 'none'));
  return (
    <motion.div style={{ x, y, scale, rotate, opacity, pointerEvents, left: 0, top: 0, width: t.w, zIndex: 10 + i }} className="absolute">
      <motion.button type="button" onClick={() => onOpen(INFO[t.src])} aria-label={`${INFO[t.src].cat}: ${INFO[t.src].alt}. Open details`} className="block w-full group"
        animate={reduce ? undefined : { y: [0, -6 * t.z, 0] }} transition={{ duration: t.t, repeat: Infinity, ease: 'easeInOut', delay: i * 0.1 }}>
        <img src={`/img/${t.src}.jpg`} alt="" loading="eager" style={{ aspectRatio: t.ar, objectPosition: `${t.ox}% ${t.oy}%` }}
          className="w-full object-cover border border-gold/30 shadow-xl shadow-black grayscale-[.1] group-hover:grayscale-0 group-hover:border-gold transition-[filter,border-color] duration-500" />
      </motion.button>
    </motion.div>
  );
}

export default function Landing() {
  const hero = useRef(null);
  const { scrollYProgress: p } = useScroll({ target: hero, offset: ['start start', 'end end'] });
  const reduce = useReducedMotion();
  const intro = useMotionValue(reduce ? 1 : 0);
  useEffect(() => { if (reduce) return; const c = animate(intro, 1, { duration: 6.5, ease: 'linear', delay: 0.3 }); return () => c.stop(); }, [intro, reduce]);
  const vp = useViewport();
  const mx = useSpring(useMotionValue(0), { stiffness: 40, damping: 20 });
  const my = useSpring(useMotionValue(0), { stiffness: 40, damping: 20 });
  useEffect(() => {
    const f = (e) => { mx.set(e.clientX / window.innerWidth - 0.5); my.set(e.clientY / window.innerHeight - 0.5); };
    window.addEventListener('pointermove', f, { passive: true });
    return () => window.removeEventListener('pointermove', f);
  }, [mx, my]);

  const wordO = useTransform(intro, (v) => sm(0.04, 0.12, v) * (1 - sm(0.66, 0.78, v)));
  const wordTop = useTransform(intro, (v) => (1 - sm(0.04, 0.14, v)) * -40);
  const wordBot = useTransform(intro, (v) => (1 - sm(0.04, 0.14, v)) * 40);
  const textO = useTransform([intro, p], ([v, pp]) => sm(0.8, 0.95, v) * (1 - sm(0.1, 0.4, pp)));
  const textPE = useTransform([intro, p], ([v, pp]) => (v > 0.9 && pp < 0.35 ? 'auto' : 'none'));
  const [alt, setAlt] = useState(false);
  const [open, setOpen] = useState(null);
  useEffect(() => { const t = setInterval(() => setAlt((a) => !a), 3600); return () => clearInterval(t); }, []);

  return (
    <>
      <AnimatePresence>{open && <PlateDialog p={open} onClose={() => setOpen(null)} />}</AnimatePresence>
      <section id="top" ref={hero} className="relative h-[220vh]">
        <div className="sticky top-0 h-screen overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-ink/30 via-transparent to-ink/60" />
          <div className="beam" aria-hidden />

          <motion.h1 aria-label="HUMAN NATURE" className="absolute inset-0 z-[5] pointer-events-none h-display text-[clamp(3.5rem,11vw,8rem)] text-center" style={{ opacity: wordO }}>
            <motion.span aria-hidden className="absolute inset-x-0 top-[11%]" style={{ y: wordTop }}>HUMAN</motion.span>
            <motion.span aria-hidden className="absolute inset-x-0 bottom-[7%] text-gold" style={{ y: wordBot }}>NATURE</motion.span>
          </motion.h1>

          {TILES.map((t, i) => <Tile key={i} t={t} i={i} intro={intro} p={p} mx={mx} my={my} vp={vp} onOpen={setOpen} />)}

          <motion.div style={{ opacity: textO, pointerEvents: textPE }} className="absolute inset-0 z-50 grid place-items-center text-center px-5 pt-16">
            <div className="max-w-3xl bg-[radial-gradient(ellipse_at_center,rgba(8,8,8,.84),transparent_76%)] [text-shadow:0_2px_14px_#000] px-6 py-10">
              <p className="eyebrow mb-4">Sustainability · Assessment · Prediction</p>
              <p className="h-display text-[clamp(3.2rem,9vw,6.5rem)]">HUMAN <span className="text-gold">NATURE</span></p>
              <p className="font-serif italic text-2xl sm:text-3xl tracking-wide mt-5 text-silver">EVERY HUMAN ACTION LEAVES A MARK.</p>
              <p className="mt-4 max-w-xl mx-auto text-silver/90 leading-relaxed">Understand your environmental footprint. Discover your impact. Predict a more sustainable future.</p>
              <div className="mt-8 flex flex-wrap gap-4 justify-center">
                <button className="btn btn-gold" onClick={() => go('/assess')}>Explore your impact <ArrowRight size={16} /></button>
                <button className="btn btn-line" onClick={() => document.getElementById('science')?.scrollIntoView({ behavior: 'smooth' })}>Discover the science</button>
              </div>
            </div>
          </motion.div>

          <motion.div style={{ opacity: textO }} className="absolute right-6 bottom-8 z-50 hidden lg:block panel bg-ink/80 backdrop-blur-sm p-5 text-center pointer-events-none">
            <ScoreRing value={alt ? 68 : 42} size={130} stroke={7} label={alt ? 'With 3 changes' : 'Today'} />
            <p className="mt-3 text-[0.65rem] text-silver/80 max-w-[150px] leading-snug">Illustrative preview. Your score comes from your answers.</p>
          </motion.div>

          <motion.p style={{ opacity: textO }} className="absolute left-1/2 -translate-x-1/2 bottom-5 z-50 text-[0.65rem] tracking-[0.3em] uppercase text-silver pointer-events-none">Scroll · click an image to explore</motion.p>
        </div>
      </section>

      <ChapterDots chapters={CHAPTERS} />
      <section id="gap" className="relative z-10 max-w-5xl mx-auto px-5 sm:px-8 py-28">
        <Reveal><p className="eyebrow mb-4">The gap</p><DrawLine className="w-24 mb-6" /></Reveal>
        <Reveal delay={0.1}><p className="font-serif text-3xl sm:text-5xl leading-tight">Most tools measure the footprint you already have. <em className="text-gold">HUMAN NATURE</em> shows the one you could have: what changes, by how much, and how fast.</p></Reveal>
      </section>

      <Cloud />

      <section id="lenses" className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 pb-28">
        <Reveal><p className="eyebrow mb-4">Five categories</p><h2 className="h-display text-5xl sm:text-6xl mb-10">One score. Five lenses.</h2></Reveal>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-px bg-gold/20 border border-gold/20">
          {CATS.map(([Icon, t, d], i) => (
            <Reveal key={t} delay={i * 0.07} className="bg-ink p-6 hover:bg-char transition-colors">
              <Icon className="text-emerald mb-6" size={26} />
              <h3 className="h-display text-3xl">{t}</h3>
              <p className="text-sm text-silver mt-2 leading-relaxed">{d}</p>
              <p className="mt-5 text-gold text-xs tracking-widest">WEIGHT {Math.round(WEIGHTS[t.toLowerCase()] * 100)}%</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section id="whatif" className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 pb-28 grid md:grid-cols-2 gap-10 items-center">
        <Reveal className="relative aspect-[4/5] max-h-[560px] overflow-hidden">
          <img src="/img/mj.jpg" alt="Black and white photograph of a performer at a microphone with the words: tell 'em that it's human nature" loading="lazy" className="w-full h-full object-cover grayscale contrast-125" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent" />
        </Reveal>
        <Reveal delay={0.15}>
          <p className="eyebrow mb-4">The signature feature</p>
          <h2 className="h-display text-5xl sm:text-7xl">Habits feel natural.<br /><span className="text-gold">They are also changeable.</span></h2>
          <p className="mt-6 text-silver leading-relaxed max-w-lg">Drag a slider and watch your score, carbon, electricity, water and waste recalculate in real time. Combine changes, compare scenarios, then project 30 days to a year ahead, with the assumptions shown.</p>
          <button className="btn btn-line mt-8" onClick={() => go('/simulate')}>Open the what-if simulator <ArrowRight size={16} /></button>
        </Reveal>
      </section>

      <section className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 pb-28">
        <Reveal><p className="eyebrow mb-4">How it works</p></Reveal>
        <div className="grid md:grid-cols-4 gap-8">
          {[['01', 'Assess', 'Five short steps, editable any time.'], ['02', 'Understand', 'A transparent score with every factor shown.'], ['03', 'Simulate', 'Change habits, see the effect instantly.'], ['04', 'Project', 'Compare continuing vs. adopting recommendations.']].map(([n, t, d], i) => (
            <Reveal key={n} delay={i * 0.08}><div className="h-display text-7xl text-gold/80">{n}</div><h3 className="h-display text-3xl mt-2">{t}</h3><p className="text-silver text-sm mt-2">{d}</p></Reveal>
          ))}
        </div>
      </section>

      <section id="science" className="relative z-10 border-t border-gold/20 bg-char/80">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 py-28">
          <Reveal><p className="eyebrow mb-4">The science</p><h2 className="h-display text-5xl sm:text-7xl mb-8">No invented numbers.</h2></Reveal>
          <div className="grid md:grid-cols-2 gap-10 text-silver leading-relaxed">
            <Reveal><p>Carbon, electricity, water and waste are kept as <strong className="text-white">separate measurements</strong>. Only electricity, travel and diet are converted to CO2e, using published averages:</p>
              <ul className="mt-4 space-y-3 text-sm">
                <li><span className="text-gold">Grid:</span> {FACTORS.grid.v} kg CO2e/kWh. {FACTORS.grid.src}</li>
                <li><span className="text-gold">Travel:</span> {FACTORS.km.src}</li>
                <li><span className="text-gold">Diet:</span> {FACTORS.diet.src}</li>
              </ul></Reveal>
            <Reveal delay={0.1}><p>Each answer is marked <span className="text-emerald">measured</span> (a number you typed) or <span className="text-silver">estimated</span> (derived from a choice). Factors are normalised to 0-100 between documented best and worst bounds, then combined with fixed category weights.</p>
              <p className="mt-4 text-sm">Projections are scenarios, not forecasts: they assume habits ramp in over 90 days and carry a stated ±15% uncertainty on the change. Real results vary by region and household.</p></Reveal>
          </div>
          <Reveal><button className="btn btn-gold mt-12" onClick={() => go('/assess')}>Start your assessment <ArrowRight size={16} /></button></Reveal>
        </div>
      </section>
    </>
  );
}
