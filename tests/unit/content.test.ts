import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { EmblemId } from '../../src/board/Pinboard';
import { PROJECTS } from '../../src/content/projects';
import { CV_URL, FORM_ENDPOINT, PAPER_URL, SOCIAL_LINKS } from '../../src/content/site';

// A Record makes the compiler reject a missing or unknown id.
const EMBLEMS: Record<EmblemId, true> = {
  playground: true,
  phoenix: true,
  echoes: true,
  scentworld: true,
  consigliere: true,
  arcana: true,
  bbb: true,
  towok: true,
  traineffective: true,
  troopdrop: true,
  landing: true,
};

describe('project content', () => {
  it('has every emblem exactly once', () => {
    expect(PROJECTS.map((p) => p.id).sort()).toEqual(Object.keys(EMBLEMS).sort());
  });

  it('serves the documents it links to', () => {
    for (const url of [CV_URL, PAPER_URL]) expect(existsSync(`public${url}`), url).toBe(true);
  });

  it('only links over https', () => {
    const urls = [
      ...PROJECTS.flatMap((p) => p.links.map((l) => l.url)),
      ...SOCIAL_LINKS.map((l) => l.url),
      FORM_ENDPOINT,
    ];
    for (const url of urls)
      expect(new URL(url, 'https://hongpenggg.github.io').protocol, url).toBe('https:');
  });

  it.each(PROJECTS)('$id is complete', (project) => {
    for (const text of [project.name, project.kind, project.summary, project.description]) {
      expect(text.trim()).not.toBe('');
    }
    expect(project.tech.length).toBeGreaterThan(0);
    expect(project.links.length).toBeGreaterThan(0);
    for (const colour of project.shaft) expect(colour).toMatch(/^#[0-9a-f]{6}$/i);
  });
});
