import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import { PROJECTS } from '../../src/content/projects';

// The board needs WebGL; these tests are about the page around it.
vi.mock('../../src/lib/board', () => ({ useBoard: () => 'off' }));

const row = (id: string) => {
  const li = document.querySelector<HTMLElement>(`li[data-project="${id}"]`)!;
  return {
    button: within(within(li).getByRole('heading', { level: 3 })).getByRole('button'),
    panel: li.querySelector<HTMLElement>(`#project-${id}`)!,
  };
};

const openIds = () =>
  PROJECTS.filter((p) => row(p.id).button.getAttribute('aria-expanded') === 'true').map(
    (p) => p.id,
  );

describe('project list', () => {
  const [first, second] = [PROJECTS[0]!, PROJECTS[1]!];

  it('starts closed, with every panel inert and wired to its button', () => {
    render(<App />);
    expect(openIds()).toEqual([]);
    for (const { id } of PROJECTS) {
      const { button, panel } = row(id);
      expect(button).toHaveAttribute('aria-controls', panel.id);
      expect(panel).toHaveAttribute('inert');
    }
  });

  it('keeps one project open at a time and can close it', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(row(first.id).button);
    expect(openIds()).toEqual([first.id]);
    expect(row(first.id).panel).not.toHaveAttribute('inert');

    await user.click(row(second.id).button);
    expect(openIds()).toEqual([second.id]);
    expect(row(first.id).panel).toHaveAttribute('inert');

    await user.click(row(second.id).button);
    expect(openIds()).toEqual([]);
    expect(row(second.id).panel).toHaveAttribute('inert');
  });

  it('opens from the keyboard', async () => {
    const user = userEvent.setup();
    render(<App />);
    row(first.id).button.focus();
    await user.keyboard('{Enter}');
    expect(openIds()).toEqual([first.id]);
  });

  it('describes the screenshot of an opened project', async () => {
    render(<App />);
    await userEvent.click(row(first.id).button);
    expect(
      within(row(first.id).panel).getByRole('img', { name: `Screenshot of ${first.name}` }),
    ).toHaveAttribute('src', expect.stringContaining(first.id));
  });

  it('gives every link a name, a secure address and every image alt text', () => {
    render(<App />);
    const links = [...document.querySelectorAll('a')];
    for (const link of links) {
      expect(link.getAttribute('href')).toMatch(/^(https:|mailto:|#|\/(?!\/))/);
      expect(link.textContent?.trim() || link.getAttribute('aria-label')).toBeTruthy();
    }
    for (const img of document.querySelectorAll('img')) expect(img).toHaveAttribute('alt');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });
});
