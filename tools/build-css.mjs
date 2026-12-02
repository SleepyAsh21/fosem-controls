/** Compact delivery CSS without pruning, merging, or reordering any rules. */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { parse, generate } from 'css-tree';

const root = new URL('../', import.meta.url);
const source = await readFile(new URL('styles.css', root), 'utf8');
const parseStrict = css => parse(css, { onParseError(error) { throw error; } });
const compact = `${generate(parseStrict(source))}\n`;

// A second parse must retain every rule and value in the exact same order.
if (generate(parseStrict(compact)) !== compact.trimEnd()) {
  throw new Error('CSS round-trip changed the stylesheet; refusing to publish.');
}

const target = new URL('styles.min.css', root);
if (process.argv.includes('--check')) {
  if (await readFile(target, 'utf8') !== compact) {
    throw new Error('Delivery CSS is stale. Run npm run build:css.');
  }
} else {
  await writeFile(target, compact);
}
console.log(`${fileURLToPath(target)}: ${Buffer.byteLength(source)} → ${Buffer.byteLength(compact)} bytes; all CSS rules retained.`);
