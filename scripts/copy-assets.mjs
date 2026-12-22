#!/usr/bin/env node
// Copies this package's stylesheets and fonts into public/global/ of the app that runs it, so pages
// can link /global/styles/*.css. Run it before `next dev` and `next build`; the copy is not committed.
import { cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const source = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const target = path.join(process.cwd(), 'public', 'global');

rmSync(target, { recursive: true, force: true });
for (const folder of ['styles', 'fonts']) {
  mkdirSync(path.join(target, folder), { recursive: true });
  for (const name of readdirSync(path.join(source, folder))) {
    cpSync(path.join(source, folder, name), path.join(target, folder, name));
  }
}
