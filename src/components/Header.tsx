import { CV_URL } from '../content/site';
import type { Theme } from '../lib/theme';

export function Header({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  return (
    <header className="header wrap">
      <a className="header-name" href="#top">
        Hongpeng Wei
      </a>
      <nav aria-label="Main">
        <a href="#work">Work</a>
        <a href="#about">About</a>
        <a href="#contact">Contact</a>
        <a href={CV_URL} target="_blank" rel="noreferrer">
          CV
        </a>
        <button
          type="button"
          className="theme-button"
          onClick={onToggle}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
            <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path d="M10 2a8 8 0 0 1 0 16z" fill="currentColor" />
          </svg>
        </button>
      </nav>
    </header>
  );
}
