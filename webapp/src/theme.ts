import type { Article, Grade } from './scheduler';

// "Focus" palette: dark navy surfaces, one amber accent.
// The old token names are kept so every screen picks up the new look;
// `onAccent` is the text colour on amber (or any light) fills.
export const C = {
  // Surfaces
  ground: '#0B1220', // page background
  white: '#131B2C', // cards and sheets (name kept from the light theme)
  inset: '#0F1626', // wells inside cards
  line: '#1F2A40', // hairlines and card borders
  inputLine: '#26324A', // input and button borders

  // Text
  ink: '#E6E9F2', // primary text
  muted: '#94A0B8', // secondary text (7:1 on ground)
  curveGrey: '#5B6780', // placeholders, inactive marks

  // Accent
  blue: '#F5B83D', // primary accent (amber)
  onAccent: '#0B1220', // text/icons on the accent
  blueDark: '#F5B83D',
  blueTint: '#2A2312',
  blueSoft: '#3A4762',
  blueOnText: '#94A0B8',

  // Status
  yellow: '#F5B83D',
  yellowTint: '#2A2312',
  yellowInk: '#F5C96A',
  orange: '#FF9B85',
  orangeTint: '#2A1C22',
  orangeInk: '#FF9B85',
  teal: '#5FD3A8',
  tealTint: '#11291F',
  tealInk: '#5FD3A8',
};

export const ARTICLE_STYLE: Record<Article, { color: string; tint: string; ink: string }> = {
  der: { color: '#7AA2FF', tint: '#16213A', ink: '#9DB8FF' },
  die: { color: '#FF9B85', tint: '#2A1C22', ink: '#FF9B85' },
  das: { color: '#5FD3A8', tint: '#11291F', ink: '#5FD3A8' },
  none: { color: '#C4B5FD', tint: '#211B33', ink: '#C4B5FD' },
};

export const GRADE_STYLE: Record<Grade, { title: string; tint: string; ink: string }> = {
  again: { title: 'Again', tint: C.white, ink: C.ink },
  hard: { title: 'Hard', tint: C.white, ink: C.ink },
  good: { title: 'Good', tint: C.white, ink: C.ink },
  easy: { title: 'Easy', tint: C.white, ink: C.ink },
};

export const recallColor = (r: number) => (r < 0.7 ? C.orange : r < 0.85 ? C.yellow : C.teal);
