import type { EmblemId, Shaft } from '../board/Pinboard';
import { PAPER_URL } from './site';

export interface ProjectLink {
  label: string;
  url: string;
}

export interface Project {
  id: EmblemId;
  name: string;
  kind: string;
  summary: string;
  description: string;
  tech: readonly string[];
  links: readonly ProjectLink[];
  shaft: Shaft;
}

const source = (repo: string): ProjectLink => ({
  label: 'Source code',
  url: `https://github.com/${repo}`,
});

export const PROJECTS: readonly Project[] = [
  {
    id: 'playground',
    name: 'Bit by Bit Playground',
    kind: 'Web app',
    summary: 'Extra coding challenges for students after lessons.',
    description:
      'The web playground for Bit by Bit Coding, built so students can attempt extra challenges after lessons and practise anywhere.',
    tech: [
      'React',
      'Next.js',
      'Node.js',
      'TypeScript',
      'Tailwind',
      'Supabase',
      'Google Auth',
      'Pyodide',
    ],
    links: [
      { label: 'Open the playground', url: 'https://bbbplayground.vercel.app' },
      source('bitbybitcoding/playground'),
    ],
    shaft: ['#4C1D95', '#A78BFA'],
  },
  {
    id: 'phoenix',
    name: 'Ruby Phoenixes',
    kind: 'Web app',
    summary: 'Player development tracking for Ruby Phoenixes FC.',
    description:
      'A web platform for tracking player development and improvement with a data-oriented approach, built working with staff and coaches from Ruby Phoenixes FC and MCCY.',
    tech: ['React', 'Vite', 'Node.js', 'TypeScript', 'Tailwind', 'Supabase'],
    links: [
      { label: 'Open Ruby Phoenixes', url: 'https://rubyphoenixes.vercel.app' },
      source('hongpenggg/ruby-phoenixes'),
    ],
    shaft: ['#7F0D14', '#F0483E'],
  },
  {
    id: 'echoes',
    name: 'Echoes of Wisdom',
    kind: 'AI debate simulator',
    summary: 'Debate historical and fictional thinkers.',
    description:
      'An AI simulator that generates arguments and counterarguments on many topics. Take on opponents from Socrates to Tywin Lannister and sharpen your critical thinking and communication.',
    tech: ['React', 'Vite', 'Node.js', 'OpenRouter API', 'TypeScript', 'Tailwind'],
    links: [
      { label: 'Open Echoes of Wisdom', url: 'https://echoesofwisdom.vercel.app' },
      source('hongpenggg/echoes'),
    ],
    shaft: ['#9A6A00', '#F5C542'],
  },
  {
    id: 'scentworld',
    name: 'ScentWorld',
    kind: 'Web app',
    summary: 'Blend fragrance notes and read the story they make.',
    description:
      'Mix your own blends from 200+ notes sourced from Fragrantica while AI writes their stories and memories. Version 2 adds preset blends from classics by houses such as Chanel, Dior and Armani.',
    tech: ['HTML', 'CSS', 'JavaScript', 'OpenRouter API'],
    links: [
      { label: 'Open ScentWorld', url: 'https://scentworld.vercel.app' },
      source('hongpenggg/scentworld'),
    ],
    shaft: ['#9D3C5E', '#F3B2C2'],
  },
  {
    id: 'consigliere',
    name: 'Il Consigliere',
    kind: 'Narrative game',
    summary: 'A post-war mafia story where every choice has a consequence.',
    description:
      'A 1940s noir mafia role-playing game inspired by Suzerain. Some people are out to help you. More are out to get you.',
    tech: [
      'React',
      'Vite',
      'Node.js',
      'OpenRouter API',
      'TypeScript',
      'Tailwind',
      'Supabase',
      'Google Auth',
    ],
    links: [
      { label: 'Open Il Consigliere', url: 'https://il-consigliere.vercel.app' },
      source('hongpenggg/il_consigliere'),
    ],
    shaft: ['#5A1218', '#C8A24A'],
  },
  {
    id: 'bbb',
    name: 'Bit by Bit Coding',
    kind: 'Website',
    summary: 'The website for the free coding programme I run.',
    description:
      'The public site for the non-profit coding education group I run with a team of volunteers. It has handled over 100 users and over 1.5k events, with more than 40s average time spent.',
    tech: ['React', 'Vite', 'Node.js', 'TypeScript', 'Tailwind', 'Tally API', 'Google Analytics'],
    links: [
      { label: 'Open Bit by Bit Coding', url: 'https://bbbcoding.org' },
      source('bitbybitcoding/bitbybitcoding.github.io'),
    ],
    shaft: ['#C02672', '#FF9A8B'],
  },
  {
    id: 'arcana',
    name: 'Arcana Mystica',
    kind: 'Web app',
    summary: 'A tarot reading app and card encyclopaedia.',
    description:
      'A tarot card web app and encyclopaedia that acts as a digital oracle, with AI interpretations to help you understand your spreads.',
    tech: ['React', 'Vite', 'Node.js', 'OpenRouter API', 'TypeScript', 'Tailwind'],
    links: [
      { label: 'Open Arcana Mystica', url: 'https://arcanamystica.vercel.app' },
      source('hongpenggg/arcana'),
    ],
    shaft: ['#3B1D8F', '#C77DFF'],
  },
  {
    id: 'towok',
    name: 'TowOK',
    kind: 'Figma prototype',
    summary: 'A school project prototype for hawkers managing deliveries.',
    description:
      'A prototype made for a school project: one dashboard where hawkers could browse, edit, track and manage orders from delivery platforms such as Grab, Deliveroo and FoodPanda.',
    tech: ['Figma', 'Photoshop', 'HTML', 'Canva'],
    links: [
      {
        label: 'Open the prototype',
        url: 'https://www.figma.com/proto/XDWmYZhHJvrpjYcmhoX3N0/Hawker-Integration?type=design&t=mQ5VS0fYs7fs0LO6-1&scaling=scale-down&page-id=0%3A1&node-id=5-14&starting-point-node-id=5%3A14&mode=design',
      },
    ],
    shaft: ['#B4531A', '#FFC56B'],
  },
  {
    id: 'traineffective',
    name: 'TrainEffective',
    kind: 'App redesign',
    summary: 'A fitness app redesigned in Figma.',
    description:
      'A redesign of the TrainEffective fitness app, aiming for a more intuitive interface, clearer navigation and a more engaging, better-looking experience.',
    tech: ['Figma', 'Photoshop', 'HTML', 'Canva'],
    links: [
      {
        label: 'Open the prototype',
        url: 'https://www.figma.com/proto/hg4t2yBqvW8ZTSizVBK0Cb/TrainEffective-App?type=design&node-id=1-2&t=Tg6MNPzmqpJa2IUQ-1&scaling=scale-down&page-id=0%3A1&starting-point-node-id=1%3A2&mode=design',
      },
    ],
    shaft: ['#6E0F16', '#FF6B5E'],
  },
  {
    id: 'troopdrop',
    name: 'TroopDrop',
    kind: 'Research paper',
    summary: 'AR and VR for soldier training in South East Asian terrain.',
    description:
      'A study and literature review of AR and VR for training soldiers to fight in South East Asian geography such as rainforests, including computer vision with Lidar to map obstacles and threats.',
    tech: ['TensorFlow', 'Keras', 'Deep learning', 'Computer vision', 'Augmented reality'],
    links: [{ label: 'Read the paper', url: PAPER_URL }],
    shaft: ['#3F4A34', '#A9B889'],
  },
  {
    id: 'landing',
    name: 'Landing',
    kind: 'Personal page',
    summary: 'A doorway to the rest of my work.',
    description:
      'An immersive landing page with ambient, audio-reactive visuals and gateways to my other digital work.',
    tech: ['HTML', 'CSS', 'JavaScript'],
    links: [
      { label: 'Open Landing', url: 'https://hongpenggg.github.io/landing' },
      source('hongpenggg/landing'),
    ],
    shaft: ['#12306B', '#7FB2FF'],
  },
];

export const HERO_SHAFT: Shaft = ['#D9123F', '#FF8A1E'];
