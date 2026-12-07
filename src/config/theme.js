/**
 * SQUEEZI — Single-source Theme & Flavour Configuration
 * Edit colours, labels, or brand strings here to re-theme the entire site.
 */

export const BRAND = {
  name: 'SQUEEZI',
  tagline: 'Fresh-pressed, squeezed loud.',
  heroHeadline: ['Fresh-pressed juice,', 'squeezed loud.'],
  heroSubtext: [
    'Cold-pressed whole fruit, mountain spring water and bright bubbly snap.',
    'Four bold flavours squeezed fresh daily — zero syrup, nothing fake.',
  ],
  volume: '330 ML',
  scrollCue: 'Scroll, the can comes with you',
  badgeTop: '100%',
  badgeBottom: 'REAL FRUIT',
  badgeRing: '100% REAL FRUIT · FRESH PRESSED · ',
};

export const PALETTE = {
  yellow: '#FFD21F',
  pink: '#FF6FA8',
  orange: '#FF6A2B',
  green: '#B6FF2E',
  darkGreen: '#0A2E1F',
  cream: '#FFF6E0',
  ink: '#14101C',
};

export const NAV_LINKS = [
  { label: 'Flavours', href: '#flavours' },
  { label: 'Inside', href: '#inside' },
  { label: 'Range', href: '#range' },
];

export const FLAVOURS = [
  {
    id: 'mango',
    number: '01',
    counter: '01 / 04',
    name: 'Mango',
    shortName: 'MANGO',
    panelLines: ['MANGO'],
    canLines: ['GOLDEN', 'MANGO'],
    tagline: 'SUN-RIPE · LUSH · TROPICAL SNAP',
    description:
      'Sun-drenched Alphonso mango pressed ripe and whole, cut with mountain spring water and bright sparkling snap. Thick with sunshine, never syrupy.',
    goesWith: 'SPICY TACOS, ROOFTOP SUNSETS',
    // Full-page theme colours
    bg: '#FFD21F',
    sunburstRay: 'rgba(255, 240, 150, 0.44)',
    sunburstRgb: [255, 240, 150, 0.44],
    accent: '#1F45E8',
    accentText: '#FFF6E0',
    dotColor: '#FFD21F',
    // Layered SVG / 3D can palette
    can: {
      body: '#1F45E8',
      bodyDark: '#132EA8',
      bodyLight: '#3D62FF',
      highlight: '#FFD21F',
      waveAccent: '#FFD21F',
      labelText: '#FFF6E0',
      fruitPrimary: '#FFAA00',
      fruitSecondary: '#FFD84D',
      fruitSkin: '#FF5E1A',
      leaf: '#1C8C4E',
    },
    ratings: { sour: 2, sweet: 5, fizz: 4 },
  },
  {
    id: 'watermelon-mint',
    number: '02',
    counter: '02 / 04',
    name: 'Watermelon Mint',
    shortName: 'WATERMELON MINT',
    panelLines: ['WATERMELON', 'MINT'],
    canLines: ['WATERMELON', 'MINT'],
    tagline: 'CRISP · GARDEN MINT · CHILLED MELON',
    description:
      'Cold-pressed ruby watermelon slapped with bruised garden mint leaves. Ridiculously refreshing, lightly crisp, and gone before the ice melts.',
    goesWith: 'HOT PAVEMENTS, LATE PICNICS',
    // Full-page theme colours
    bg: '#FF6FA8',
    sunburstRay: 'rgba(255, 170, 204, 0.40)',
    sunburstRgb: [255, 170, 204, 0.40],
    accent: '#0E6B47',
    accentText: '#FFF6E0',
    dotColor: '#FF6FA8',
    // Layered SVG / 3D can palette
    can: {
      body: '#0E6B47',
      bodyDark: '#074930',
      bodyLight: '#198C60',
      highlight: '#FF6FA8',
      waveAccent: '#FF6FA8',
      labelText: '#FFF6E0',
      fruitPrimary: '#FF3B6B',
      fruitSecondary: '#FF85A5',
      fruitSkin: '#1E8A44',
      leaf: '#22B565',
    },
    ratings: { sour: 2, sweet: 4, fizz: 4 },
  },
  {
    id: 'orange-zing',
    number: '03',
    counter: '03 / 04',
    name: 'Orange Zing',
    shortName: 'ORANGE ZING',
    panelLines: ['ORANGE', 'ZING'],
    canLines: ['ORANGE', 'ZING'],
    tagline: 'TANGY · ZESTY PEEL · BRIGHT BITE',
    description:
      'Whole Valencia oranges squeezed skin and all so the sharp peel oils hit first. Loud, tangy, and unapologetically bright from the first pop.',
    goesWith: 'WOOD-FIRED PIZZA, LOUD SPEAKERS',
    // Full-page theme colours
    bg: '#FF6A2B',
    sunburstRay: 'rgba(255, 155, 108, 0.38)',
    sunburstRgb: [255, 155, 108, 0.38],
    accent: '#9E1946',
    accentText: '#FFF6E0',
    dotColor: '#FF6A2B',
    // Layered SVG / 3D can palette
    can: {
      body: '#9E1946',
      bodyDark: '#6E0D2E',
      bodyLight: '#C2265B',
      highlight: '#FFD21F',
      waveAccent: '#FF8C42',
      labelText: '#FFF6E0',
      fruitPrimary: '#FF7B1C',
      fruitSecondary: '#FFAD42',
      fruitSkin: '#E64A00',
      leaf: '#1C8C4E',
    },
    ratings: { sour: 4, sweet: 3, fizz: 5 },
  },
  {
    id: 'lime-kick',
    number: '04',
    counter: '04 / 04',
    name: 'Lime Kick',
    shortName: 'LIME KICK',
    panelLines: ['LIME', 'KICK'],
    canLines: ['LIME', 'KICK'],
    tagline: 'SHARP · ELECTRIC · PUCKER PUNCH',
    description:
      'Fresh-pressed key lime with a razor-sharp citrus snap and a tiny pinch of sea salt. High-voltage tartness built to wake up the whole room.',
    goesWith: 'CRISPY DUMPLINGS, MIDNIGHT DRIVES',
    // Full-page theme colours
    bg: '#B6FF2E',
    sunburstRay: 'rgba(218, 255, 138, 0.45)',
    sunburstRgb: [218, 255, 138, 0.45],
    accent: '#6624D6',
    accentText: '#FFF6E0',
    dotColor: '#B6FF2E',
    // Layered SVG / 3D can palette
    can: {
      body: '#6624D6',
      bodyDark: '#4713A1',
      bodyLight: '#8342F2',
      highlight: '#B6FF2E',
      waveAccent: '#B6FF2E',
      labelText: '#FFF6E0',
      fruitPrimary: '#93F016',
      fruitSecondary: '#CCFF66',
      fruitSkin: '#2D8A1E',
      leaf: '#1C8C4E',
    },
    ratings: { sour: 5, sweet: 1, fizz: 5 },
  },
];

export const INGREDIENTS = [
  {
    percent: '86%',
    name: 'Spring water',
    description:
      'Drawn cold through mountain granite, filtered once and never polished flat.',
    accent: '#1F45E8',
  },
  {
    percent: '12%',
    name: 'Pressed juice',
    description:
      'Whole fruit cold-pressed within a day of picking — zero concentrate, ever.',
    accent: '#FF6A2B',
  },
  {
    percent: '1.5%',
    name: 'Citrus peel',
    description:
      'Cold-expressed peel oils that hit your nose the second you crack the tab.',
    accent: '#0E6B47',
  },
  {
    percent: '0.5%',
    name: 'Sea salt',
    description:
      'A crisp mineral pinch to lift the fruit and make every sour note pop.',
    accent: '#9E1946',
  },
];

export const PRESS_QUOTES = [
  {
    quote: '“Tart enough to make you sit up.”',
    source: 'THE SUNDAY FRIDGE',
    flavourId: 'lime-kick',
  },
  {
    quote: '“Dangerously easy to crush ice-cold.”',
    source: 'GOOD DRINKS CLUB',
    flavourId: 'mango',
  },
  {
    quote: '“Finally, a canned juice that shouts back.”',
    source: 'PANTRY WEEKLY',
    flavourId: 'orange-zing',
  },
  {
    quote: '“Zero syrup, maximum pucker. Obsessed.”',
    source: 'THE LOUD TABLE',
    flavourId: 'watermelon-mint',
  },
  {
    quote: '“Tastes like biting straight into chilled fruit.”',
    source: 'COOLER CRITIC',
    flavourId: 'mango',
  },
];


