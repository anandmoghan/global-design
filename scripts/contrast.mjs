// Checks the text/background pairs of styles/tokens.css (WCAG 2 contrast).
// Run: node scripts/contrast.mjs   Exit code 1 if any pair is below its minimum.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const css = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'styles', 'tokens.css'), 'utf8');

// Light = the first :root block; dark = the [data-theme="dark"] block.
const light = block(css, ':root {');
const dark = block(css, ':root[data-theme="dark"] {');

function block(src, head) {
  const start = src.indexOf(head);
  const end = src.indexOf('\n}', start);
  return Object.fromEntries([...src.slice(start, end).matchAll(/(--[a-z0-9-]+):\s*(#[0-9a-f]{6})\b/gi)].map((m) => [m[1], m[2]]));
}

function lum(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

// [foreground token, background token, minimum]
const pairs = [
  ['--ink', '--paper', 4.5], ['--ink-2', '--paper', 4.5], ['--ink-3', '--paper', 4.5],
  ['--ink', '--surface', 4.5], ['--ink-2', '--surface', 4.5], ['--ink-3', '--surface', 4.5],
  ['--ink', '--surface-2', 4.5], ['--ink-2', '--surface-2', 4.5], ["--ink-3", "--surface-2", 4.5],
  ['--accent-ink', '--paper', 4.5], ['--accent-ink', '--surface', 4.5],
  ['--on-accent', '--accent-fill', 4.5],
  // Signal teal fill is fill only and below 3:1 on light paper by choice;
  // every filled control also shows state by thumb position, border, glyph or label.
  ['--accent-fill', '--paper', 2.2],
  ['--danger', '--paper', 4.5], ['--danger', '--surface', 4.5], ['--on-danger', '--danger', 4.5],
  ['--ok', '--paper', 4.5], ['--ok', '--surface', 4.5],
  ['--rule-strong', '--paper', 1.3],
];

let bad = 0;
for (const [name, tokens] of [['light', light], ['dark', dark]]) {
  const merged = { ...light, ...tokens };
  for (const [fg, bg, min] of pairs) {
    const r = ratio(merged[fg], merged[bg]);
    const ok = r >= min;
    if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(5)} ${fg.padEnd(14)} on ${bg.padEnd(10)} ${r.toFixed(2)}:1 (min ${min})`);
  }
}
process.exit(bad ? 1 : 0);
