/** Writes the viewer as one HTML text, which the app and its updates carry. Run it after each change here. */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));

export function buildViewer() {
  const { outputFiles } = buildSync({ entryPoints: [here('viewer.ts')], bundle: true, minify: true, write: false, target: 'es2022', charset: 'ascii' });
  const script = outputFiles[0].text.replaceAll('</script', '<\\/script');
  const html = readFileSync(here('viewer.html'), 'utf8').replace('/*VIEWER*/', () => script);
  return `// Made by viewer/build.js. Do not edit.\nexport const viewerHtml = ${JSON.stringify(html)};\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(here('../viewerHtml.ts'), buildViewer());
