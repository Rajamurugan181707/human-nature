import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { Info } from 'lucide-react';

export const go = (path) => { window.location.hash = path; window.scrollTo(0, 0); };

// ----- animated number -----
export function useCount(v, d = 900) {
  const reduce = useReducedMotion();
  const [x, setX] = useState(v);
  const cur = useRef(v);
  useEffect(() => {
    if (reduce) { cur.current = v; setX(v); return; }
    const s = cur.current, t0 = performance.now();
    let raf;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / d), e = 1 - (1 - p) ** 3;
      cur.current = s + (v - s) * e; setX(cur.current);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [v, d, reduce]);
  return x;
}
export const Num = ({ v, dp = 0, d }) => <>{useCount(v, d).toLocaleString(undefined, { minimumFractionDigits: dp, maximumFractionDigits: dp })}</>;

// ----- logo: the recycle-leaf mark on a white disc with a gold ring -----
export function Logo({ size = 40, word = true }) {
  return (
    <span className="flex items-center gap-3">
      <span className="rounded-full bg-ink ring-2 ring-gold overflow-hidden shrink-0" style={{ width: size, height: size }}>
        <img src="/img/mj.jpg" alt="" className="w-full h-full object-cover object-[50%_28%] origin-[58%_35%] scale-[2.2] grayscale contrast-110" />
      </span>
      {word && <span className="h-display text-2xl tracking-[0.14em]">HUMAN <span className="text-gold">NATURE</span></span>}
    </span>
  );
}

// ----- the lyrics card floats behind every page -----
export function FloatingLyrics() {
  const reduce = useReducedMotion();
  const drift = (y, x, r, t) => (reduce ? {} : { animate: { y: [0, y, 0], x: [0, x, 0], rotate: [r, r + 4, r] }, transition: { duration: t, repeat: Infinity, ease: 'easeInOut' } });
  const img = 'select-none pointer-events-none [filter:sepia(1)_saturate(1.4)_brightness(.8)]';
  return (
    <div aria-hidden className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
      <motion.img src="/img/lyrics.jpg" alt="" className={`${img} absolute right-[-6%] top-[12%] w-[min(46vw,420px)] opacity-[.13] rounded-3xl`} initial={{ rotate: 6 }} {...drift(-50, 24, 6, 26)} />
      <motion.img src="/img/lyrics.jpg" alt="" className={`${img} absolute left-[-8%] bottom-[6%] w-[min(34vw,300px)] opacity-[.08] rounded-3xl blur-[1px] hidden md:block`} initial={{ rotate: -9 }} {...drift(40, -20, -9, 32)} />
    </div>
  );
}

// ----- Vanta.js WebGL gold waves + CSS glitter, behind everything -----
const GLITTER = Array.from({ length: 160 }, (_, i) => {
  const r = (n) => { const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); };
  return { x: r(1) * 100, y: r(2) * 100, s: 1 + r(3) * 2.5, d: 2 + r(4) * 4, delay: r(5) * 6 };
});
export function GoldBackground({ intense = false }) { // intense: more, bigger sparkles on the inner pages
  const el = useRef(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return;
    let fx, dead = false;
    Promise.all([import('three'), import('vanta/dist/vanta.waves.min.js')]).then(([THREE, mod]) => {
      if (dead || !el.current) return;
      const WAVES = mod.default || window.VANTA?.WAVES;
      fx = WAVES({ el: el.current, THREE, mouseControls: false, touchControls: false, gyroControls: false, color: 0x3a2a05, shininess: 60, waveHeight: 18, waveSpeed: 0.55, zoom: 0.85, minHeight: 200, minWidth: 200 });
    }).catch(() => {}); // fallback: plain black + glitter
    return () => { dead = true; fx?.destroy(); };
  }, [reduce]);
  return (
    <div aria-hidden className="fixed inset-0 z-0 pointer-events-none bg-ink">
      <div ref={el} className={`absolute inset-0 transition-opacity duration-700 ${intense ? 'opacity-60' : 'opacity-45'}`} />
      {!reduce && GLITTER.slice(0, intense ? 160 : 46).map((g, i) => (
        <span key={i} className={`glitter ${intense && g.s > 2.4 ? 'glitter-lg' : ''}`} style={{ left: `${g.x}%`, top: `${g.y}%`, width: intense ? g.s * 1.5 : g.s, height: intense ? g.s * 1.5 : g.s, animationDuration: `${g.d}s`, animationDelay: `${g.delay}s` }} />
      ))}
    </div>
  );
}

// ----- Getty-style floating field: every photo (and the lyrics card) drifts behind all pages,
// moving with scroll depth and the pointer. Far layers are fainter and blurrier. -----
const FIELD = [
  { src: 'lyrics', x: '58%', y: '8%', w: 'min(46vw,400px)', o: 0.4, blur: 0, d: 22, sp: -1100, r: 5, t: 26, round: true },
  { src: 'lyrics', x: '-6%', y: '62%', w: 'min(30vw,260px)', o: 0.16, blur: 2, d: 8, sp: -500, r: -9, t: 34, round: true },
  { src: 'canopy', x: '4%', y: '14%', w: 'min(22vw,190px)', o: 0.28, blur: 0, d: 16, sp: -800, r: -4, t: 22 },
  { src: 'wind', x: '78%', y: '58%', w: 'min(20vw,170px)', o: 0.26, blur: 0, d: 14, sp: -1300, r: 4, t: 28 },
  { src: 'sapling', x: '30%', y: '70%', w: 'min(18vw,150px)', o: 0.22, blur: 1, d: 12, sp: -700, r: 3, t: 24 },
  { src: 'hills', x: '88%', y: '30%', w: 'min(16vw,140px)', o: 0.18, blur: 2, d: 6, sp: -400, r: -3, t: 30 },
  { src: 'tree', x: '44%', y: '40%', w: 'min(14vw,120px)', o: 0.14, blur: 3, d: 4, sp: -300, r: 2, t: 32 },
];
function FieldItem({ it, scroll, mx, my }) {
  const reduce = useReducedMotion();
  const sy = useTransform(scroll, [0, 1], [0, it.sp]);
  const y = useTransform([sy, my], ([a, b]) => a + b * it.d);
  const x = useTransform(mx, (v) => v * it.d);
  return (
    <motion.div style={{ x, y, left: it.x, top: it.y, width: it.w }} className="absolute">
      <motion.img src={`/img/${it.src}.jpg`} alt="" initial={{ rotate: it.r }} animate={reduce ? undefined : { y: [0, -26, 0], rotate: [it.r, it.r + 3, it.r] }} transition={{ duration: it.t, repeat: Infinity, ease: 'easeInOut' }}
        style={{ opacity: it.o, filter: `${it.src === 'lyrics' ? 'sepia(1) saturate(2.2) hue-rotate(-12deg) brightness(.95) ' : ''}blur(${it.blur}px)` }} className={`w-full select-none ${it.round ? 'rounded-3xl' : 'aspect-[3/4] object-cover border border-gold/30'}`} />
    </motion.div>
  );
}
export function FloatingField() {
  const { scrollYProgress } = useScroll();
  const mx = useSpring(useMotionValue(0), { stiffness: 40, damping: 20 });
  const my = useSpring(useMotionValue(0), { stiffness: 40, damping: 20 });
  useEffect(() => {
    const f = (e) => { mx.set(e.clientX / innerWidth - 0.5); my.set(e.clientY / innerHeight - 0.5); };
    window.addEventListener('pointermove', f, { passive: true });
    return () => window.removeEventListener('pointermove', f);
  }, [mx, my]);
  return (
    <div aria-hidden className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
      {FIELD.map((it, i) => <FieldItem key={i} it={it} scroll={scrollYProgress} mx={mx} my={my} />)}
      <div className="absolute inset-0 bg-gradient-to-b from-ink/30 via-transparent to-ink/50" />
    </div>
  );
}

// ----- layout bits -----
export const Page = ({ children, wide }) => (
  <motion.main initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    className={`relative z-10 mx-auto px-5 sm:px-8 pt-28 pb-24 ${wide ? 'max-w-7xl' : 'max-w-5xl'}`}>{children}</motion.main>
);
export const Head = ({ eyebrow, title, sub }) => (
  <header className="mb-10">
    <p className="eyebrow mb-3">{eyebrow}</p>
    <h1 className="h-display text-5xl sm:text-7xl">{title}</h1>
    <DrawLine className="mt-5 w-24" delay={0.3} />
    {sub && <p className="font-serif italic text-xl sm:text-2xl text-silver mt-4 max-w-2xl">{sub}</p>}
  </header>
);
export const Card = ({ className = '', children }) => <section className={`panel p-5 sm:p-6 ${className}`}>{children}</section>;
export const Reveal = ({ children, delay = 0, className }) => (
  <motion.div className={className} initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}>{children}</motion.div>
);

export function Tip({ text }) {
  return (
    <span className="group inline-flex align-middle ml-1.5">
      <button type="button" aria-label={text} className="text-silver/80 hover:text-gold p-1 -m-1"><Info size={14} /></button>
      <span role="tooltip" className="pointer-events-none absolute z-30 left-0 top-full mt-1 w-64 max-w-full p-2.5 text-xs leading-snug bg-black border border-gold/40 text-silver opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity">{text}</span>
    </span>
  );
}

export function NeedAssessment() {
  return (
    <Page>
      <Head eyebrow="No data yet" title="Start with your assessment" sub="This page is built from your own answers. It takes about three minutes." />
      <button className="btn btn-gold" onClick={() => go('/assess')}>Begin assessment</button>
    </Page>
  );
}

// ----- score ring -----
export function ScoreRing({ value, size = 220, label = 'Sustainability score', stroke = 10 }) {
  const reduce = useReducedMotion();
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const color = value >= 70 ? '#00C781' : value >= 45 ? '#D4AF37' : '#C0C0C0';
  return (
    <div className="relative" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${Math.round(value)} out of 100`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(192 192 192 / .15)" strokeWidth={stroke} />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeDasharray={c}
          initial={{ strokeDashoffset: reduce ? c * (1 - value / 100) : c }} animate={{ strokeDashoffset: c * (1 - value / 100) }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="h-display text-7xl leading-none"><Num v={value} dp={0} /></div>
          <div className="text-[0.65rem] tracking-[0.25em] uppercase text-silver mt-1">{label}</div>
        </div>
      </div>
    </div>
  );
}

export const Basis = ({ kind }) => (
  <span className={`text-[0.6rem] tracking-widest uppercase px-1.5 py-0.5 border ${kind === 'measured' ? 'border-emerald/60 text-emerald' : 'border-silver/40 text-silver'}`}>{kind}</span>
);

// ----- Getty-style motion pieces -----
const LINE_EASE = [0.455, 0.03, 0.515, 0.955]; // same ease-in-out-sine curve the Getty site uses for line draws

// gold hairline that draws itself in (stroke-dashoffset feel, via scaleX)
export const DrawLine = ({ className = '', delay = 0 }) => (
  <motion.span aria-hidden className={`block h-px bg-gold origin-left ${className}`} initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 0.8, delay, ease: LINE_EASE }} />
);

// thin progress line across the top of the viewport
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  return <motion.div aria-hidden style={{ scaleX: scrollYProgress }} className="fixed top-0 left-0 right-0 h-[2px] bg-gold origin-left z-[55]" />;
}

// full-screen intro, shown once per browser session
export function Loader() {
  const reduce = useReducedMotion();
  const [show, setShow] = useState(() => !sessionStorage.getItem('hn.loaded') && !reduce);
  useEffect(() => { if (!show) return; const t = setTimeout(() => { sessionStorage.setItem('hn.loaded', '1'); setShow(false); }, 2200); return () => clearTimeout(t); }, [show]);
  return (
    <AnimatePresence>
      {show && (
        <motion.div key="loader" role="status" aria-label="Loading" className="fixed inset-0 z-[80] bg-ink grid place-items-center" exit={{ y: '-100%' }} transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}>
          <div className="text-center">
            <motion.div initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8 }} className="flex justify-center"><Logo size={72} word={false} /></motion.div>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="h-display text-5xl tracking-[0.18em] mt-6">HUMAN <span className="text-gold">NATURE</span></motion.p>
            <motion.span className="block h-px bg-gold origin-left mt-5 mx-auto w-48" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.4, delay: 0.4, ease: LINE_EASE }} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Page transition: a jointed silhouette moonwalks right-to-left through a spotlight; the black wipe peels away behind him.
// Legs: planted foot slides flat while the other goes onto its toes; body bobs, back arm counter-swings (CSS keyframes in index.css).
// The exact figure from the supplied photo, cut into three rigid parts: body+thigh, far leg (swings from the hip), front shin+shoe (swings from the knee).
// One shared render loop draws a 2x supersampled offscreen canvas; every view copies it. All motion is damped like Lenis smooths scroll.
const MOON = { w: 262, h: 510, hip: [100, 262], knee: [159.5, 316], S: 2, cycle: 1.4 };
const damp = (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt)); // same easing Lenis uses for its lerp
const moon = { off: null, imgs: null, st: { af: 0, ab: 0, lf: 0, lb: 0, bob: 0, lean: 0 }, t0: 0, last: 0, subs: new Set(), raf: 0 };
function moonInit() {
  if (moon.off) return;
  moon.off = document.createElement('canvas'); moon.off.width = MOON.w * MOON.S; moon.off.height = MOON.h * MOON.S;
  moon.imgs = ['main', 'back', 'shin'].map((n) => { const i = new Image(); i.src = `/img/moon-${n}.png`; return i; });
}
function moonFrame(now) {
  const { w, h, hip, knee, S, cycle } = MOON, [m, b, s] = moon.imgs, st = moon.st;
  const dt = Math.min(0.05, (now - (moon.last || now)) / 1000); moon.last = now;
  const u = (((now - moon.t0) / 1000) / cycle) * Math.PI * 2, rad = Math.PI / 180;
  // facing right while gliding left (moonwalk): the planted shin slides flat and forward while sin(u)>0, then lifts and returns. far leg runs half a cycle behind.
  // organic gait: long flat slide (60%), quicker lift-and-return (40%), eased ends; slow low-frequency drift keeps steps from repeating exactly
  const ss = (x) => x * x * (3 - 2 * x);
  const leg = (q) => { q = ((q % 1) + 1) % 1; if (q < 0.6) { const k = q / 0.6; return { e: -1 + 2 * (0.65 * k + 0.35 * ss(k)), lift: 0 }; } const r = (q - 0.6) / 0.4; return { e: 1 - 2 * ss(r), lift: Math.sin(Math.PI * r) ** 1.4 }; };
  const ph = u / (Math.PI * 2), F = leg(ph), B = leg(ph + 0.5);
  const drift = Math.sin(u * 0.37 + 1.3) * 0.6 + Math.sin(u * 0.21 + 0.4) * 0.4;
  const T = { af: -9 * rad * F.e, lf: 9 * F.lift, ab: -7 * rad * B.e, lb: 8 * B.lift, bob: -2 * (1 - Math.cos(2 * u)) / 2 + 0.8 * drift, lean: (0.7 * Math.sin(u) + 0.9 * drift) * rad };
  for (const k in T) st[k] = damp(st[k], T[k], 12, dt);
  if (![m, b, s].every((i) => i.complete && i.naturalWidth)) return;
  const X = moon.off.getContext('2d');
  X.setTransform(S, 0, 0, S, 0, 0); X.clearRect(0, 0, w, h); X.imageSmoothingEnabled = true; X.imageSmoothingQuality = 'high';
  X.save(); X.translate(w / 2, h - 12); X.rotate(st.lean); X.translate(-w / 2, -(h - 12) + st.bob);
  X.save(); X.translate(0, -st.lb); X.translate(hip[0], hip[1]); X.rotate(st.ab); X.translate(-hip[0], -hip[1]); X.drawImage(b, 0, 0); X.restore();
  X.save(); X.translate(0, -st.lf); X.translate(knee[0], knee[1]); X.rotate(st.af); X.translate(-knee[0], -knee[1]); X.drawImage(s, 0, 0); X.restore();
  X.drawImage(m, 0, 0); X.restore();
}
function moonLoop(now) { moonFrame(now); moon.subs.forEach((f) => f()); moon.raf = requestAnimationFrame(moonLoop); }

function MoonCutout({ className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    moonInit();
    const ctx = ref.current.getContext('2d');
    const copy = () => { ctx.clearRect(0, 0, ref.current.width, ref.current.height); ctx.drawImage(moon.off, 0, 0); };
    moon.subs.add(copy);
    if (!moon.raf) { moon.t0 = performance.now(); moon.last = 0; moon.raf = requestAnimationFrame(moonLoop); }
    return () => { moon.subs.delete(copy); if (!moon.subs.size) { cancelAnimationFrame(moon.raf); moon.raf = 0; } };
  }, []);
  return <canvas ref={ref} width={MOON.w * MOON.S} height={MOON.h * MOON.S} className={`w-full h-full ${className}`} />;
}

function Stage({ t }) {
  const roll = useTransform(t, (v) => 2.2 * Math.cos(v * Math.PI * 1.2) + Math.sin(v * Math.PI * 5) * 0.5); // gentle camera roll
  const sway = useTransform(t, (v) => Math.sin(v * Math.PI * 3.1) * 6);
  const depth = useTransform(t, [0, 1], [0.96, 1.04]);
  return (
    <div className="absolute inset-0">
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse 60% 42% at 50% 64%, rgba(225,232,238,.8), transparent 72%)' }} />
      <div className="absolute top-0 left-[27%] w-[46%] h-[80%] " style={{ clipPath: 'polygon(42% 0, 58% 0, 100% 100%, 0 100%)', background: 'linear-gradient(to bottom, rgba(255,255,255,.75), rgba(255,255,255,.06))' }} />
      {[0, 1].map((k) => (
        <motion.div key={k} className="absolute rounded-full bg-white/25 blur-2xl" style={{ width: '55%', height: '22%', left: `${10 + k * 12}%`, top: `${52 + k * 8}%` }}
          animate={{ x: [0, 40 - k * 30, 0], opacity: [0.5, 0.9, 0.5] }} transition={{ duration: 5 + k * 1.5, repeat: Infinity, ease: 'easeInOut' }} />
      ))}
      <div className="absolute left-[8%] right-[8%] bottom-[14%] h-[9%]" style={{ background: 'radial-gradient(ellipse, rgba(255,255,255,.4), transparent 70%)' }} />
      <div className="absolute left-1/2 bottom-[17%] h-[62%] aspect-[262/510] [transform:translateX(-50%)]"><motion.div className="w-full h-full" style={{ rotate: roll, y: sway, scale: depth, transformOrigin: '50% 100%' }}><MoonCutout /></motion.div></div>
      <div className="absolute left-1/2 -translate-x-1/2 top-[80%] h-[62%] aspect-[262/510] opacity-25 blur-[1.5px] [transform:translateX(-50%)_scaleY(-1)] [mask-image:linear-gradient(to_top,black,transparent_65%)]"><MoonCutout /></div>
    </div>
  );
}

export function Curtain() {
  const reduce = useReducedMotion();
  const t = useMotionValue(0);
  const [done, setDone] = useState(false);
  const w = window.innerWidth, h = window.innerHeight, pw = Math.min(h * 0.62, 520);
  const left = useTransform(t, (v) => w - v * (w + pw));
  const clip = useTransform(left, (l) => `inset(0px ${Math.max(0, w - (l + pw * 0.8))}px 0px 0px)`);
  useEffect(() => {
    if (reduce) return;
    window.__lenis?.stop();
    const c = animate(t, 1, { duration: 3.8, ease: [0.37, 0, 0.63, 1], onComplete: () => { window.__lenis?.start(); setDone(true); } });
    return () => { c.stop(); window.__lenis?.start(); };
  }, [t, reduce]);
  if (reduce || done) return null;
  return (
    <motion.div aria-hidden className="fixed inset-0 z-[60] bg-ink pointer-events-none" style={{ clipPath: clip }}>
      <motion.div className="absolute top-0 left-0 h-full [mask-image:linear-gradient(to_right,transparent,black_18%,black_82%,transparent)]" style={{ x: left, width: pw, willChange: 'transform' }}><Stage t={t} /></motion.div>
    </motion.div>
  );
}

// right-edge chapter dots: the active one stretches (Getty navDots)
export function ChapterDots({ chapters }) {
  const [active, setActive] = useState(0);
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(chapters.findIndex(([id]) => id === e.target.id))), { rootMargin: '-45% 0px -45% 0px' });
    chapters.forEach(([id]) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [chapters]);
  return (
    <ul aria-label="Page chapters" className="hidden md:flex fixed right-5 top-1/2 -translate-y-1/2 z-40 flex-col items-center gap-3">
      {chapters.map(([id, label], i) => (
        <li key={id}>
          <button aria-label={label} aria-current={i === active} onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })} className="group flex items-center justify-center w-6 h-8">
            <span className={`block w-[3px] h-8 origin-center transition-[transform,background-color] duration-[800ms] ease-in-out ${i === active ? 'bg-gold scale-y-100' : 'bg-silver/50 scale-y-[.2] group-hover:bg-white'}`} />
          </button>
        </li>
      ))}
    </ul>
  );
}

export const fmt = (n, dp = 0) => Number(n).toLocaleString(undefined, { minimumFractionDigits: dp, maximumFractionDigits: dp });
export const sign = (n, dp = 1) => `${n > 0 ? '+' : ''}${fmt(n, dp)}`;
