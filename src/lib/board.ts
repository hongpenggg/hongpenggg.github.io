import { useEffect, useRef, useState, type RefObject } from 'react';
import type { BoardTheme, Pinboard } from '../board/Pinboard';
import { HERO_SHAFT, type Project } from '../content/projects';
import type { Theme } from './theme';

interface BoardRefs {
  canvas: RefObject<HTMLCanvasElement | null>;
  hero: RefObject<HTMLDivElement | null>;
  stage: RefObject<HTMLDivElement | null>;
}

function boardTheme(theme: Theme): BoardTheme {
  const style = getComputedStyle(document.documentElement);
  return {
    ground: style.getPropertyValue('--ground').trim(),
    cap: style.getPropertyValue('--cap').trim(),
    dark: theme === 'dark',
  };
}

export type BoardStatus = 'starting' | 'on' | 'off';

export function useBoard(refs: BoardRefs, theme: Theme, reducedMotion: boolean, active: Project) {
  const board = useRef<Pinboard | null>(null);
  const latest = useRef({ theme, reducedMotion, active });
  const [status, setStatus] = useState<BoardStatus>('starting');

  useEffect(() => {
    latest.current = { theme, reducedMotion, active };
  });

  useEffect(() => {
    let cancelled = false;
    let timer = 0;
    const root = document.documentElement;
    const off = () => {
      delete root.dataset.board;
      if (!cancelled) setStatus('off');
    };

    const start = async () => {
      const [{ createPinboard }] = await Promise.all([
        import('../board/Pinboard'),
        // The board draws the name with this font, so it has to be there first.
        document.fonts?.load('800 100px "Mona Sans Variable"'),
      ]);
      const { canvas, hero, stage } = refs;
      if (cancelled || !canvas.current || !hero.current || !stage.current) return;
      const now = latest.current;
      board.current = createPinboard({
        canvas: canvas.current,
        hero: hero.current,
        stage: stage.current,
        text: 'Hongpeng',
        heroShaft: HERO_SHAFT,
        theme: boardTheme(now.theme),
        reducedMotion: now.reducedMotion,
        onReady: () => {
          root.dataset.board = 'on';
          setStatus('on');
        },
        onLost: off,
      });
      if (board.current) board.current.setEmblem(now.active.id, now.active.shaft);
      else off();
    };

    const frame = requestAnimationFrame(() => {
      // A failed chunk or context leaves the plain page, which is complete without the board.
      timer = window.setTimeout(() => void start().catch(off), 0);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      board.current?.destroy();
      board.current = null;
      off();
    };
  }, [refs]);

  useEffect(() => {
    board.current?.setEmblem(active.id, active.shaft);
  }, [active]);

  useEffect(() => {
    board.current?.setTheme(boardTheme(theme));
  }, [theme]);

  useEffect(() => {
    board.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  return status;
}
