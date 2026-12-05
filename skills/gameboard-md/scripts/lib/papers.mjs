// Paper sizes in millimetres, portrait (width < height).
// A4 and US Letter tile the board across several sheets. A3 and A2 hold the whole board on one sheet.

export const PAPERS = {
  a4: { w: 210, h: 297, label: 'A4', tiled: true, margin: 8, unit: 1 },
  letter: { w: 215.9, h: 279.4, label: 'US Letter', tiled: true, margin: 8, unit: 1 },
  a3: { w: 297, h: 420, label: 'A3', tiled: false, margin: 10, unit: 1.4 },
  a2: { w: 420, h: 594, label: 'A2', tiled: false, margin: 14, unit: 2 },
};
export const PAPER_IDS = Object.keys(PAPERS);
export const DEFAULT_PAPER = 'a4';

/** Rules, tokens and cards print on A4, or on Letter when the board is on Letter. */
export const handoutPaper = (paper) => (paper === 'letter' ? PAPERS.letter : PAPERS.a4);

export const OVERLAP = 14; // mm shared by two neighbouring sheets
