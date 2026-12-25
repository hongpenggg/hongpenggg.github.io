import { useState } from 'react';
import type { Project } from '../content/projects';
import { Picture } from './Picture';

interface ProjectRowProps {
  project: Project;
  open: boolean;
  active: boolean;
  onActivate: () => void;
  onToggle: (button: HTMLButtonElement) => void;
}

export function ProjectRow({ project, open, active, onActivate, onToggle }: ProjectRowProps) {
  // The screenshot is only requested once its panel has been opened.
  const [seen, setSeen] = useState(false);
  if (open && !seen) setSeen(true);

  const panelId = `project-${project.id}`;
  const phone = project.id === 'towok' || project.id === 'traineffective';

  return (
    <li
      className="project"
      data-project={project.id}
      data-active={active || undefined}
      data-open={open || undefined}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') onActivate();
      }}
      onFocus={onActivate}
    >
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={(event) => onToggle(event.currentTarget)}
        >
          <span className="project-name">{project.name}</span>
          <span className="project-kind">{project.kind}</span>
        </button>
      </h3>
      <div className="project-panel" id={panelId} inert={!open}>
        <div className="project-panel-clip">
          <div className={phone ? 'project-detail project-detail-phone' : 'project-detail'}>
            {seen && (
              <Picture
                className="project-shot"
                name={project.id}
                alt={`Screenshot of ${project.name}`}
                sizes={phone ? '240px' : '(min-width: 54rem) 52vw, 92vw'}
              />
            )}
            <div>
              <p>{project.description}</p>
              <p className="project-tech">{project.tech.join(', ')}.</p>
              <ul className="project-links">
                {project.links.map((link) => (
                  <li key={link.url}>
                    <a href={link.url} target="_blank" rel="noreferrer">
                      {link.label}
                      <span className="visually-hidden"> for {project.name}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}
