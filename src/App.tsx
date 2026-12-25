import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { About } from './components/About';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Work } from './components/Work';
import { PROJECTS, type Project } from './content/projects';
import { useBoard } from './lib/board';
import { useMediaQuery } from './lib/media';
import { useTheme } from './lib/theme';

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const hero = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const refs = useMemo(() => ({ canvas, hero, stage }), []);

  const [theme, toggleTheme] = useTheme();
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [active, setActive] = useState<Project>(PROJECTS[0]!);
  const [openId, setOpenId] = useState<Project['id'] | null>(null);
  const activate = useCallback((project: Project) => setActive(project), []);

  const board = useBoard(refs, theme, reducedMotion, active);

  // The browser looks for the hash target before React has rendered it.
  useEffect(() => {
    const target = document.getElementById(window.location.hash.slice(1));
    target?.scrollIntoView({ behavior: 'instant' });
  }, []);

  return (
    <>
      <a className="skip-link" href="#work">
        Skip to content
      </a>
      <canvas className="board" data-testid="board" ref={canvas} aria-hidden="true" />
      <div className="page">
        <Hero slot={hero}>
          <Header theme={theme} onToggle={toggleTheme} />
        </Hero>
        <main>
          <Work
            stage={stage}
            fallback={board === 'off'}
            active={active}
            openId={openId}
            onActivate={activate}
            onOpen={setOpenId}
          />
          <About />
          <Contact />
        </main>
        <Footer />
      </div>
    </>
  );
}
