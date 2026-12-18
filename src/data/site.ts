export interface NavProduct {
  id: string;
  name: string;
  summary: string;
  href: string;
  status: 'LIVE' | 'IN THE WORKS';
  accent?: string;
}

export const SITE = {
  name: 'LalipopLabs',
  maker: 'celeste',
  email: 'hello@lalipoplabs.me',
  domain: 'https://lalipoplabs.me',
  githubUrl: 'https://github.com/lalipoplabs',
  copyright: '© 2026 LalipopLabs. All rights reserved.',
  hudStatus: 'SYS // ONLINE · EST. 2026',
} as const;

export const NAV = {
  products: [
    {
      id: 'tabcrate',
      name: 'TabCrate',
      summary: 'Local-first tab & session vault for Chromium and Firefox.',
      href: '/#tabcrate',
      status: 'LIVE',
      accent: '#82B4FF',
    },
    {
      id: 'whats-next',
      name: 'What’s next',
      summary: 'Quiet tools in incubation. Say hello if you have a sharp problem.',
      href: '/#whats-next',
      status: 'IN THE WORKS',
    },
  ] satisfies NavProduct[],
  links: [
    { label: 'About', href: '/about', external: false },
    { label: 'GitHub', href: SITE.githubUrl, external: true },
  ],
} as const;

export const HERO = {
  eyebrow: '// INDEPENDENT SOFTWARE STUDIO',
  line1: 'SUGARCOAT',
  line2: 'NOTHING.',
  sub: 'Small, fast software by celeste. Built offline-first, stripped of bloat, and engineered to feel native.',
  primaryCta: {
    label: 'Explore TabCrate',
    href: '#tabcrate',
  },
  secondaryCta: {
    label: 'About Studio',
    href: '/about',
  },
  scrollCue: 'SCROLL TO EXPLORE',
} as const;
