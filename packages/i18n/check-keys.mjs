#!/usr/bin/env node
// Verifica que toda clave i18n usada en las apps exista en pt y es, y que pt/es tengan las mismas claves.
// Uso: node packages/i18n/check-keys.mjs   (desde la raíz del repo o desde packages/i18n)
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const APPS = ['apps/web-client/src', 'apps/web-admin/src', 'apps/web-business/src', 'apps/mobile/src'];
const LANGS = ['pt', 'es'];

const load = (lang) =>
  Object.fromEntries(
    readdirSync(join(here, 'locales', lang))
      .filter((f) => f.endsWith('.json'))
      .map((f) => [f.replace('.json', ''), JSON.parse(readFileSync(join(here, 'locales', lang, f), 'utf8'))]),
  );
const dict = Object.fromEntries(LANGS.map((l) => [l, load(l)]));

const get = (obj, path) => path.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), obj);
// Una clave con plural (count) puede existir solo como key_one / key_other.
const exists = (lang, key) => {
  if (get(dict[lang], key) !== undefined) return true;
  return get(dict[lang], `${key}_one`) !== undefined && get(dict[lang], `${key}_other`) !== undefined;
};

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) yield* walk(full);
    else if (/\.(tsx?|jsx?)$/.test(name)) yield full;
  }
}

const namespaces = Object.keys(dict.pt);
const nsAlt = namespaces.join('|');
const staticRe = new RegExp(String.raw`\bt\(\s*['"]((?:${nsAlt})\.[A-Za-z0-9_.]+)['"]`, 'g');
const dynamicRe = new RegExp(String.raw`\bt\(\s*\`((?:${nsAlt})\.[A-Za-z0-9_.]+)\.\$\{`, 'g');
// Claves pasadas como datos (labelKey: 'x.y', ['k', 'marketplace.catalog.minOrder', ...])
const literalRe = /['"](marketplace\.[A-Za-z0-9_.]+[A-Za-z0-9_])['"]/g;

const missing = [];
const seen = new Set();
for (const app of APPS) {
  for (const file of walk(join(root, app))) {
    const src = readFileSync(file, 'utf8');
    const rel = file.slice(root.length + 1);
    for (const re of [staticRe, literalRe]) {
      for (const m of src.matchAll(re)) {
        const key = m[1];
        if (seen.has(`${rel}:${key}`)) continue;
        seen.add(`${rel}:${key}`);
        for (const lang of LANGS) if (!exists(lang, key)) missing.push(`${lang}  ${key}  (${rel})`);
      }
    }
    for (const m of src.matchAll(dynamicRe)) {
      const prefix = m[1];
      for (const lang of LANGS) {
        const node = get(dict[lang], prefix);
        if (!node || typeof node !== 'object') missing.push(`${lang}  ${prefix}.*  (${rel}, prefijo dinámico)`);
      }
    }
  }
}

// Paridad pt/es
const flatten = (obj, prefix = '') =>
  Object.entries(obj).flatMap(([k, v]) => (v && typeof v === 'object' ? flatten(v, `${prefix}${k}.`) : [`${prefix}${k}`]));
const parity = [];
for (const ns of namespaces) {
  const a = new Set(flatten(dict.pt[ns] ?? {}));
  const b = new Set(flatten(dict.es[ns] ?? {}));
  for (const k of a) if (!b.has(k)) parity.push(`solo pt  ${ns}.${k}`);
  for (const k of b) if (!a.has(k)) parity.push(`solo es  ${ns}.${k}`);
}

if (missing.length) console.log(`Claves usadas que faltan (${missing.length}):\n  ` + [...new Set(missing)].join('\n  '));
if (parity.length) console.log(`Diferencias pt/es (${parity.length}):\n  ` + parity.join('\n  '));
if (!missing.length && !parity.length) console.log('OK: todas las claves usadas existen en pt y es, y pt/es coinciden.');
process.exit(missing.length || parity.length ? 1 : 0);
