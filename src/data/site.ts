export const SITE = {
  name: 'LalipopLabs',
  email: 'hello@lalipoplabs.me',
  domain: 'https://lalipoplabs.me',
  gitlabUrl: 'https://gitlab.com/lalipoplabs-group',
  copyright: '© 2026 LalipopLabs. All rights reserved.',
} as const;

export const NAV = {
  links: [
    { label: 'Projects', href: '/projects', external: false },
    { label: 'About', href: '/about', external: false },
    { label: 'GitLab', href: SITE.gitlabUrl, external: true },
  ],
} as const;

export const HERO = {
  eyebrow: '// INDEPENDENT SOFTWARE STUDIO',
  line1: 'SUGARCOAT',
  line2: 'NOTHING.',
  sub: 'Small, fast software. Built offline-first, stripped of bloat, and engineered to feel native.',
  primaryCta: {
    label: 'Explore TabCrate',
    href: '/projects/tabcrate',
  },
  secondaryCta: {
    label: 'About Studio',
    href: '/about',
  },
} as const;

/* ---------------------------------------------------------------------------
   Homepage Beats
--------------------------------------------------------------------------- */

export const LAB_STRIP = {
  id: 'in-the-lab',
  label: 'In the Lab',
  status: 'Quietly prototyping the next local-first browser utility.',
  ctaLabel: 'View catalog',
  ctaHref: '/projects',
} as const;

export const MANIFESTO = {
  kicker: '02 // MANIFESTO',
  text: 'Most software wraps simple tools in login walls, trackers, and bloat. We strip the wrapper. Fast, local utilities built straight to the core — nothing sugarcoated.',
} as const;

export type RuleIcon = 'tray' | 'shield' | 'nodes' | 'diamond';

export interface RuleItem {
  number: string;
  label: string;
  title: string;
  body: string;
  icon: RuleIcon;
}

export const RULES = {
  kicker: '03 // OPERATING RULES',
  title: 'Built to feel native.',
  subtitle:
    'Four rules shape every tool we ship — from the first line of code to the last hairline border.',
  builderLine:
    'Built by one developer. No VC bloat, no trackers, no paywalls on the basics.',
  items: [
    {
      number: '01',
      label: 'LOCAL-FIRST',
      title: 'Data lives on your device.',
      body: 'Crates, sessions, and settings are stored in your browser first. Export, import, and move on without asking a server for permission.',
      icon: 'tray',
    },
    {
      number: '02',
      label: 'ZERO TELEMETRY',
      title: 'Nothing phones home.',
      body: 'No trackers, no analytics, no account wall. The software does its job quietly and stays out of your network tab.',
      icon: 'shield',
    },
    {
      number: '03',
      label: 'OPEN SOURCE',
      title: 'Read every line.',
      body: 'Built in the open so you can audit what runs, file what breaks, and shape what ships next.',
      icon: 'nodes',
    },
    {
      number: '04',
      label: 'OBSESSIVE CRAFT',
      title: 'Details are the product.',
      body: 'Keyboard paths, micro-interactions, and typography tuned until the tool disappears and only the work remains.',
      icon: 'diamond',
    },
  ] satisfies RuleItem[],
} as const;

export const CONTACT = {
  kicker: '04 // CONTACT',
  title: 'Say hello.',
  body: 'Questions, bug reports, or ideas. Every email is read directly by the builder.',
  email: SITE.email,
} as const;

export interface FooterColumn {
  title: string;
  links: ReadonlyArray<{ label: string; href: string; external: boolean }>;
}

export const FOOTER_LINKS = {
  studioNote: 'Independent software studio. Local-first tools, nothing sugarcoated.',
  columns: [
    {
      title: 'Products',
      links: [
        { label: 'TabCrate', href: '/projects/tabcrate', external: false },
        { label: 'All Projects', href: '/projects', external: false },
        { label: 'Changelog', href: 'https://tabcrate.lalipoplabs.me/changelog.html', external: true },
        { label: 'Privacy', href: 'https://tabcrate.lalipoplabs.me/privacy.html', external: true },
      ],
    },
    {
      title: 'Studio',
      links: [
        { label: 'Manifesto', href: '/#manifesto', external: false },
        { label: 'Rules', href: '/#rules', external: false },
        { label: 'Contact', href: '/#contact', external: false },
        { label: 'About', href: '/about', external: false },
        { label: 'GitLab', href: SITE.gitlabUrl, external: true },
      ],
    },
  ] satisfies FooterColumn[],
  email: SITE.email,
} as const;
