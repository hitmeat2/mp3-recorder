import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const publicDir = path.join(rootDir, 'public');

function escapeInlineScript(code) {
  return code.replace(/<\/script>/gi, '<\\/script>');
}

const variantArg = process.argv.find((arg) => arg.startsWith('--variant='));
const requestedVariant = variantArg ? variantArg.split('=')[1] : 'all';
const variants =
  requestedVariant === 'all'
    ? ['desktop', 'mobile']
    : requestedVariant === 'desktop' || requestedVariant === 'mobile'
      ? [requestedVariant]
      : (() => {
          throw new Error(`Unsupported --variant=${requestedVariant}. Use desktop, mobile, or all.`);
        })();

const distHtmlPath = path.join(distDir, 'index.html');
if (!fs.existsSync(distHtmlPath)) {
  throw new Error(`Missing ${distHtmlPath}. Run "npm run build" first.`);
}

let baseHtml = fs.readFileSync(distHtmlPath, 'utf8');

// 1. Inline stylesheet(s)
baseHtml = baseHtml.replace(
  /<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*>/gi,
  (_match, href) => {
    const cssPath = path.resolve(distDir, href.replace(/^\.\//, ''));
    const css = fs.readFileSync(cssPath, 'utf8');
    return `<style>\n${css.trim()}\n    </style>`;
  }
);

// 2. Extract and inline module script(s)
const moduleScripts = [];
baseHtml = baseHtml.replace(
  /<script\b[^>]*type=["']module["'][^>]*src=["']([^"']+)["'][^>]*><\/script>\s*/gi,
  (_match, src) => {
    const jsPath = path.resolve(distDir, src.replace(/^\.\//, ''));
    moduleScripts.push(fs.readFileSync(jsPath, 'utf8'));
    return '';
  }
);

if (moduleScripts.length === 0) {
  throw new Error('Could not find built module script tag in dist/index.html');
}

// 3. Read MP3 Web Worker (lame.all.js + mp3Worker.js) and AudioWorklet
const lameCode = fs.readFileSync(path.join(publicDir, 'lame.all.js'), 'utf8');
const workerRaw = fs.readFileSync(path.join(publicDir, 'mp3Worker.js'), 'utf8');
const workerBody = workerRaw.replace(/^\s*importScripts\(['"]lame\.all\.js['"]\);\s*/m, '');
if (workerBody.includes('importScripts(')) {
  throw new Error('Failed to strip importScripts() from public/mp3Worker.js during standalone build.');
}
const fullWorkerCode = `${lameCode}\n${workerBody}`;
const workletCode = fs.readFileSync(path.join(publicDir, 'pcmWorkletProcessor.js'), 'utf8');

const inlineAppBlock = `    <script type="module">\n${escapeInlineScript(moduleScripts.join('\n'))}\n    </script>`;

for (const variant of variants) {
  const isMobile = variant === 'mobile';
  const outFile = path.join(
    rootDir,
    isMobile ? 'mp3-transcriber-standalone-mobile.html' : 'mp3-transcriber-standalone.html'
  );

  let html = baseHtml;

  if (isMobile) {
    html = html.replace(
      /<title>.*?<\/title>/i,
      () => '<title>MP3 Interview Transcriber — C2IA Observer Tools / Mobile Standalone</title>'
    );
    html = html.replace(
      /<meta\s+name=["']viewport["'][^>]*>/i,
      () => '<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />'
    );
  }

  const inlineWorkerBlock = `    <script>
      // Target UI variant & inlined background MP3 encoder / AudioWorklet strings
      window.__APP_VARIANT__ = ${JSON.stringify(variant)};
      window.__MP3_WORKER_CODE__ = ${escapeInlineScript(JSON.stringify(fullWorkerCode))};
      window.__PCM_WORKLET_CODE__ = ${escapeInlineScript(JSON.stringify(workletCode))};
    </script>`;

  html = html.replace(/<\/head>/i, () => `${inlineWorkerBlock}\n  </head>`);
  html = html.replace(/<\/body>/i, () => `${inlineAppBlock}\n  </body>`);

  fs.writeFileSync(outFile, html, 'utf8');
  const sizeKb = (fs.statSync(outFile).size / 1024).toFixed(1);
  console.log(`Built ${variant} standalone bundle: ${outFile} (${sizeKb} KB)`);
}
