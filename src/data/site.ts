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

/* ---------------------------------------------------------------------------
   Phase 3 — Homepage Beats 01–04
--------------------------------------------------------------------------- */

export interface ProductLink {
  label: string;
  href: string;
  external: boolean;
}

export const PRODUCTS = {
  tabcrate: {
    id: 'tabcrate',
    name: 'TabCrate',
    status: 'LIVE',
    kicker: '01 // LIVE PRODUCT',
    version: 'v1.2.0',
    manifest: 'MANIFEST V3',
    pitch:
      'Local-first tab and session crates with zero accounts. Save a whole window in one click, import a Toby JSON export entirely client-side, and opt in to Drive sync scoped to drive.appdata only.',
    pitchCode: 'drive.appdata',
    features: [
      'One-click window capture into named crates',
      '1-click client-side Toby JSON import',
      'Optional Drive sync · drive.appdata only',
    ],
    badges: ['Microsoft Edge', 'Mozilla Firefox', 'Open Source · MV3'],
    links: {
      website: {
        label: 'Open TabCrate',
        href: 'https://tabcrate.lalipoplabs.me',
        external: true,
      },
      github: {
        label: 'GitHub',
        href: 'https://github.com/LalipopLabs/TabCrate',
        external: true,
      },
      changelog: {
        label: 'Changelog',
        href: 'https://tabcrate.lalipoplabs.me/changelog.html',
        external: true,
      },
      privacy: {
        label: 'Privacy',
        href: 'https://tabcrate.lalipoplabs.me/privacy.html',
        external: true,
      },
    } satisfies Record<string, ProductLink>,
    preview: {
      rows: [
        'Research · 12 tabs · 2m ago',
        'Studio builds · 8 tabs · yesterday',
        'Reading list · 21 tabs · 3d ago',
      ],
      saveLabel: 'Save current window',
      importLabel: 'Import Toby JSON',
      syncStatus: 'Drive sync · off · drive.appdata',
      syncFlag: 'OFF',
    },
  },
} as const;

export const WHATS_NEXT = {
  id: 'whats-next',
  kicker: '02 // IN THE WORKS',
  status: 'IN THE WORKS',
  title: "What's next",
  teaser:
    'Quiet tools in incubation — small, sharp utilities for people who live in their browser. Working on a problem worth solving? Skip the forms and the funnel.',
  cta: {
    label: 'Say hello',
    arrow: '→',
    copyValue: SITE.email,
    copyLabel: `Copied ${SITE.email}`,
  },
  frameCaption: 'INCUBATING // 01',
} as const;

export const MANIFESTO = {
  kicker: '03 // MANIFESTO',
  meta: '26 WORDS',
  text: "Software asks for nothing you didn't offer: no accounts, no telemetry, no dark patterns. Just quiet, local-first tools engineered to feel native and respect your attention.",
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
  kicker: '04 // OPERATING RULES',
  title: 'Built to feel native.',
  subtitle:
    'Four rules shape every tool we ship — from the first line of code to the last hairline border.',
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

export interface FooterColumn {
  title: string;
  links: ReadonlyArray<{ label: string; href: string; external: boolean }>;
}

export const FOOTER_LINKS = {
  columns: [
    {
      title: 'Products',
      links: [
        { label: 'TabCrate', href: PRODUCTS.tabcrate.links.website.href, external: true },
        { label: 'Changelog', href: PRODUCTS.tabcrate.links.changelog.href, external: true },
        { label: 'Privacy', href: PRODUCTS.tabcrate.links.privacy.href, external: true },
      ],
    },
    {
      title: 'Studio',
      links: [
        { label: 'Manifesto', href: '/#manifesto', external: false },
        { label: 'Rules', href: '/#rules', external: false },
        { label: 'About', href: '/about', external: false },
        { label: 'GitHub', href: SITE.githubUrl, external: true },
      ],
    },
  ] satisfies FooterColumn[],
  email: SITE.email,
  credit: 'by celeste · © 2026 LalipopLabs. All rights reserved.',
} as const;
