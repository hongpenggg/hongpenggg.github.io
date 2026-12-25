import { useEffect, useRef, type RefObject } from 'react';
import { PROJECTS, type Project } from '../content/projects';
import { useMediaQuery } from '../lib/media';
import { Picture } from './Picture';
import { ProjectRow } from './ProjectRow';

interface WorkProps {
  stage: RefObject<HTMLDivElement | null>;
  active: Project;
  openId: Project['id'] | null;
  onActivate: (project: Project) => void;
  onOpen: (id: Project['id'] | null) => void;
}

const STACKED = '(max-width: 53.99rem)';

export function Work({ stage, active, openId, onActivate, onOpen }: WorkProps) {
  const list = useRef<HTMLUListElement>(null);
  const stacked = useMediaQuery(STACKED);
  const touch = useMediaQuery('(hover: none)');
  const follow = stacked || touch;

  // On small screens rows pass under the sticky stage. The list is clipped there, because
  // painting a cover over it would also cover the fixed canvas the stage shows.
  // On touch screens the row in the middle of the space below the stage becomes active.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const ul = list.current;
      const sticky = stage.current?.parentElement;
      if (!ul || !sticky) return;
      const top = stacked ? sticky.getBoundingClientRect().bottom : 0;
      const box = ul.getBoundingClientRect();
      const hidden = stacked ? Math.max(0, top - box.top) : 0;
      ul.style.clipPath = hidden ? `inset(${hidden}px -1rem -1rem -1rem)` : '';

      if (!follow) return;
      // Keyboard focus outranks the scroll position.
      if (ul.querySelector(':focus-visible')) return;
      const middle = (top + window.innerHeight) / 2;
      if (box.bottom < top || box.top > window.innerHeight) return;
      let best = 0;
      let distance = Infinity;
      Array.from(ul.children).forEach((row, index) => {
        const rect = row.getBoundingClientRect();
        const d = middle < rect.top ? rect.top - middle : Math.max(0, middle - rect.bottom);
        if (d < distance) {
          distance = d;
          best = index;
        }
      });
      const project = PROJECTS[best];
      if (project) onActivate(project);
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [follow, stacked, stage, onActivate]);

  // On small screens, bring an opened row up so its panel is readable under the stage.
  const showUnderStage = (button: HTMLButtonElement) => {
    const sticky = stage.current?.parentElement;
    if (!sticky) return;
    const gap = button.getBoundingClientRect().top - sticky.offsetHeight;
    if (gap > 1) window.scrollBy({ top: gap, behavior: 'auto' });
  };

  // Closing a panel higher up would move the clicked row, so hold it still while panels animate.
  const toggle = (project: Project, button: HTMLButtonElement) => {
    onActivate(project);
    const before = button.getBoundingClientRect().top;
    const opening = openId !== project.id;
    onOpen(opening ? project.id : null);
    let start = 0;
    const hold = (now: number) => {
      start ||= now;
      const delta = button.getBoundingClientRect().top - before;
      if (Math.abs(delta) >= 1) window.scrollBy({ top: delta, behavior: 'instant' });
      if (now - start < 400) requestAnimationFrame(hold);
      else if (opening && stacked) showUnderStage(button);
    };
    requestAnimationFrame(hold);
  };

  return (
    <section id="work" className="work wrap" aria-labelledby="work-title">
      <h2 id="work-title">Work</h2>
      <div className="work-grid">
        <div className="stage">
          <div className="stage-slot" data-testid="stage-slot" ref={stage}>
            <Picture
              className="stage-shot"
              name={active.id}
              alt=""
              sizes="(min-width: 54rem) 40vw, 92vw"
            />
          </div>
          <p className="stage-caption" aria-hidden="true">
            {active.summary}
          </p>
        </div>
        <ul
          className="work-list"
          ref={list}
          onPointerLeave={(event) => {
            const open = PROJECTS.find((p) => p.id === openId);
            if (event.pointerType === 'mouse' && open) onActivate(open);
          }}
        >
          {PROJECTS.map((project) => (
            <ProjectRow
              key={project.id}
              project={project}
              open={openId === project.id}
              active={active.id === project.id}
              onActivate={() => onActivate(project)}
              onToggle={(button) => toggle(project, button)}
            />
          ))}
        </ul>
      </div>
    </section>
  );
}
