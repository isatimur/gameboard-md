// Theme registry. To add a theme: copy a theme file, give it a new id,
// import it here, and add the id to the "theme" enum in both schema files.
// Every CSS rule in a theme starts with .theme-<id>, so themes never clash in the preview.

import parlour from './parlour.mjs';
import jungle from './jungle.mjs';
import neon from './neon.mjs';
import classroom from './classroom.mjs';
import minimal from './minimal.mjs';

export const THEMES = Object.fromEntries([parlour, jungle, neon, classroom, minimal].map((t) => [t.id, t]));
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'parlour';
