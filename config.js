/**
 * ============================================================================
 * PRODUCT SHOWCASE CONFIGURATION
 * Edit this single file to adapt the landing page to any product in 5 minutes.
 * ============================================================================
 */
window.PRODUCT_CONFIG = {
  brand: 'AURA',
  productName: 'AURA X1',
  tagline: 'Sculpted Titanium. Pure Silence.',
  price: '$549',
  currency: 'USD',

  theme: {
    // Auto-sampled from the 4 corners of frame_0001.webp at runtime (with fallback for file://)
    fallbackBg: '#070B0E',
    autoSampleBg: true,
    // Warm Champagne Titanium accent harmonized with brushed titanium & copper coils
    accent: '#E2C799',
  },

  frames: {
    dir: 'assets/frames',
    prefix: 'frame_',
    extension: '.webp',
    padLength: 4,
    startIndex: 1,
    count: 108, // Exact frame count extracted from product_exploded.mp4 (0.00s - 4.50s)
  },

  scroll: {
    containerHeightVh: 550,
    lerp: 0.085, // Silky inertial damping for 60 FPS canvas scrubbing
  },

  nav: {
    logo: 'AURA X1',
    ctaLabel: 'Pre-Order',
    links: [
      { label: 'Overview', type: 'progress', target: 0.0 },
      { label: 'Acoustics', type: 'progress', target: 0.33 },
      { label: 'ANC', type: 'progress', target: 0.58 },
      { label: 'Specs', type: 'anchor', target: '#specs' },
    ],
  },

  /**
   * 4 Scroll-Driven Chapters inside the 550vh showcase.
   * Overlapping ranges create smooth crossfades with zero dead zones.
   * Ultra-compact icon cards keep the exploded headphones 100% unobstructed.
   */
  chapters: [
    {
      id: 'hero',
      dotLabel: '01',
      dotTitle: 'Overview',
      focusProgress: 0.0,
      range: [0.0, 0.22],
      fadeOutStart: 0.16,
      layout: 'hero',
      badge: 'FLAGSHIP ACOUSTIC ARCHITECTURE',
      title: 'AURA X1',
      subtitle: 'Sculpted Titanium. Pure Silence.',
      scrollCue: 'Scroll to explore',
    },
    {
      id: 'acoustics',
      dotLabel: '02',
      dotTitle: '45mm Beryllium',
      focusProgress: 0.33,
      range: [0.19, 0.47],
      layout: 'bottom-left',
      icon: 'driver',
      title: '45mm Beryllium',
      metrics: [
        { value: '5 Hz – 40 kHz', label: 'Range' },
        { value: '< 0.08%', label: 'THD' },
      ],
    },
    {
      id: 'anc',
      dotLabel: '03',
      dotTitle: 'Adaptive 8-Mic ANC',
      focusProgress: 0.58,
      range: [0.44, 0.72],
      layout: 'bottom-right',
      icon: 'anc',
      title: 'Adaptive 8-Mic ANC',
      metrics: [
        { value: '-48 dB', label: 'Reduction' },
        { value: '0.02 ms', label: 'Latency' },
      ],
    },
    {
      id: 'chassis',
      dotLabel: '04',
      dotTitle: 'Precision Chassis',
      focusProgress: 0.81,
      range: [0.69, 0.96],
      layout: 'bottom-bar',
      ariaTitle: 'Precision Chassis & Endurance',
      items: [
        { icon: 'shield', label: 'Grade-5 Titanium' },
        { icon: 'battery', label: '60h Battery' },
        { icon: 'feather', label: '265g' },
        { icon: 'usbc', label: 'USB-C Lossless' },
      ],
    },
  ],

  specsSection: {
    eyebrow: 'TECHNICAL SPECIFICATIONS',
    title: 'Engineered to the Micron.',
    subtitle:
      'Every acoustic chamber, copper winding, and titanium tolerance calibrated for reference studio neutrality.',
    cards: [
      {
        span: 'wide',
        category: 'Drivers',
        highlight: '45mm Beryllium',
        items: [
          { key: 'Transducer Type', val: 'Custom Dynamic Pure Beryllium' },
          { key: 'Voice Coil', val: 'Dual-Layer OFC Copper Winding' },
          { key: 'Frequency Response', val: '5 Hz – 40 kHz (Hi-Res Certified)' },
          { key: 'Total Harmonic Distortion', val: '< 0.08% @ 1 kHz / 100 dB SPL' },
        ],
      },
      {
        span: 'narrow',
        category: 'ANC System',
        highlight: '-48 dB Adaptive',
        items: [
          { key: 'Microphone Array', val: '8× Beam-Forming MEMS' },
          { key: 'Phase Inversion Latency', val: '0.02 ms Real-Time DSP' },
          { key: 'Ambient Mode', val: 'Natural Acoustic Transparency' },
        ],
      },
      {
        span: 'narrow',
        category: 'Battery & Charging',
        highlight: '60 Hours ANC',
        items: [
          { key: 'Playback (ANC On / Off)', val: '60 hrs / 85 hrs' },
          { key: 'Rapid Charge', val: '10 min → 8 hrs playback' },
          { key: 'Architecture', val: 'Dual-Cell High-Density Li-Ion' },
        ],
      },
      {
        span: 'wide',
        category: 'Materials',
        highlight: 'Grade-5 Titanium',
        items: [
          { key: 'Primary Chassis', val: 'CNC-Milled Aerospace Titanium' },
          { key: 'Acoustic Mesh', val: 'Micro-Perforated Anodized Alloy' },
          { key: 'Ear Cushions', val: 'Lambskin & Slow-Rebound Memory Foam' },
          { key: 'Precision Weight', val: '265 g Balanced Mass Distribution' },
        ],
      },
      {
        span: 'half',
        category: 'Connectivity',
        highlight: '32-bit / 384 kHz',
        items: [
          { key: 'Wireless', val: 'Bluetooth 5.4 Multipoint' },
          { key: 'Codecs', val: 'LDAC · aptX Lossless · AAC' },
          { key: 'Wired Digital', val: 'Bit-Perfect USB-C Integrated DAC' },
          { key: 'Wired Analog', val: '3.5mm Zero-Latency Studio Bypass' },
        ],
      },
      {
        span: 'half',
        category: 'In the Box',
        highlight: 'Studio Kit',
        items: [
          { key: 'Headphones', val: 'AURA X1 Serialized Unit' },
          { key: 'Protection', val: 'Molded Carbon-Weave Hard Case' },
          { key: 'Cables', val: 'Braided USB-C + Gold 3.5mm Studio' },
          { key: 'Documentation', val: 'Anechoic Calibration Certificate' },
        ],
      },
    ],
  },

  ctaSection: {
    eyebrow: 'FIRST EDITION · SERIALIZED',
    title: 'Experience Pure Silence',
    subtitle:
      'Individually calibrated in an anechoic chamber. Includes 3-year Titanium Care and complimentary express delivery.',
    buttonText: 'Pre-Order — $549',
    note: 'Ships Q1 · Free 30-day studio audition · No charge until dispatch',
  },

  preorderModal: {
    eyebrow: 'RESERVE FIRST EDITION',
    title: 'Pre-Order AURA X1',
    subtitle:
      'Lock in priority production allocation. This is an interactive showcase demo — no payment is processed.',
    price: '$549',
    finishes: ['Obsidian Titanium', 'Brushed Raw Titanium', 'Warm Champagne'],
    submitLabel: 'Reserve Now — $549',
  },

  footer: {
    brand: 'AURA X1',
    copyright: '© 2026 AURA Acoustics. Interactive Showcase Template.',
  },
};
