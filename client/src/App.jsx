import { useEffect, useState } from 'react';
import Lenis from 'lenis';
import { motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { AppProvider, useApp } from './lib/state.jsx';
import { Curtain, FloatingField, GoldBackground, Loader, Logo, ScrollProgress, go } from './components/ui.jsx';
import Landing from './pages/Landing.jsx';
import Assess from './pages/Assess.jsx';
import Results from './pages/Results.jsx';
import Simulator from './pages/Simulator.jsx';
import Projection from './pages/Projection.jsx';
import Actions from './pages/Actions.jsx';
import Challenges from './pages/Challenges.jsx';
import Dashboard from './pages/Dashboard.jsx';

const ROUTES = {
  '/': Landing, '/assess': Assess, '/results': Results, '/simulate': Simulator,
  '/future': Projection, '/actions': Actions, '/challenges': Challenges, '/dashboard': Dashboard,
};
const LINKS = [['/assess', 'Assess'], ['/results', 'Score'], ['/simulate', 'What-if'], ['/future', 'Future'], ['/actions', 'Actions'], ['/challenges', 'Challenges'], ['/dashboard', 'Dashboard']];

const useRoute = () => {
  const read = () => window.location.hash.replace(/^#/, '') || '/';
  const [r, setR] = useState(read);
  useEffect(() => { const f = () => setR(read()); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  return ROUTES[r] ? r : '/';
};

function Nav({ route }) {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  useEffect(() => { const f = () => setSolid(window.scrollY > 24); f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f); }, []);
  useEffect(() => setOpen(false), [route]);
  return (
    <header className={`fixed top-0 inset-x-0 z-50 transition-colors duration-300 ${solid || open ? 'bg-ink/90 backdrop-blur border-b border-gold/20' : ''}`}>
      <nav aria-label="Main" className="max-w-7xl mx-auto px-5 sm:px-8 h-[72px] flex items-center justify-between">
        <a href="#/" aria-label="HUMAN NATURE home"><Logo /></a>
        <ul className="hidden lg:flex items-center gap-8">
          {LINKS.map(([p, l]) => (
            <li key={p}><a href={`#${p}`} aria-current={route === p ? 'page' : undefined}
              className={`relative py-2 text-xs tracking-[0.2em] uppercase transition-colors ${route === p ? 'text-gold' : 'text-silver hover:text-white'}`}>{l}
              {route === p && <motion.span layoutId="nav-underline" className="absolute left-0 right-0 -bottom-0.5 h-px bg-gold" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}</a></li>
          ))}
        </ul>
        <button className="lg:hidden p-2" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
      </nav>
      {open && (
        <ul className="lg:hidden px-5 pb-6 grid gap-1">
          {LINKS.map(([p, l]) => <li key={p}><a href={`#${p}`} className={`block py-3 text-sm tracking-[0.2em] uppercase border-b border-white/5 ${route === p ? 'text-gold' : 'text-silver'}`}>{l}</a></li>)}
        </ul>
      )}
    </header>
  );
}

function Shell() {
  const route = useRoute();
  const { apiOk } = useApp();
  const [shown, setShown] = useState(route); // the page swaps only once the curtain covers it
  const Page = ROUTES[shown];

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis({ lerp: 0.09 });
    window.__lenis = lenis;
    let raf;
    const loop = (t) => { lenis.raf(t); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); lenis.destroy(); window.__lenis = null; };
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [shown]);

  return (
    <div className="relative min-h-screen bg-ink">
      <Loader />
      <ScrollProgress />
      <GoldBackground intense={shown !== '/'} />
      <FloatingField />
      <Nav route={route} />
      {!apiOk && (
        <p role="status" className="fixed top-[72px] inset-x-0 z-40 text-center text-xs py-2 bg-gold text-ink">
          Server offline: your answers still work and are saved in this browser, but history and challenges need the API (run <code>npm start</code> in /server).
        </p>
      )}
      <Curtain route={route} onCovered={setShown} />
      <Page key={shown} />
      <footer className="relative z-10 border-t border-gold/20 mt-10 py-10 px-5 text-center text-xs text-silver/70">
        <button onClick={() => go('/')} className="mb-3 inline-block"><Logo size={28} /></button>
        <p>Every human action leaves a mark. Estimates use rounded published averages and are not guarantees.</p>
      </footer>
    </div>
  );
}

export default function App() { return <AppProvider><Shell /></AppProvider>; }
