export const LINES = [
  { slug: 'thermal-cores', name: 'Thermal Cores & Components', kind: 'thermal-core', line: 'Precision in a compact, adaptable package for your imaging systems.' },
  { slug: 'thermal-scopes', name: 'Mini Thermal Scope Line', kind: 'monocular', line: 'Compact thermal monoculars, delivered as a complete kit.' },
  { slug: 'media-processors', name: 'Next Level Media Processors', kind: 'soc', line: 'Advanced microprocessors for high-performance multimedia.' },
  { slug: 'oled-displays', name: 'oLED Displays', kind: 'oled', line: 'Each pixel emits its own light: true blacks, high contrast.' },
  { slug: 'flcos-displays', name: 'FLCOS Displays', kind: 'flcos', line: 'A ferroelectric liquid crystal layer that modulates light.' },
  { slug: 'components', name: 'Components & OEM', kind: 'components', line: 'Ferroelectric LCDs, LEDs, crystal units and automotive components.' },
  { slug: 'software', name: 'Software Engineering & Smart Integration', kind: 'software', line: 'From low-level firmware to intuitive mobile and web applications.' },
] as const;

export const NOTES = [
  { path: '/oled-displays/', name: 'How oLED displays work' },
  { path: '/flcos-displays/', name: 'How FLCOS displays work' },
  { path: '/next-level-media-processors/', name: 'What a media processor does' },
] as const;

export const NAV = [
  { path: '/', name: 'Home' },
  { path: '/about-us/', name: 'About Us' },
  { path: '/products/', name: 'Products', panel: true },
  { path: '/engineering/', name: 'Engineering' },
  { path: '/markets/', name: 'Markets' },
  { path: '/news/', name: 'News' },
  { path: '/contact-us/', name: 'Contact Us' },
] as const;
